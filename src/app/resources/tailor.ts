// The "Your resources" list: everything attached to the student's planned goals, plus every resource
// for their path, major and year. Eligibility uses the engine's own rule (eligibleFor), so the tab and the plan
// never disagree: a stated citizenship or gender can rule a program out; unticked boxes never do (engine 0.23.0).
import { availableAt, eligibleFor, fitsStudent, groupFit, identitySet, inField, LEGAL, studentTrack, VERIFIED } from "../../engine/engine.ts";
import type { Plan, PlanInput, ResourceLite } from "../../engine/types.ts";
import type { Resource } from "../../types.ts";
import { campuses, dataset, goals, majors, resources, tracks } from "../data/dataset.ts";
import uiResources from "../../../data/ui/resources.json";

export type GroupId = "programs" | "research" | "aid" | "orgs" | "tools" | "offices" | "guides";
export const GROUPS = uiResources.groups as { id: GroupId; label: string; types: string[] }[];
const groupOfType = new Map(GROUPS.flatMap((g) => g.types.map((t) => [t, g.id] as const)));
/** A resource tagged "research" (a campus research office's guide, a research grant) is a way into research, whatever its type. */
export const groupOf = (r: Resource): GroupId => (r.tags.includes("research") ? "research" : groupOfType.get(r.type) ?? "programs");
export const PAY = uiResources.pay as Record<"paid" | "free" | "other", string[]>;
export const payLabel = (v: string | null) => (v ? (uiResources.payLabels as Record<string, string>)[v] ?? v : null);
export const scopeLabel = (v: string) => (uiResources.scopeLabels as Record<string, string>)[v] ?? v;
/** Where a resource applies, naming the campus for Rutgers ones: "Rutgers–Camden", "Rutgers (all campuses)". */
export function whereLabel(r: Pick<Resource, "scope" | "campuses">): string {
  if (r.scope !== "rutgers" || !r.campuses?.length) return scopeLabel(r.scope);
  if (r.campuses.includes("all")) return "Rutgers (all campuses)";
  const names = campuses.filter((c) => r.campuses!.includes(c.id));
  return names.length === 1 ? names[0].name : `Rutgers–${names.map((c) => c.short).join(" and ")}`;
}
export const seasonLabel = (v: string | null) => (v ? (uiResources.seasonLabels as Record<string, string>)[v] ?? v : null);

export interface Tailored {
  resource: Resource;
  group: GroupId;
  /** Matches one of the student's identity answers (a program "for students like me"). */
  forYou: boolean;
  /** For a group the student didn't tick (engine 0.23.0 `groupFit` "unmatched"): kept, labelled "check eligibility",
   *  listed after everything open to them and never in Start here. */
  check?: boolean;
  /** Plan goals this resource is attached to, by id. */
  goalIds: string[];
  /** Plan goals this resource is attached to, by title. */
  goals: string[];
  /** Why it is listed: a goal on the plan points to it, or it is for the student's path, their major, or every student. */
  fit: "plan" | "path" | "major" | "all";
  /** For "This semester": usable or open to apply to now (docs/RESOURCES_PLAN.md C). */
  now: boolean;
  /** Why Start here leaves it out though the list keeps it (owner decisions on the 2026-12-09 audit): not open to the
   *  student's year (BL-07), research or a summer program the student has no time left to start (BL-08, DGI-08), or aid
   *  that nothing on their plan, path or major points to, or a paid role, in the aid slot (AE07, DGI-06). */
  notForStart?: "year" | "no-time" | "aid-fit";
  /** Value for this student, highest first (docs/RESOURCES_PLAN.md D). */
  score: number;
}

const goalById = new Map(goals.map((g) => [g.id, g]));
/** Every goal that points to a resource, whether or not it is on this student's plan. */
const goalsOf = new Map<string, typeof goals>();
for (const g of goals) for (const rid of [...g.resources, ...(g.guides ?? [])]) goalsOf.set(rid, [...(goalsOf.get(rid) ?? []), g]);
/** Pay that means the student is employed, so U.S. work authorization matters (audit AE05). */
export const PAID_WORK = new Set(["paid", "salary", "stipend"]);
const FUNDED = new Set(["paid", "stipend", "scholarship", "salary", "grant", "prize", "tuition"]);
/** Class year of a term code ("2F" → 2); after graduation ("G1") any year's resource fits. */
const yearOfCode = (code: string) => (/^\d/.test(code) ? Number(code[0]) : 5);
/** Open now, or applied for now: summer programs are applied to in fall and spring, not in summer itself; an office,
 *  club or tool with no season is always open. */
function inSeason(season: string | null, term: "F" | "S" | "U", group: GroupId): boolean {
  if (season === null) return group === "offices" || group === "orgs" || group === "tools";
  if (season === "year-round") return true;
  if (season === "academic-year") return term !== "U";
  if (season === "summer") return term !== "U";
  return season === (term === "F" ? "fall" : term === "S" ? "spring" : "summer");
}

