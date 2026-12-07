// The "Your resources" list: everything attached to the student's planned goals, plus every resource
// for their major and year. Eligibility uses the engine's own rule (eligibleFor), so the tab and the plan
// never disagree: identity only adds, and citizenship hides only when the student stated it.
import { availableAt, eligibleFor, identitySet, LEGAL } from "../../engine/engine.ts";
import type { Plan, PlanInput, ResourceLite } from "../../engine/types.ts";
import type { Resource } from "../../types.ts";
import { campuses, goals, resources } from "../data/dataset.ts";
import uiResources from "../../../data/ui/resources.json";

export type GroupId = "programs" | "research" | "aid" | "orgs" | "tools" | "offices" | "guides";
export const GROUPS = uiResources.groups as { id: GroupId; label: string; types: string[] }[];
const groupOfType = new Map(GROUPS.flatMap((g) => g.types.map((t) => [t, g.id] as const)));
export const groupOf = (r: Resource): GroupId => groupOfType.get(r.type) ?? "programs";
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
  /** Plan goals this resource is attached to, by id (Phase 4.3: "This semester" keeps the ones on this term's goals). */
  goalIds: string[];
  /** Plan goals this resource is attached to, by title. */
  goals: string[];
  score: number;
}

const goalById = new Map(goals.map((g) => [g.id, g]));

export function tailoredResources(plan: Plan, input: PlanInput): Tailored[] {
  const identity = identitySet(input);
  const stated = new Set(input.identity ?? []);

  // Goals on the plan (placed, ongoing, and backlog all count: the student may pick them up).
  const planGoalIds = new Set<string>();
  for (const t of plan.terms) for (const it of t.items) planGoalIds.add(it.goalId.split("@")[0]);
  for (const o of plan.ongoing) planGoalIds.add(o.goalId);
  const attached = new Map<string, Set<string>>();
  const attachedIds = new Map<string, Set<string>>();
  for (const gid of planGoalIds) for (const rid of [...(goalById.get(gid)?.resources ?? []), ...(goalById.get(gid)?.guides ?? [])]) {
    attached.set(rid, (attached.get(rid) ?? new Set()).add(goalById.get(gid)!.title));
    attachedIds.set(rid, (attachedIds.get(rid) ?? new Set()).add(gid));
  }

  const out: Tailored[] = [];
  for (const r of resources) {
    if (r.status === "ended") continue;
    if (!availableAt(r as unknown as ResourceLite, input)) continue; // another campus's office, or Rutgers-only for another school
    // How-to guides only show when a goal on the plan uses them; otherwise every student would see all of them.
    const forMajorYear = r.type !== "guide" && (r.majors.includes("all") || r.majors.includes(input.majorId as never)) && r.years.includes(input.year);
    if (!attached.has(r.id) && !forMajorYear) continue;
    if (!eligibleFor(r as unknown as ResourceLite, identity, input)) continue;
    const forYou = r.identity.some((x) => !LEGAL.has(x) && stated.has(x));
    // Same ranking as the engine's resource cards (ALGORITHM.md §5).
    const score = (r.scope === "rutgers" ? 3 : 0) + (r.scope === "new_jersey" && input.location === "nj" ? 2 : 0)
      + (r.scope === "national" ? 1 : 0) + (r.status === "active" ? 1 : 0)
      + (r.verification.state === "link-checked" || r.verification.state === "search-confirmed" ? 0.5 : 0) + (forYou ? 2 : 0);
    out.push({ resource: r, group: groupOf(r), forYou, goalIds: [...(attachedIds.get(r.id) ?? [])].sort(), goals: [...(attached.get(r.id) ?? [])].sort(), score });
  }
  const statusRank = { active: 0, changed: 1, paused: 2, ended: 3 } as const;
  return out.sort((a, b) => b.score - a.score || statusRank[a.resource.status] - statusRank[b.resource.status]
    || a.resource.name.localeCompare(b.resource.name));
}

/**
 * "This semester" (Phase 4.3, design/DESIGN.md §7.4b): the goals on this term (not the draft map's options). A resource
 * is for this semester when it is attached to one of them.
 */
export interface NowScope { goals: string[] }
export function thisSemester(plan: Plan): NowScope {
  return { goals: (plan.terms[0]?.items ?? []).filter((i) => !i.option).map((i) => i.goalId.split("@")[0]) };
}
export const isNow = (t: Tailored, now: NowScope) => t.goalIds.some((g) => now.goals.includes(g));

/** `now`: only this semester's resources (thisSemester), or null for the whole plan. */
export interface ResourceFilters { group: GroupId | "all"; scope: string | "all"; pay: "all" | "paid" | "free"; forYou: boolean; now?: NowScope | null }
export const noFilters: ResourceFilters = { group: "all", scope: "all", pay: "all", forYou: false };

/** The note when nothing is left: it names only the filters that are on, as the buttons that undo them read. */
export function emptyHint(f: ResourceFilters): string {
  const tries = [f.group !== "all" && "“All types”", f.scope !== "all" && "“Everywhere”", f.pay !== "all" && "“Any” pay",
    f.now && "“Whole plan”", f.forYou && "turning off “For students like me”"].filter((x): x is string => !!x);
  const list = tries.length < 2 ? tries.join("") : tries.length === 2 ? tries.join(" or ") : `${tries.slice(0, -1).join(", ")}, or ${tries.at(-1)}`;
  return `Nothing matches these filters.${list ? ` Try ${list}.` : ""}`;
}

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
