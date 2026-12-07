// Engine 0.22.0 (docs/RESOURCES_PLAN.md A): a step appears only on paths it fits. The owner saw "Pass the Praxis
// subject test for your teaching field" on a human resources plan; the 2026-12-07 sweep found it on 1,437 of 2,992
// plans for other paths, and CASPA, VMCAS and genetic counseling applications on job paths too.
// Run: node --experimental-strip-types --test test/goal-paths.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { Plan, PlanInput } from "../src/engine/types.ts";

const d = loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data"));
const goal = new Map(d.goals.map((g) => [g.id, g]));
const base = (o: Partial<PlanInput>): PlanInput => ({ status: "college-student", majorId: "psychology", year: 2, trackId: "human-resources",
  horizon: "graduation", today: "2026-09-10", weeklyHours: 10, school: "rutgers-nb", identity: [], experience: [], ...o } as PlanInput);
/** Every goal the student is shown: planned, draft options, ongoing, and "when you have more time". */
const shown = (p: Plan) => new Set([...p.terms.flatMap((t) => t.items.map((i) => i.goalId)), ...p.ongoing.map((o) => o.goalId),
  ...p.backlog.filter((b) => b.kind === "next" || b.kind === "optional").map((b) => b.goalId)].map((g) => g.split("@")[0]));

test("a human resources plan never offers the Praxis teaching test, draft or final", () => {
  for (const majorId of ["human-resource-management", "psychology", "labor-employment-relations"]) for (const year of [1, 2, 3, 4] as const)
    for (const draft of [false, true]) {
      const p = buildPlan(base({ majorId, year, draft, weeklyHours: draft ? 15 : 8 }), d);
      assert.ok(!shown(p).has("a-praxis-subject"), `${majorId} year ${year} draft ${draft}`);
    }
});

test("the paths that need them still get them", () => {
  assert.ok(shown(buildPlan(base({ trackId: "k12-teaching", majorId: "english", year: 3 }), d)).has("a-praxis-subject"));
  assert.ok(shown(buildPlan(base({ trackId: "physician-assistant", majorId: "biological-sciences", year: 3 }), d)).has("a-caspa"));
  assert.ok(shown(buildPlan(base({ trackId: "veterinary-medicine", majorId: "animal-science", year: 3 }), d)).has("a-vmcas"));
});

test("no plan shows a step for other paths, or a grad-school step on a job path that doesn't ask for it", () => {
  let plans = 0;
  for (const t of d.tracks) {
    // What the path asks for, and the steps those need first (social work asks for MSW applications, which need letters).
    const asks = new Set([...Object.keys(t.boosts), ...t.gates]);
    for (let grew = true; grew;) { grew = false; for (const a of [...asks]) for (const pre of goal.get(a)?.prereqs ?? []) if (!asks.has(pre)) { asks.add(pre); grew = true; } }
    for (const majorId of [...t.suggestedMajors.slice(0, 2), "psychology"]) for (const year of [1, 3, 4] as const) for (const draft of [false, true]) {
      const p = buildPlan(base({ trackId: t.id, majorId, year, draft, weeklyHours: draft ? 15 : 8 }), d); plans++;
      for (const gid of shown(p)) {
        const g = goal.get(gid)!;
        if (g.paths) assert.ok(g.paths.includes(t.id), `${gid} on ${t.id}`);
        // "Still exploring" may be headed to grad school, so it keeps the general grad steps (review 2026-12-07); never
        // another path's own application (CASPA, VMCAS), which name their paths.
        if (g.gradStep && t.outcome !== "grad-school" && t.id !== "exploring") assert.ok(asks.has(gid), `grad step ${gid} on job path ${t.id} (${majorId}, year ${year})`);
      }
    }
  }
  assert.ok(plans > 700);
});

test("a student still exploring keeps the general grad-school steps as options, never another path's own application", () => {
  const seen = new Set<string>();
  for (const year of [2, 3] as const) for (const today of ["2026-09-10", "2027-02-01"])
    for (const gid of shown(buildPlan(base({ trackId: "exploring", majorId: "psychology", year, today, draft: true, weeklyHours: 15 }), d))) seen.add(gid);
  assert.ok(["a-letters", "a-grad-list", "a-personal-statement", "a-test-prep"].some((g) => seen.has(g)), [...seen].join(","));
  for (const g of ["a-caspa", "a-vmcas", "a-gc-apps", "a-dat", "a-dietetics-apps", "a-mlis-apps", "a-praxis-subject"]) assert.ok(!seen.has(g), g);
});
