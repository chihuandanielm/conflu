// Phase 4 of docs/EXPANSION_PLAN.md (engine 0.17.0): any major can take any path. A student whose major isn't one of
// the path's usual majors gets bridge steps for what their major doesn't usually give, and the path's own steps show
// resources meant for the path's usual majors.
// Run: node --experimental-strip-types --test test/bridge.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { buildPlan } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { PlanInput, Dataset } from "../src/engine/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = loadDataset(join(root, "data"));
const majors = new Set((JSON.parse(readFileSync(join(root, "data/majors.json"), "utf8")).majors as { id: string }[]).map((m) => m.id));
const goalIds = new Set(data.goals.map((g) => g.id));
const at = (majorId: string, trackId: string, extra: Partial<PlanInput> = {}): PlanInput => ({
  status: "college-student", majorId, year: 1, semester: 1, trackId, school: "rutgers-nb", horizon: "graduation",
  today: "2026-10-01", weeklyHours: 8, summer: "full", ...extra } as PlanInput);
const items = (input: PlanInput, d: Dataset = data) => buildPlan(input, d).terms.flatMap((t) => t.items);
const ids = (input: PlanInput) => new Set(items(input).map((i) => i.goalId.split("@")[0]));
const BRIDGE_WHY = /^Bridge step:/;
const NOTICE = /bridge steps/;

test("every path has bridge steps; per-major notes name real majors outside the path (data 2026.12.03-2)", () => {
  for (const t of data.tracks.filter((x) => x.id !== "exploring")) {
    const b = t.bridge;
    assert.ok(b && Object.keys(b.goals).length >= 1, `${t.id} has bridge goals`);
    for (const [g, w] of Object.entries(b!.goals)) { assert.ok(goalIds.has(g), `${t.id}: ${g}`); assert.ok(w > 0 && w <= 1, `${t.id}: ${g} weight`); }
    if (b!.note) assert.match(b!.note, /^[A-Z].{20,240}[.)]$/, `${t.id}: note`);
    for (const [m, x] of Object.entries(b!.majors ?? {})) {
      assert.ok(majors.has(m), `${t.id}: major ${m}`);
      assert.ok(!t.suggestedMajors.includes(m), `${t.id}: ${m} is already a usual major`);
      assert.match(x.note, /^[A-Z].{15,240}[.)]$/, `${t.id}/${m}: note`);
      for (const g of Object.keys(x.goals)) assert.ok(goalIds.has(g), `${t.id}/${m}: ${g}`);
    }
  }
});

test("a usual major's plan is the same with or without bridge data", () => {
  for (const t of data.tracks.filter((x) => x.id !== "exploring")) {
    const plain: Dataset = { ...data, tracks: data.tracks.map((x) => (x.id === t.id ? { ...x, bridge: undefined } : x)) };
    for (const year of [1, 3] as const) {
      const input = at(t.suggestedMajors[0]!, t.id, { year });
      const a = buildPlan(input, data), b = buildPlan(input, plain);
      assert.deepEqual(a.terms.map((x) => x.items.map((i) => i.goalId)), b.terms.map((x) => x.items.map((i) => i.goalId)), `${t.id} y${year}`);
      assert.ok(!a.warnings.some((w) => NOTICE.test(w)), `${t.id}: no bridge notice for a usual major`);
      assert.ok(!a.terms.some((x) => x.items.some((i) => i.why.some((w) => BRIDGE_WHY.test(w)))), `${t.id}: no bridge step for a usual major`);
    }
  }
});