/**
 * Every resource for the student's plan (docs/RESOURCES_PLAN.md B–D). Two ways in, both with the engine's own rule
 * (`fitsStudent`, `availableAt`, `eligibleFor`), so the tab and the step cards never disagree:
 * - attached to a goal on the plan (planned, draft option, or ongoing), for the year that goal is planned in;
 * - for the student's path, their major, or every student, open to their year (how-to guides only through a goal).
 * "This semester" (`now`) is the first kind for this term's and ongoing goals, plus all of the second kind. Ranked by
 * value: what this term's must-dos and steps need first, then the student's path and major, students like them, their
 * campus, what is open now, what pays, and what has a checked link. Nothing is capped.
 */
export function tailoredResources(plan: Plan, input: PlanInput): Tailored[] {
  const identity = identitySet(input);
  const { track, pathTrack } = studentTrack(input, dataset);
  // Start here only offers what the student can still start (audit BL-07, BL-08, DGI-08): their class year as the plan
  // has it, and, when the plan runs to graduation, whether a summer and a second semester are still ahead.
  const codes = plan.terms.map((t) => t.code);
  const startYear = yearOfCode(codes[0] ?? "1F");
  const toGrad = codes.some((c) => c === "4S" || c.startsWith("G"));
  const undergradLeft = codes.filter((c) => /^\d/.test(c)).length;
  const summerLeft = !toGrad || codes.slice(1).some((c) => /^\dU$/.test(c));
  const workLimited = input.citizenship === "international" || input.citizenship === "undocumented";
  const pathGoal = (gid: string) => gid in track.boosts || track.gates.includes(gid);
  // A step this student could be given (the engine's candidate rules, engine 0.22.0): not another path's step, not a
  // grad-school step on a job path, not another major's step unless the path asks for it, not suppressed.
  // Only steps for other careers count against a resource (review 2026-12-07): a general resource tied to another
  // major's step (the NJ Career Accelerator grant) is still for every student it names.
  const stepOpen = (g: (typeof goals)[number]) => !track.suppress.includes(g.id) && (pathGoal(g.id)
    || (!(g.paths && !g.paths.includes(track.id)) && !(g.gradStep && track.outcome !== "grad-school" && track.id !== "exploring")));
  const term = ((plan.terms[0]?.code ?? "1F").slice(-1) as "F" | "S" | "U");

  // What each resource is attached to: goals, the years they are planned in, and how close to now (3 must-do this
  // term, 2 this term, 1.5 ongoing, 0.5 a later term).
  interface Att { ids: Set<string>; titles: Set<string>; years: Set<number>; nowYears: Set<number>; onPath: boolean; rank: number }
  const att = new Map<string, Att>();
  const attach = (gid: string, year: number, rank: number, now: boolean) => {
    const g = goalById.get(gid);
    if (!g) return;
    for (const rid of [...g.resources, ...(g.guides ?? [])]) {
      const a = att.get(rid) ?? { ids: new Set(), titles: new Set(), years: new Set(), nowYears: new Set(), onPath: false, rank: 0 };
      a.ids.add(gid); a.titles.add(g.title); a.years.add(year); a.onPath ||= pathGoal(gid); a.rank = Math.max(a.rank, rank);
      if (now) a.nowYears.add(year);
      att.set(rid, a);
    }
  };
  plan.terms.forEach((t, i) => {
    for (const it of t.items) attach(it.goalId.split("@")[0], yearOfCode(t.code), i > 0 ? 0.5 : it.option ? 1 : it.gate || it.essential ? 3 : 2, i === 0);
  });
  for (const o of plan.ongoing) attach(o.goalId, input.year, 1.5, true);

  const out: Tailored[] = [];
  for (const r of resources) {
    const lite = r as unknown as ResourceLite;
    if (r.status === "ended" || !availableAt(lite, input) || !eligibleFor(lite, identity, input)) continue;
    const a = att.get(r.id);
    const yearFits = (y: number) => y > 4 || r.years.includes(y as never) || r.type === "guide";
    const viaPlan = !!a && fitsStudent(lite, input, track, a.onPath) && [...a.years].some(yearFits);
    // For this semester, only what this term's (or an ongoing) step points to in a year it is open to (review
    // 2026-12-07: a later term's sophomore program had shown to a first-year).
    const viaPlanNow = viaPlan && [...a!.nowYears].some(yearFits);
    // How-to guides only show when a goal on the plan uses them; otherwise every student would see all of them.
    // A resource that belongs to steps (the Praxis pages, CASPA, interview prep) shows on its own only when one of those
    // steps is open to this student; one that belongs to none (an office, a scholarship, a club) by path and major.
    const steps = goalsOf.get(r.id) ?? [];
    const direct = r.type !== "guide" && r.years.includes(input.year as never) && fitsStudent(lite, input, track, false)
      && (!steps.length || steps.some(stepOpen));
    if (!viaPlan && !direct) continue;
    const fitGroups = groupFit(r.identity.filter((x) => !LEGAL.has(x)), identity);
    // Engine 0.25.1 (audit DGI-01): "for students like you" only within the field a program names (ColorStack: computing).
    const forYou = fitGroups === "match" && inField(r, pathTrack.area), check = fitGroups === "unmatched";
    const group = groupOf(r);
    const fit: Tailored["fit"] = viaPlan ? "plan" : r.paths ? "path" : r.majors.includes("all") ? "all" : "major";
    const score = (r.scope === "rutgers" ? 3 : 0) + (r.scope === "new_jersey" && input.location === "nj" ? 2 : 0)
      + (r.scope === "national" ? 1 : 0) + (r.status === "active" ? 1 : r.status === "paused" ? -1 : 0) + (forYou ? 2 : 0)
      + (VERIFIED.has(r.verification.state) ? 0.5 : r.verification.state === "broken" ? -2 : r.verification.state === "blocked" ? -0.5 : 0)
      + (viaPlan ? a!.rank : 0) + (r.paths ? 2 : 0) + (!r.majors.includes("all") && r.majors.includes(input.majorId as never) ? 1 : 0)
      + (inSeason(r.season, term, group) ? 1 : 0) + (group !== "orgs" && group !== "tools" && r.pay && FUNDED.has(r.pay) ? 1 : 0);
    // Research openings and theses take more than one semester (the engine plans its research steps with two or more
    // left, `minTermsLeft`), and a summer program needs a summer before graduation.
    const notForStart: Tailored["notForStart"] = startYear <= 4 && r.type !== "guide" && !r.years.includes(startYear as never) ? "year"
      : toGrad && ((group === "research" && undergradLeft < 2) || (r.season === "summer" && !summerLeft)) ? "no-time"
      : group === "aid" && (fit === "all" || (workLimited && !!r.pay && PAID_WORK.has(r.pay))) ? "aid-fit" : undefined;
    out.push({ resource: r, group, forYou, ...(check ? { check } : {}), ...(notForStart ? { notForStart } : {}), fit, now: (viaPlanNow || direct) && r.status !== "paused", score,
      goalIds: viaPlan ? [...a!.ids].sort() : [], goals: viaPlan ? [...a!.titles].sort() : [] });
  }
  const statusRank = { active: 0, changed: 1, paused: 2, ended: 3 } as const;
  return out.sort((a, b) => Number(!!a.check) - Number(!!b.check) || b.score - a.score || statusRank[a.resource.status] - statusRank[b.resource.status]
    || a.resource.name.localeCompare(b.resource.name));
}

