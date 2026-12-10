// docs/RESOURCES_PLAN.md B–D: "This semester" means what the student can use or apply to now, the tab follows the
// plan's own eligibility rule (paths included), and the list is ranked by value with "Start here" on top.
// Before: 248 of 300 seeded students had Programs, Research, Aid or Orgs empty under This semester, and the tab showed
// about 180 resources per student that were tagged for other career paths.
import { describe, expect, it } from "vitest";
import { buildPlan, groupFit, identitySet } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import { dataset, majors, tracks } from "../data/dataset.ts";
import { applyFilters, GROUPS, noFilters, START_KINDS, startHere, tailoredResources, thisSemester, type Tailored } from "./tailor.ts";

let seed = 4242;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <X,>(xs: readonly X[]) => xs[Math.floor(rnd() * xs.length)];
const campusKey: Record<string, string> = { "rutgers-nb": "nb", "rutgers-newark": "newark", "rutgers-camden": "camden" };
const students: PlanInput[] = Array.from({ length: 120 }, () => {
  const school = pick(["rutgers-nb", "rutgers-newark", "rutgers-camden", "other"] as const);
  const offered = majors.filter((m) => school === "other" || (m.offeredAt as Record<string, unknown>)[campusKey[school]]);
  const major = pick(offered);
  const sugg = tracks.filter((t) => t.suggestedMajors.includes(major.id as never));
  return { status: "college-student", majorId: major.id, year: pick([1, 2, 3, 4] as const), horizon: "graduation",
    trackId: (sugg.length && rnd() < 0.7 ? pick(sugg) : pick(tracks.filter((t) => t.id !== "exploring"))).id,
    today: pick(["2026-09-10", "2026-11-16", "2027-02-01", "2027-04-20", "2027-06-20"]), weeklyHours: pick([3, 8, 15]),
    school, draft: rnd() < 0.5, location: pick(["nj", "us-other", "skip"] as const),
    citizenship: pick(["us-citizen", "international", "skip"] as const) } as PlanInput;
});
const views = students.map((input) => {
  const plan = buildPlan(input, dataset);
  const all = tailoredResources(plan, input);
  return { input, plan, all, now: applyFilters(all, { ...noFilters, now: thisSemester(plan) }) };
});
const label = (i: PlanInput) => `${i.majorId} on ${i.trackId}, year ${i.year}, ${i.school}, ${i.today}`;
const KEY = ["programs", "aid", "orgs", "research"] as const;

describe("This semester is what the student can use now (docs/RESOURCES_PLAN.md C)", () => {
  it("is never empty", () => {
    for (const v of views) expect(v.now.length, label(v.input)).toBeGreaterThan(0);
  });

  it("has every key group the student can use this year, not only the ones this term's goals point to", () => {
    let checked = 0;
    for (const v of views) for (const g of KEY) {
      const usableNow = v.all.filter((t) => t.group === g && t.resource.years.includes(v.input.year) && t.fit !== "plan");
      if (!usableNow.length) continue;
      checked++;
      expect(v.now.some((t) => t.group === g), `${g} for ${label(v.input)}`).toBe(true);
    }
    expect(checked).toBeGreaterThan(200);
  });

  it("keeps everything this term's goals point to", () => {
    for (const { input } of views.slice(0, 30)) {
      const plan = buildPlan(input, dataset);
      const now = new Set(applyFilters(tailoredResources(plan, input), { ...noFilters, now: thisSemester(plan) }).map((t) => t.resource.id));
      for (const it of plan.terms[0]?.items ?? []) for (const r of it.resources) expect(now.has(r.id), `${r.id} for ${label(input)}`).toBe(true);
    }
  });
});

describe("research routes are filed under Research (docs/RESOURCES_PLAN.md C)", () => {
  // Campus research offices, research grants and showcases were typed directory, grant or event, so they sat under
  // Tools, Aid or Programs: 41 of 63 sampled Camden students had nothing under Research.
  it("every Rutgers campus's student has a research route under Research, from any major", () => {
    for (const [school, majorId] of [["rutgers-nb", "english"], ["rutgers-newark", "accounting"], ["rutgers-camden", "marketing"]] as const) {
      const input = { ...students[0], school, majorId, trackId: "marketing-brand", year: 2, citizenship: "skip" } as PlanInput;
      const plan = buildPlan(input, dataset);
      const now = applyFilters(tailoredResources(plan, input), { ...noFilters, now: thisSemester(plan) });
      expect(now.some((t) => t.group === "research"), school).toBe(true);
    }
  });
});

