import { describe, expect, it } from "vitest";
import { emptyAnswers, type Answers } from "../intake/model.ts";
import { createSaved, diff, finalize, isOutdated, markDone, markDoneMany, normalize, placements, reopenDraft, skipGoal, undoDone, undoSkip } from "./plan.ts";

const cs: Answers = { ...emptyAnswers(), status: "college-student", majorId: "computer-science", year: 2, trackId: "software-engineering",
  horizon: "graduation", summer: "full", school: "rutgers-nb", location: "nj" };
const today = "2026-11-15";

describe("saved plan", () => {
  it("marks several goals done in one re-plan (engine 0.13.0)", () => {
    const s = createSaved({ ...cs, year: 4, semester: 1 }, today);
    const ids = s.plan.terms[0].items.slice(0, 2).map((i) => i.goalId);
    const after = markDoneMany(s, ids, today);
    expect(after.completedGoals).toEqual(expect.arrayContaining(ids));
    for (const id of ids) expect(placements(after.plan)[id]).toBeUndefined();
    expect(markDoneMany(after, ids, today).completedGoals.length).toBe(after.completedGoals.length);
  });
  it("builds a plan stamped with the current engine and data versions", () => {
    const s = createSaved(cs, today);
    expect(isOutdated(s)).toBe(false);
    expect(isOutdated({ ...s, dataVersion: "old" })).toBe(true);
    expect(Object.keys(placements(s.plan)).length).toBeGreaterThan(10);
  });

  it("marking a goal done removes it and keeps other placements stable", () => {
    const s = createSaved(cs, today);
    const goal = s.plan.terms[0].items[0].goalId;
    const after = markDone(s, goal, today);
    expect(after.completedGoals).toEqual([goal]);
    expect(placements(after.plan)[goal]).toBeUndefined();
    const d = diff(s.plan, after.plan);
    expect(d.removed.has(goal)).toBe(true);
    expect(d.moved.size).toBeLessThanOrEqual(5);
    expect(after.previousPlan).toEqual(placements(s.plan));
  });

  it("undo puts the goal back", () => {
    const s = createSaved(cs, today);
    const goal = s.plan.terms[0].items[0].goalId;
    const back = undoDone(markDone(s, goal, today), goal, today);
    expect(back.completedGoals).toEqual([]);
    expect(placements(back.plan)[goal]).toBeDefined();
  });

  it("carries check-offs over when answers are edited", () => {
    const s = markDone(createSaved(cs, today), "f-ces-advisor", today);
    const edited = createSaved({ ...cs, weeklyHours: 10 }, today, s);
    expect(edited.completedGoals).toContain("f-ces-advisor");
  });
});

describe("draft map, not for me, finalize (engine 0.9.0)", () => {
  it("a new plan starts as the draft, with extra options; finalizing sizes it to the student's time", () => {
    const s = createSaved(cs, today);
    expect(s.finalized).toBe(false);
    const options = s.plan.terms.flatMap((t) => t.items.filter((i) => i.option));
    expect(options.length).toBeGreaterThan(5);
    // Options don't count as placements (no stability pull toward a term the student never committed to).
    for (const o of options) expect(placements(s.plan)[o.goalId]).toBeUndefined();
    const f = finalize(s, today);
    expect(f.finalized).toBe(true);
    expect(f.plan.terms.flatMap((t) => t.items).some((i) => i.option)).toBe(false);
    expect(reopenDraft(f, today).finalized).toBe(false);
  });

  it("crossing a goal out re-plans without it, and Undo brings it back", () => {
    const s = createSaved(cs, today);
    const goal = s.plan.terms[0].items.find((i) => !i.gate && !i.essential)!.goalId;
    const after = skipGoal(s, goal, today);
    expect(after.skipped).toEqual([goal]);
    expect(placements(after.plan)[goal]).toBeUndefined();
    expect(after.plan.skipped.map((x) => x.goalId)).toEqual([goal]);
    const back = undoSkip(after, goal, today);
    expect(back.skipped).toEqual([]);
    expect(back.plan.terms.flatMap((t) => t.items).some((i) => i.goalId === goal)).toBe(true);
  });

  it("crossed-out goals stay crossed out after finalizing and after editing answers", () => {
    const s = skipGoal(createSaved(cs, today), "p-linkedin-setup", today);
    expect(placements(finalize(s, today).plan)["p-linkedin-setup"]).toBeUndefined();
    expect(createSaved({ ...cs, weeklyHours: 10 }, today, s).skipped).toEqual(["p-linkedin-setup"]);
  });

  it("plans saved before 0.9.0 open as they were: final, nothing crossed out", () => {
    const s = createSaved(cs, today);
    const old = { ...s } as Partial<typeof s>;
    delete old.finalized; delete old.skipped;
    const n = normalize(old as typeof s);
    expect(n.finalized).toBe(true);
    expect(n.skipped).toEqual([]);
  });

  // Audit 2026-12-05 (UI1/P03), ALGORITHM.md §4: "Undo is removing it from skippedGoals; the plan is then exactly what it
  // was." Undo re-planned from the plan without the goal, whose slot other goals had taken.
  it("Undo after 'Not for me' or 'Mark as done' puts the plan back as it was", () => {
    const camden: Answers = { ...emptyAnswers(), status: "college-student", school: "rutgers-camden", majorId: "economics", year: 4, semester: 1,
      yearTerm: "4F", trackId: "commercial-banking-credit", horizon: "after-graduation", enrollment: "full-time", weeklyHours: 10, summer: "part",
      experience: ["recommenders", "linkedin-strong", "thesis"], graduation: "year-later" } as Answers;
    // Fix-check: a goal placed only while the other was out (f-handshake-profile) must not stay after Undo.
    const art: Answers = { ...emptyAnswers(), status: "college-student", school: "rutgers-nb", majorId: "art-history", year: 1, semester: 1,
      yearTerm: "1F", trackId: "packaging-cpg", horizon: "6mo", enrollment: "full-time", weeklyHours: 2, summer: "none",
      experience: ["pharm-intern", "writing-clips", "virtual-sim", "job"] } as Answers;
    const cases: [Answers, string, string][] = [[{ ...cs, year: 2, semester: 1, yearTerm: "2F", weeklyHours: 10 } as Answers, "p-github-setup", "2026-12-05"],
      // 2026-11-20, not 12-05: from engine 0.25.0 a fall with under three weeks left plans from spring (audit BL-03).
      [camden, "p-writing-portfolio", "2026-11-20"], [art, "e-join-orgs", "2027-06-20"]];
    for (const [a, g, day] of cases) for (const fin of [false, true]) {
      const s0 = fin ? finalize(createSaved(a, day), day) : createSaved(a, day);
      expect(placements(s0.plan)[g], `${g} is planned`).toBeDefined();
      expect(placements(undoSkip(skipGoal(s0, g, day), g, day).plan), `${a.school} ${g} skip+undo`).toEqual(placements(s0.plan));
      expect(placements(undoDone(markDone(s0, g, day), g, day).plan), `${a.school} ${g} done+undo`).toEqual(placements(s0.plan));
    }
  });
});