/**
 * "Start here" (docs/RESOURCES_PLAN.md D): the best of each key kind the list has (a program, a scholarship, an
 * organization, a research opening), then the best of the rest, at most six, in value order. `list` is already sorted.
 */
export const START_KINDS: GroupId[] = ["programs", "aid", "orgs", "research"];
/** The line under "Start here": what `startHere` really picks (audit 2026-12-09 DGI-05: it had promised "the best match
 *  of each kind" and then listed three clubs). */
export const startHereLead = (thisTerm: boolean) =>
  `The top program, scholarship or aid, organization and research opening for you ${thisTerm ? "this semester" : "across your plan"}, where there is one you can start, then the next best of any type.`;
export function startHere(all: Tailored[], size = 6): Tailored[] {
  // Never lead with a link that fails, or with a program for a group the student didn't tick (engine 0.23.0).
  // Nor with what the student can't start now: another year's program, research or a summer they have no time left
  // for, or aid nothing on their plan points to; an aid slot with nothing that fits stays empty (audit AE07, DGI-06).
  const list = all.filter((t) => t.resource.verification.state !== "broken" && !t.check && !t.notForStart);
  const picks = new Set<Tailored>();
  for (const g of START_KINDS) { const best = list.find((t) => t.group === g); if (best) picks.add(best); }
  for (const t of list) { if (picks.size >= size) break; picks.add(t); }
  return list.filter((t) => picks.has(t));
}

/**
 * "This semester" (design/DESIGN.md §7.4b, docs/RESOURCES_PLAN.md C): what the student can use or apply to now. The
 * scope object marks the filter as on; which resources count is decided in tailoredResources (`now`).
 */
export interface NowScope { goals: string[] }
export function thisSemester(plan: Plan): NowScope {
  return { goals: (plan.terms[0]?.items ?? []).map((i) => i.goalId.split("@")[0]) };
}
export const isNow = (t: Tailored, _now?: NowScope) => t.now;