describe("the tab uses the plan's own eligibility rule (docs/RESOURCES_PLAN.md B)", () => {
  it("never shows a resource tagged for another career path", () => {
    for (const v of views) for (const t of v.all)
      if (t.resource.paths) expect(t.resource.paths, `${t.resource.id} for ${label(v.input)}`).toContain(v.input.trackId);
  });

  it("a human resources student sees no teaching resources", () => {
    const input = { ...students[0], majorId: "psychology", trackId: "human-resources", school: "rutgers-nb" } as PlanInput;
    const ids = tailoredResources(buildPlan(input, dataset), input).map((t) => t.resource.id);
    for (const id of ["ets-praxis-nj", "nj-praxis-requirements"]) expect(ids).not.toContain(id);
  });
});

describe("ranked by value, nothing capped (docs/RESOURCES_PLAN.md D)", () => {
  it("each card says why it is there", () => {
    for (const v of views.slice(0, 20)) for (const t of v.all) {
      expect(["plan", "path", "major", "all"]).toContain(t.fit);
      if (t.fit === "plan") expect(t.goals.length).toBeGreaterThan(0);
    }
  });

  it("puts a resource for the student's path above a general one of the same kind and place", () => {
    let compared = 0;
    for (const v of views) {
      const sorted = v.all;
      for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i], b = sorted[j];
        const same = (x: Tailored, y: Tailored) => x.group === y.group && x.resource.scope === y.resource.scope && x.forYou === y.forYou
          && x.resource.status === y.resource.status && x.resource.verification.state === y.resource.verification.state
          && x.goalIds.length === 0 && y.goalIds.length === 0 && x.resource.pay === y.resource.pay && x.resource.season === y.resource.season;
        if (same(a, b) && b.fit === "path" && a.fit === "all") throw new Error(`${a.resource.id} (general) ranks above ${b.resource.id} (path) for ${label(v.input)}`);
        if (same(a, b) && b.fit === "path") compared++;
      }
    }
    expect(compared).toBeGreaterThan(0);
  });

  it("Start here covers each key group the student has, best first, and holds at most six", () => {
    for (const v of views) {
      const top = startHere(v.now);
      expect(top.length).toBeLessThanOrEqual(6);
      // Start here never leads with a program for a group the student didn't tick (engine 0.23.0), so a group counts
      // only when something in it is open to them (audit 2026-12-09: with the REUs' citizenship rule recorded, an
      // international student's only research item can be one to check).
      // Owner decisions on the same audit: nor what the student can't start (another year's program, research or a
      // summer with no time left, aid nothing points to), so the aid slot can stay empty (AE07, BL-07, BL-08).
      const open = v.now.filter((t) => !t.check && !t.notForStart);
      for (const g of KEY) if (open.some((t) => t.group === g)) expect(top.some((t) => t.group === g), `${g} for ${label(v.input)}`).toBe(true);
      const bestOf = (g: string) => open.find((t) => t.group === g);
      for (const g of KEY) { const b = bestOf(g); if (b) expect(top).toContain(b); }
    }
  });

  it("every type is still reachable: the counts add up to the whole list", () => {
    for (const v of views.slice(0, 20)) {
      const total = GROUPS.reduce((n, g) => n + v.all.filter((t) => t.group === g.id).length, 0);
      expect(total).toBe(v.all.length);
    }
  });
});