test("an English major on the software path gets the bridge, says so, and sees CS50 for Python", () => {
  const input = at("english", "software-engineering");
  const p = buildPlan(input, data);
  const got = ids(input);
  for (const g of ["s-python", "s-dsa", "e-personal-project"]) assert.ok(got.has(g), g);
  assert.ok(p.warnings.some((w) => NOTICE.test(w)), "the plan says it adds bridge steps");
  const py = p.terms.flatMap((t) => t.items).find((i) => i.goalId === "s-python")!;
  // Engine 0.18.0: a resource named for the path ranks first (data 2026.12.03-6: the PCEP Python certification).
  assert.ok(py.resources.some((r) => data.resources.find((x) => x.id === r.id)!.paths?.includes("software-engineering")), "a resource for the path shows");
  // Crossover (0.17.0) still works when no path resource takes the place: CS50, tagged for CS majors, reaches the English major.
  const noPaths: Dataset = { ...data, resources: data.resources.filter((r) => !r.paths) };
  const py0 = buildPlan(input, noPaths).terms.flatMap((t) => t.items).find((i) => i.goalId === "s-python")!;
  assert.ok(py0.resources.some((r) => r.id === "cs50"), "a resource for the path's usual majors crosses over");
  // A step that isn't the path's own keeps the student's major filter.
  const resume = p.terms.flatMap((t) => t.items).find((i) => i.goalId === "f-resume-v1");
  if (resume) for (const r of resume.resources) assert.ok(data.resources.find((x) => x.id === r.id)!.majors.some((m) => m === "all" || m === "english"), r.id);
});

test("bridge steps that the path doesn't already weigh as high explain themselves", () => {
  const input = at("history", "data-analytics");
  const all = items(input);
  const t = data.tracks.find((x) => x.id === "data-analytics")!;
  const base = (g: string) => t.boosts[g] ?? data.goals.find((x) => x.id === g)!.baseWeight;
  const raised = Object.entries(t.bridge!.goals).filter(([g, w]) => w > base(g)).map(([g]) => g);
  assert.ok(raised.length > 0);
  for (const it of all.filter((i) => raised.includes(i.goalId.split("@")[0]!))) { assert.ok(it.why.some((w) => BRIDGE_WHY.test(w)), it.goalId); assert.equal(it.bridge, true); }
  const bridgeOnly = new Set(data.goals.filter((g) => g.bridgeOnly).map((g) => g.id));
  for (const it of all.filter((i) => !(i.goalId.split("@")[0]! in t.bridge!.goals) && !bridgeOnly.has(i.goalId))) assert.ok(!it.why.some((w) => BRIDGE_WHY.test(w)), it.goalId);
});

test("a major with its own bridge note gets that note and its steps", () => {
  const t = data.tracks.find((x) => x.id === "ai-ml-engineering")!;
  const [m, x] = Object.entries(t.bridge!.majors!)[0]!;
  const p = buildPlan(at(m, t.id), data);
  assert.ok(p.warnings.some((w) => w.includes(x.note.replace(/[.)]$/, ""))), "the major's own bridge note is shown");
  const got = new Set(p.terms.flatMap((tt) => tt.items.map((i) => i.goalId.split("@")[0])));
  assert.ok(Object.keys(x.goals).some((g) => got.has(g)), "at least one of its bridge steps is planned");
});

test("a bridge never plans a step only a degree program gives", () => {
  const only = new Set(data.goals.filter((g) => g.majorRule === "only").map((g) => g.id));
  for (const t of data.tracks.filter((x) => x.id !== "exploring")) {
    const plan = items(at("history", t.id, { year: 2 }));
    for (const it of plan) {
      const g = data.goals.find((x) => x.id === it.goalId.split("@")[0])!;
      if (only.has(g.id)) assert.ok(g.majors!.includes("history"), `${t.id}: ${g.id}`);
    }
  }
});

test("a student outside the path's usual majors maps the courses it needs; nobody else gets that step", () => {
  for (const [m, t] of [["history", "medicine"], ["english", "software-engineering"], ["art", "nursing-clinical"]] as const) {
    const it = items(at(m, t)).find((i) => i.goalId === "a-bridge-courses");
    assert.ok(it, `${m} on ${t}`);
    assert.equal(it!.bridge, true);
  }
  for (const t of data.tracks) {
    const m = t.id === "exploring" ? "history" : t.suggestedMajors[0]!;
    assert.ok(!ids(at(m, t.id)).has("a-bridge-courses"), `${t.id} / ${m}`);
  }
});
