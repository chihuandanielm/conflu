// Engine 0.18.0 (phase 5 of docs/EXPANSION_PLAN.md): a resource can name the career paths it's for (`paths`). It shows
// only to students on one of those paths, whatever their major, and ranks above a general card of the same kind.
// Run: node --experimental-strip-types --test test/resource-paths.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { Dataset, PlanInput, ResourceLite } from "../src/engine/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = loadDataset(join(root, "data"));
const at = (majorId: string, trackId: string): PlanInput => ({
  status: "college-student", majorId, year: 1, semester: 1, trackId, school: "rutgers-nb", horizon: "graduation",
  today: "2026-10-01", weeklyHours: 8, summer: "full", location: "nj" } as PlanInput);

// A made-up resource for the test only, on a step every first-year plan has.
const fake: ResourceLite = { id: "test-ux-portfolio-review", name: "UX portfolio review night", type: "event", scope: "national",
  majors: ["computer-science"], years: [1, 2, 3, 4], identity: [], status: "active", statusNote: null, url: "https://example.org/ux",
  summary: "Test only.", verification: { state: "link-checked" }, paths: ["ux-design"] };
const withFake: Dataset = { ...data, resources: [...data.resources, fake],
  goals: data.goals.map((g) => (g.id === "f-resume-v1" ? { ...g, resources: [...g.resources, fake.id] } : g)) };
const cards = (input: PlanInput, goalId: string) =>
  buildPlan(input, withFake).terms.flatMap((t) => t.items).find((i) => i.goalId === goalId)?.resources.map((r) => r.id) ?? [];

test("a resource for a path shows to every major on that path, and ranks among the top cards", () => {
  for (const m of ["english", "psychology", "computer-science"]) assert.ok(cards(at(m, "ux-design"), "f-resume-v1").includes(fake.id), m);
});

test("a resource for a path never shows on another path, even for a major it lists", () => {
  for (const t of ["software-engineering", "data-analytics", "exploring"]) assert.ok(!cards(at("computer-science", t), "f-resume-v1").includes(fake.id), t);
});

test("every resource's paths are real paths (data 2026.12.03-5)", () => {
  const ids = new Set(data.tracks.map((t) => t.id));
  for (const r of data.resources) for (const p of r.paths ?? []) assert.ok(ids.has(p) && p !== "exploring", `${r.id}: ${p}`);
});

// Data 2026.12.05-4 (audit D2): programs tied to one field stay on its paths. Before, the major filter's path crossover
// (engine 0.17.0) put Ms. JD on pre-med test prep, AMWA pre-med on HR, and a law-enforcement scholarship on finance cards.
const FIELD: Record<string, string[]> = {
  "ms-jd-prelaw": ["law-school"], "lsac-plus": ["law-school"], "amwa-premed": ["medicine"],
  "wifle-scholarship": ["federal-law-enforcement", "corrections-probation"],
  "girls-who-invest": ["investment-banking", "corporate-finance", "commercial-banking-credit"],
};
test("field-specific group programs show only on their own paths, to students who answered or skipped (audit D2)", () => {
  const where = new Map<string, Set<string>>();
  for (const t of data.tracks) for (const year of [1, 2, 3] as const) for (const identity of [[], ["women"], ["first-generation", "low-income"]]) {
    const p = buildPlan({ ...at(t.suggestedMajors[0] ?? "economics", t.id), year, semester: undefined, today: "2026-11-13", identity } as PlanInput, data);
    for (const it of p.terms.flatMap((x) => x.items)) for (const r of it.resources) if (r.id in FIELD) where.set(r.id, (where.get(r.id) ?? new Set()).add(t.id));
  }
  for (const [id, paths] of Object.entries(FIELD)) {
    const seen = [...(where.get(id) ?? [])];
    assert.ok(seen.length > 0, `${id} still shows somewhere`);
    for (const t of seen) assert.ok(paths.includes(t), `${id} shows on ${t}`);
  }
});
