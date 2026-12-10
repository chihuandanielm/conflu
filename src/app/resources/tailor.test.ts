import { describe, expect, it } from "vitest";
import { buildPlan } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import { dataset, goals } from "../data/dataset.ts";
import { cardIdentity, needsEligibilityCheck } from "../data/resources.ts";
import { audience } from "./format.ts";
import { emptyAnswers } from "../intake/model.ts";
import { applyFilters, emptyActions, filterOptions, noFilters, tailoredResources, thisSemester, whereLabel } from "./tailor.ts";

const base: PlanInput = { status: "college-student", majorId: "computer-science", year: 2, trackId: "software-engineering",
  horizon: "graduation", today: "2026-11-15", weeklyHours: 10, location: "nj", school: "rutgers-nb" };
const run = (over: Partial<PlanInput> = {}) => { const input = { ...base, ...over }; return tailoredResources(buildPlan(input, dataset), input); };

describe("tailored resources", () => {
  it("includes every eligible resource attached to a planned goal", () => {
    const input = base; const plan = buildPlan(input, dataset);
    const ids = new Set(tailoredResources(plan, input).map((t) => t.resource.id));
    for (const it of plan.terms.flatMap((t) => t.items)) for (const r of it.resources) expect(ids.has(r.id), r.id).toBe(true);
  });

  it("never lists ended programs, and only lists majors-and-year resources that fit", () => {
    for (const t of run()) {
      expect(t.resource.status).not.toBe("ended");
      if (!t.goals.length) {
        expect(t.resource.majors.includes("all") || t.resource.majors.includes("computer-science")).toBe(true);
        expect(t.resource.years).toContain(2);
      }
    }
  });

  it("puts Rutgers near the top for Rutgers students and lists none for others (ranked by value: docs/RESOURCES_PLAN.md D)", () => {
    expect(run().slice(0, 5).some((t) => t.resource.scope === "rutgers")).toBe(true);
    expect(run({ school: "other", location: "us-other" }).some((t) => t.resource.scope === "rutgers")).toBe(false);
    expect(run({ school: "other", location: "us-other" })[0].resource.scope).not.toBe("rutgers");
  });

  it("hides citizen-only programs only when citizenship is stated", () => {
    const citizenOnly = (list: ReturnType<typeof run>) => list.filter((t) => t.resource.identity.includes("us-citizen")).length;
    expect(citizenOnly(run({ citizenship: "international" }))).toBe(0);
    expect(citizenOnly(run())).toBeGreaterThan(0);
  });

  it("identity answers only add: every group program stays, matches are flagged, others need an eligibility check", () => {
    // ALGORITHM.md principle 5 and §5 (engine 0.19.0): answering never removes a program. Programs for the student's
    // groups are "for students like you"; other groups' programs stay, labelled "check eligibility" on the card.
    // The same plan both times, so only the identity rule differs (identity also reorders the plan itself).
    const plan = buildPlan(base, dataset);
    const without = tailoredResources(plan, base);
    const answered = { ...base, identity: ["women"] };
    const withId = tailoredResources(plan, answered);
    const kept = new Set(withId.map((t) => t.resource.id));
    for (const t of without) expect(kept.has(t.resource.id), `${t.resource.id} was dropped when the student answered`).toBe(true);
    const groupOnly = withId.filter((t) => t.resource.identity.some((x) => !["us-citizen", "us-citizen-or-pr", "nj-resident", "underrepresented", "underrepresented-stem"].includes(x)));
    expect(groupOnly.some((t) => !t.forYou), "some other group's program is listed").toBe(true);
    for (const t of groupOnly) expect(needsEligibilityCheck(t.resource, answered.identity)).toBe(!t.forYou);
    const mine = applyFilters(withId, { ...noFilters, forYou: true });
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((t) => t.resource.identity.includes("women"))).toBe(true);
    expect(run().some((t) => t.forYou)).toBe(false);
  });

  it("filters by type, scope, pay, and students like me", () => {
    const list = run({ identity: ["first-generation"] });
    expect(applyFilters(list, { ...noFilters, group: "aid" }).every((t) => t.group === "aid")).toBe(true);
    expect(applyFilters(list, { ...noFilters, scope: "new_jersey" }).every((t) => t.resource.scope === "new_jersey")).toBe(true);
    expect(applyFilters(list, { ...noFilters, pay: "free" }).every((t) => t.resource.pay === "free")).toBe(true);
    expect(applyFilters(list, { ...noFilters, forYou: true }).every((t) => t.forYou)).toBe(true);
  });

  it("attaches plan goal titles", () => {
    const withGoals = run().filter((t) => t.goals.length);
    expect(withGoals.length).toBeGreaterThan(0);
    const titles = new Set(goals.map((g) => g.title));
    for (const t of withGoals) for (const g of t.goals) expect(titles.has(g)).toBe(true);
  });

  it("lists only the student's own campus's Rutgers offices, first", () => {
    for (const [school, campus] of [["rutgers-nb", "nb"], ["rutgers-newark", "newark"], ["rutgers-camden", "camden"]] as const) {
      const list = run({ school });
      for (const t of list.filter((x) => x.resource.scope === "rutgers")) {
        expect(t.resource.campuses!.some((c) => c === "all" || c === campus), `${school}: ${t.resource.id}`).toBe(true);
      }
      // Ranked by value now (docs/RESOURCES_PLAN.md D): the campus's own resource still outranks an otherwise equal national one.
      const same = (a: (typeof list)[number], b: (typeof list)[number]) => a.group === b.group && a.fit === b.fit && a.forYou === b.forYou
        && a.goalIds.join() === b.goalIds.join() && a.resource.status === b.resource.status && a.resource.verification.state === b.resource.verification.state
        && a.resource.season === b.resource.season && a.resource.pay === b.resource.pay && a.resource.majors.join() === b.resource.majors.join();
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
        if (same(a, b) && a.resource.scope === "national" && b.resource.scope === "rutgers") throw new Error(`${school}: ${a.resource.id} above ${b.resource.id}`);
      }));
    }
    expect(run({ school: "rutgers-newark" }).some((t) => t.resource.id === "rutgers-newark-career")).toBe(true);
    expect(run({ school: "other" }).some((t) => t.resource.scope === "rutgers")).toBe(false);
  });

  it("names the campus on Rutgers resources", () => {
    expect(whereLabel({ scope: "rutgers", campuses: ["camden"] })).toBe("Rutgers–Camden");
    expect(whereLabel({ scope: "rutgers", campuses: ["all"] })).toBe("Rutgers (all campuses)");
    expect(whereLabel({ scope: "rutgers", campuses: ["nb", "newark"] })).toBe("Rutgers–New Brunswick and Newark");
    expect(whereLabel({ scope: "national" })).toBe("National");
  });

  it("lists how-to guides only for goals on the plan", () => {
    const input = base; const plan = buildPlan(input, dataset);
    const list = tailoredResources(plan, input);
    const guides = list.filter((t) => t.resource.type === "guide");
    expect(guides.length).toBeGreaterThan(0);
    const planGoals = new Set([...plan.terms.flatMap((t) => t.items.map((i) => i.goalId.split("@")[0])), ...plan.ongoing.map((o) => o.goalId)]);
    for (const t of guides) expect(goals.some((g) => planGoals.has(g.id) && g.guides?.includes(t.resource.id)), t.resource.id).toBe(true);
    expect(guides.every((t) => t.group === "guides")).toBe(true);
  });

  it("describes who a resource is for", () => {
    const r = dataset.resources.find((x) => x.id === "fafsa")!;
    expect(audience(r as never)).toMatch(/any major/);
  });

  it("names groups as groups, not as one student's intake answer (audit 2026-12-09 DGI-13)", () => {
    // The card had read "For: Woman." and "For: Living with a disability.", the answer labels from the intake.
    const card = (identity: string[]) => audience({ ...dataset.resources.find((x) => x.id === "fafsa")!, identity } as never);
    expect(card(["women"])).toMatch(/For: women\./);
    expect(card(["women", "nonbinary"])).toMatch(/For: women; non-binary students\./);
    expect(card(["men"])).toMatch(/For: men\./);
    expect(card(["disability"])).toMatch(/For: students with disabilities\./);
    // Every group tag the data uses reads as a group: never the singular answer wording.
    const tags = new Set(dataset.resources.flatMap((x) => x.identity));
    expect(tags.size).toBeGreaterThan(10);
    for (const t of tags) {
      const text = card([t]);
      expect(text, t).not.toMatch(/\b(Woman|Man|Living with)\b/);
      expect(text, t).toMatch(/(For|Requires): /);
    }
  });
});

