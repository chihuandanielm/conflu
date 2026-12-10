// Population sweeps (audit 2026-12-09): checks over many students and dates at once, built from the failures students
// found by using the site. Personas and dates come from scripts/personas.ts.
// Run: node --experimental-strip-types --test test/population.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { PlanInput } from "../src/engine/types.ts";

const d = loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data"));
const placedIn = (p: ReturnType<typeof buildPlan>, goalId: string) => p.terms.filter((t) => t.items.some((i) => i.goalId === goalId)).map((t) => t.code);

test("a junior starting from zero is planned to apply for a target-field internship while the round is open (audit C1)", () => {
  // Before (engine 0.23.0): 0 of 53 job paths placed the application for a junior; its 2-hour mock-interview
  // prerequisite took a slot only after the application's last term, so the application sat in "next".
  // At 5 hours a week a term holds 3 goals, and resume, pitch and mock interview fill them: whether the application
  // should get a fourth slot or a notice is the owner's call (audit report, "Needs a decision"), so 5 h isn't asserted.
  const paths = d.tracks.filter((t) => t.outcome !== "grad-school" && t.id !== "exploring" && !t.suppress.includes("ap-internship-target"));
  assert.ok(paths.length >= 40);
  const missed: string[] = [];
  for (const t of paths) for (const [semester, today] of [[1, "2026-10-21"], [2, "2027-03-10"]] as const) for (const weeklyHours of [10, 15]) {
    const input = { status: "college-student", majorId: t.suggestedMajors[0] ?? "economics", year: 3, semester, trackId: t.id, horizon: "graduation",
      today, weeklyHours, summer: "full", school: "rutgers-nb", location: "nj", citizenship: "us-citizen", identity: [], experience: [] } as PlanInput;
    const p = buildPlan(input, d);
    const at = placedIn(p, "ap-internship-target");
    if (!at.some((c) => c === "3F" || c === "3S")) missed.push(`${t.id} 3${semester === 1 ? "F" : "S"} ${weeklyHours}h`);
  }
  // Three spring terms are already full of must-dos (Security+, 50 h; the research assistant job, 45 h; grant writing
  // and volunteering, 50 h): there the choice is the same owner decision as at 5 h. Every other case places it.
  assert.deepEqual(missed, ["cybersecurity 3S 10h", "market-social-research 3S 10h", "nonprofit-public-management 3S 10h"]);
});

test("every planned step has somewhere to start, for every persona on every date (audit FH06)", async () => {
  // Engine 0.15.0's promise: a resource, a how-to guide, or what to look for at the student's own school. A marketing
  // student's hackathon and an art student's job simulation had none.
  const { PERSONAS, TERM_DATES, on } = await import("../scripts/personas.ts");
  const goals = new Map(d.goals.map((g) => [g.id, g]));
  const empty = new Set<string>(); let items = 0;
  for (const persona of PERSONAS) for (const td of TERM_DATES) for (const weeklyHours of [5, 15]) {
    const input = { ...on(persona, td.date), weeklyHours, ...(td.semester ? { semester: td.semester } : {}) } as PlanInput;
    for (const t of buildPlan(input, d).terms) for (const it of t.items) {
      items++;
      if (!it.resources.length && !it.findOnCampus && !(goals.get(it.goalId.split("@")[0])!.guides ?? []).length) empty.add(`${persona.id} ${it.goalId}`);
    }
  }
  assert.ok(items > 10000);
  assert.deepEqual([...empty].sort(), []);
});