// Review 2026-12-07 (independent checker): three cases the first version got wrong.
describe("review follow-ups", () => {
  it("a general resource tied to another major's step still shows to every student it is for (NJ Career Accelerator grant)", () => {
    const input = { ...students[0], majorId: "computer-science", trackId: "software-engineering", year: 2, school: "rutgers-nb", location: "nj", today: "2026-11-16", citizenship: "skip", draft: false } as PlanInput;
    expect(tailoredResources(buildPlan(input, dataset), input).map((t) => t.resource.id)).toContain("nj-caigp");
  });

  it("This semester never holds a resource for a year the student isn't in yet", () => {
    for (const v of views) for (const t of v.now) {
      const termYear = /^\d/.test(v.plan.terms[0].code) ? Number(v.plan.terms[0].code[0]) : 5;
      if (t.resource.type === "guide" || termYear > 4) continue;
      expect(t.resource.years.includes(termYear as never) || t.resource.years.includes(v.input.year), `${t.resource.id} for ${label(v.input)}`).toBe(true);
    }
  });

  it("Start here never leads with a broken link", () => {
    for (const v of [...views, ...views.map((x) => ({ ...x, now: x.all }))]) for (const t of startHere(v.now)) expect(t.resource.verification.state, t.resource.id).not.toBe("broken");
  });
});


describe("what the student's answers mean (expectation audit 2026-12-09)", () => {
  const LEGALT = new Set(["us-citizen", "us-citizen-or-pr", "nj-resident"]);
  const groups = (t: Tailored) => t.resource.identity.filter((x) => !LEGALT.has(x));
  const unmatched = (t: Tailored, i: PlanInput) => { const g = groups(t); return g.length > 0 && groupFit(g, identitySet(i)) === "unmatched"; };
  const men = students.slice(0, 40).map((s) => ({ ...s, identity: ["men"] }));
  const menViews = men.map((input) => { const plan = buildPlan(input, dataset); return { input, all: tailoredResources(plan, input) }; });

  it("a student who answered \"Man\" never sees a women-only program, anywhere on the tab", () => {
    for (const v of menViews) for (const t of v.all) {
      const g = groups(t);
      expect(g.length > 0 && g.every((x) => x === "women" || x === "nonbinary"), `${label(v.input)}: ${t.resource.id}`).toBe(false);
    }
  });
  it("Start here never holds a program for a group the student didn't tick (check eligibility)", () => {
    let n = 0;
    for (const v of [...views, ...menViews.map((m) => ({ ...m, now: m.all }))]) for (const t of startHere(v.now)) { n++; expect(unmatched(t, v.input), `${label(v.input)}: ${t.resource.id}`).toBe(false); }
    expect(n).toBeGreaterThan(500);
  });
  it("the first card of each type is open to the student whenever the type has one that is", () => {
    for (const v of views) for (const g of GROUPS) {
      const list = v.all.filter((t) => t.group === g.id);
      if (list.length && list.some((t) => !unmatched(t, v.input))) expect(unmatched(list[0], v.input), `${label(v.input)} ${g.id}: ${list[0].resource.id}`).toBe(false);
    }
  });
});

describe("paused programs (expectation audit H2-03)", () => {
  it("a program whose round is postponed never counts as This semester, and never leads the PDF", async () => {
    const { keyResources } = await import("../pdf/RoadmapPdf.tsx");
    let paused = 0;
    for (const v of views) {
      for (const t of v.all.filter((x) => x.resource.status === "paused")) { paused++; expect(t.now, `${label(v.input)}: ${t.resource.id}`).toBe(false); }
      for (const t of keyResources(v.plan, v.all)) {
        expect(t.resource.status, `${label(v.input)}: ${t.resource.id} on the PDF's first page`).not.toBe("paused");
        expect(!!t.check, `${label(v.input)}: ${t.resource.id} on the PDF's first page`).toBe(false);
      }
    }
    expect(paused).toBeGreaterThan(0);
  });
});

describe("Start here says what it picks (audit 2026-12-09 DGI-05)", () => {
  it("names the four kinds it leads with and that the rest are the next best, not 'one of each kind'", async () => {
    const { startHereLead } = await import("./tailor.ts");
    // startHere can hold three clubs (the next best after one of each key kind), so the lead can't promise one per kind.
    expect(views.some((v) => { const top = startHere(v.now); return new Set(top.map((t) => t.group)).size < top.length; })).toBe(true);
    for (const thisTerm of [true, false]) {
      const text = startHereLead(thisTerm);
      expect(text).not.toMatch(/each kind/);
      for (const g of START_KINDS) expect(text.toLowerCase()).toContain(LEAD_WORD[g]);
      expect(text).toMatch(/next best/);
    }
  });
});
const LEAD_WORD: Record<string, string> = { programs: "program", aid: "scholarship", orgs: "organization", research: "research" };