describe("a card reads the student's answers the way the list does (audit 2026-12-09 DGI-04)", () => {
  it("never says both 'For students like you' and 'Check eligibility'", () => {
    // The international office for an international student, TheDream.US for an undocumented one: the card had been
    // given the ticked boxes only, without the citizenship answer the list ranks by.
    let forYou = 0;
    for (const over of [{ citizenship: "international" }, { citizenship: "undocumented" }, { citizenship: "international", identity: ["nonbinary"] }] as Partial<PlanInput>[]) {
      const input = { ...base, ...over };
      for (const t of tailoredResources(buildPlan(input, dataset), input)) {
        if (t.forYou) forYou++;
        expect(t.forYou && needsEligibilityCheck(t.resource, cardIdentity(input)), `${t.resource.id} for ${JSON.stringify(over)}`).toBe(false);
      }
    }
    expect(forYou).toBeGreaterThan(0);
  });
});

describe("the empty-list note (audit UI4)", () => {
  it("offers to undo only the filters that are on", () => {
    const plan = buildPlan(base, dataset); const all = tailoredResources(plan, base);
    const labels = (f: Parameters<typeof emptyActions>[1]) => emptyActions(all, f).map((w) => w.label);
    expect(labels({ ...noFilters, scope: "nowhere" })).toEqual(["Everywhere"]);
    expect(labels({ ...noFilters, group: "research", scope: "nowhere" })).toEqual(["Everywhere"]);
    // No identity answers: undoing one filter still shows nothing, so it offers to clear them all.
    expect(labels({ ...noFilters, scope: "nowhere", forYou: true })).toEqual(["Clear the filters"]);
  });
});