/** `now`: only this semester's resources (thisSemester), or null for the whole plan. */
export interface ResourceFilters { group: GroupId | "all"; scope: string | "all"; pay: "all" | "paid" | "free"; forYou: boolean; now?: NowScope | null }
export const noFilters: ResourceFilters = { group: "all", scope: "all", pay: "all", forYou: false };

export function applyFilters(list: Tailored[], f: ResourceFilters): Tailored[] {
  return list.filter((t) => (f.group === "all" || t.group === f.group)
    && (f.scope === "all" || t.resource.scope === f.scope)
    && (f.pay === "all" || (t.resource.pay !== null && PAY[f.pay].includes(t.resource.pay)))
    && (!f.forYou || t.forYou)
    && (!f.now || isNow(t, f.now)));
}

/** One button in a filter row: what it sets, how many resources it would show with the other filters as they are. */
export interface FilterOption { id: string; label: string; patch: Partial<ResourceFilters>; on: boolean; count: number; disabled: boolean }
export interface FilterRow { id: "when" | "type" | "where" | "pay"; label: string; options: FilterOption[] }

/**
 * The filter rows with a count on every button (audit 2026-12-07). The options come from the whole list, the counts
 * from the other filters that are on, so a button that would show nothing says 0 and can't be pressed.
 */
export function filterOptions(list: Tailored[], f: ResourceFilters, now: NowScope | null = f.now ?? null): FilterRow[] {
  const opt = (id: string, label: string, patch: Partial<ResourceFilters>, on: boolean): FilterOption => {
    const count = applyFilters(list, { ...f, ...patch }).length;
    return { id, label, patch, on, count, disabled: count === 0 && !on };
  };
  const rows: FilterRow[] = [];
  if (now) rows.push({ id: "when", label: "When", options: [opt("now", "This semester", { now }, !!f.now), opt("plan", "Whole plan", { now: null }, !f.now)] });
  rows.push({ id: "type", label: "Type", options: [opt("all", "All types", { group: "all" }, f.group === "all"),
    ...GROUPS.filter((g) => list.some((t) => t.group === g.id)).map((g) => opt(g.id, g.label, { group: g.id }, f.group === g.id))] });
  rows.push({ id: "where", label: "Where", options: [opt("all", "Everywhere", { scope: "all" }, f.scope === "all"),
    ...[...new Set(list.map((t) => t.resource.scope))].map((sc) => opt(sc, scopeLabel(sc), { scope: sc }, f.scope === sc))] });
  rows.push({ id: "pay", label: "Pay", options: [opt("all", "Any", { pay: "all" }, f.pay === "all"),
    opt("paid", "Paid or funded", { pay: "paid" }, f.pay === "paid"), opt("free", "Free to use", { pay: "free" }, f.pay === "free")] });
  return rows;
}

/** When nothing is left: one button per filter that is on, each undoing it, with what it would bring back; else "Clear". */
export function emptyActions(list: Tailored[], f: ResourceFilters): { label: string; patch: Partial<ResourceFilters>; count: number }[] {
  const ways: { label: string; patch: Partial<ResourceFilters> }[] = [];
  if (f.now) ways.push({ label: "Whole plan", patch: { now: null } });
  if (f.group !== "all") ways.push({ label: "All types", patch: { group: "all" } });
  if (f.scope !== "all") ways.push({ label: "Everywhere", patch: { scope: "all" } });
  if (f.pay !== "all") ways.push({ label: "Any pay", patch: { pay: "all" } });
  if (f.forYou) ways.push({ label: "All students", patch: { forYou: false } });
  const counted = ways.map((w) => ({ ...w, count: applyFilters(list, { ...f, ...w.patch }).length })).filter((w) => w.count > 0);
  if (counted.length) return counted;
  const clear: Partial<ResourceFilters> = { group: "all", scope: "all", pay: "all", forYou: false };
  const count = applyFilters(list, { ...f, ...clear }).length;
  return count ? [{ label: "Clear the filters", patch: clear, count }] : [];
}

export function byGroup(list: Tailored[]): { id: GroupId; label: string; items: Tailored[] }[] {
  return GROUPS.map((g) => ({ id: g.id, label: g.label, items: list.filter((t) => t.group === g.id) })).filter((g) => g.items.length);
}

/** Line 6 of a box when no plan goal points to it: why it is listed (the student's path or major); null for everyone's. */
export function whyListed(t: Pick<Tailored, "fit">, input: Pick<PlanInput, "trackId" | "majorId">): string | null {
  if (t.fit === "path") { const p = tracks.find((x) => x.id === input.trackId); return p ? `For your path: ${p.name}` : null; }
  if (t.fit === "major") { const m = majors.find((x) => x.id === input.majorId); return m ? `For ${m.name} majors` : null; }
  return null;
}