// Audit 2026-12-07 (owner report: "This semester" plus most types said "Nothing matches"). 27 of 30 sampled students
// had filter buttons that led to an empty list, and the empty note named filters but offered no buttons.
describe("This semester, filter counts, and a way out of an empty list", () => {
  const students: PlanInput[] = [
    base,
    { ...base, majorId: "supply-chain", trackId: "news-journalism", today: "2027-02-01" },
    { ...base, majorId: "psychology", year: 1, trackId: "exploring", school: "rutgers-newark", today: "2027-02-01" },
    { ...base, majorId: "english", year: 1, trackId: "exploring", today: "2027-02-01" },
    { ...base, majorId: "psychology", year: 4, trackId: "dentistry", school: "rutgers-newark", today: "2027-04-20" },
    { ...base, majorId: "human-resource-management", year: 3, trackId: "aerospace-defense-engineering", school: "other", location: "us-other", today: "2027-04-20" },
    { ...base, majorId: "graphic-design", year: 3, trackId: "ux-design", school: "rutgers-camden", today: "2026-09-10" },
    { ...base, majorId: "plant-science", year: 3, trackId: "exploring", school: "other", today: "2027-06-20" },
  ];

  it("counts what each filter button would show, and never offers a button that shows nothing", () => {
    for (const input of students) {
      const plan = buildPlan(input, dataset);
      const all = tailoredResources(plan, input);
      const now = thisSemester(plan);
      for (const f of [{ ...noFilters, now }, { ...noFilters, now: null }, { ...noFilters, now, pay: "paid" as const }]) {
        for (const row of filterOptions(all, f)) for (const o of row.options) {
          expect(o.count, `${input.majorId}/${input.trackId} ${row.id}:${o.id}`).toBe(applyFilters(all, { ...f, ...o.patch }).length);
          if (o.count === 0 && !o.on) expect(o.disabled, `${input.majorId} ${row.id}:${o.id} leads nowhere but can be pressed`).toBe(true);
        }
      }
    }
  });

  it("an empty list offers buttons that each bring results back", () => {
    for (const input of students) {
      const plan = buildPlan(input, dataset);
      const all = tailoredResources(plan, input);
      const f = { ...noFilters, now: thisSemester(plan), group: "research" as const, scope: "international", pay: "paid" as const };
      if (applyFilters(all, f).length) continue;
      const ways = emptyActions(all, f);
      expect(ways.length, input.majorId).toBeGreaterThan(0);
      for (const w of ways) {
        expect(w.count).toBeGreaterThan(0);
        expect(applyFilters(all, { ...f, ...w.patch }).length).toBe(w.count);
      }
    }
  });

  it("this semester is this term's goals plus what the student can use now (docs/RESOURCES_PLAN.md C)", () => {
    const plan = buildPlan(base, dataset);
    const now = thisSemester(plan);
    for (const t of applyFilters(tailoredResources(plan, base), { ...noFilters, now }))
      expect(t.goalIds.some((g) => now.goals.includes(g)) || plan.ongoing.some((o) => t.goalIds.includes(o.goalId)) || (t.resource.type !== "guide" && t.resource.years.includes(base.year)), t.resource.id).toBe(true);
  });
});

describe("names keep their capitals (owner, 2026-12-10)", () => {
  it("mid-sentence, only an ordinary first word drops to lowercase", async () => {
    const { midSentence, kindLabel } = await import("./format.ts");
    expect(midSentence("Software engineering")).toBe("software engineering");
    expect(midSentence("UX and product design")).toBe("UX and product design");
    expect(midSentence("AI and machine learning engineering")).toBe("AI and machine learning engineering");
    expect(midSentence("IT infrastructure, cloud, and support")).toBe("IT infrastructure, cloud, and support");
    expect(midSentence("Teaching K-12 (NJ certification)")).toBe("teaching K-12 (NJ certification)");
    expect(kindLabel("summer_program")).toBe("Summer program");
  });

  it("the results page shows campus, major and term names with their capitals", async () => {
    const { planSummary } = await import("../results/summary.ts");
    const s = planSummary({ ...emptyAnswers(), status: "college-student", majorId: "computer-science", year: 2, trackId: "ux-design",
      school: "rutgers-nb", weeklyHours: 6 } as never);
    expect(s).toMatch(/Rutgers–New Brunswick/);
    expect(s).toMatch(/Computer Science/);
  });
});
