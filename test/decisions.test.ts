// Owner decisions on the 2026-12-09 audit (engine 0.25.0). Each test names the finding it settles.
// Run: node --experimental-strip-types --test test/decisions.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan, groupFit, identitySet, LEGAL } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { PlanInput } from "../src/engine/types.ts";
import { PERSONAS, TERM_DATES, on } from "../scripts/personas.ts";

const d = loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data"));
type Plan = ReturnType<typeof buildPlan>;
const persona = (id: string) => PERSONAS.find((p) => p.id === id)!;
const termsOf = (p: Plan, goalId: string) => p.terms.map((t, i) => (t.items.some((x) => x.goalId.split("@")[0] === goalId && !x.option) ? i : -1)).filter((i) => i >= 0);
const placed = (p: Plan) => new Set(p.terms.flatMap((t) => t.items.filter((x) => !x.option).map((x) => x.goalId)));
const input = (o: Partial<PlanInput> & Pick<PlanInput, "majorId" | "year" | "trackId" | "today">): PlanInput => ({ status: "college-student", horizon: "graduation",
  weeklyHours: 10, summer: "full", school: "rutgers-nb", location: "nj", citizenship: "us-citizen", identity: [], experience: [], ...o } as PlanInput);

test("C7: a goal whose window closes before it can finish isn't started; the essential step gets the term", () => {
  // Before: a CS senior's fall went to a 90-hour research assistant job (low importance, two terms) that closes this
  // term, while "Solve 100 data structures and algorithms problems" (essential, closes this term too) was next in line.
  const p = buildPlan(on(persona("S15"), "2026-10-21"), d);
  assert.deepEqual(termsOf(p, "e-research-assistant"), [], "the research job isn't started in its last term");
  assert.ok(p.backlog.some((b) => b.goalId === "e-research-assistant" && b.kind === "past"), "and it isn't called next in line");
  // S15 hasn't said they know Python, which DSA practice needs first; with it, DSA takes this term.
  const py = buildPlan({ ...on(persona("S15"), "2026-10-21"), skills: ["python"] }, d);
  assert.deepEqual(termsOf(py, "e-research-assistant"), []);
  assert.equal(termsOf(py, "s-dsa")[0], 0, "DSA practice is planned this term");
});

test("C5: research, informational interviews and volunteering come before the last application they feed, never after", () => {
  const late: string[] = [];
  const feeders = d.goals.filter((g) => g.feeds?.length);
  assert.ok(feeders.length >= 3, "feeders are in the data");
  for (const t of d.tracks) for (const [year, semester, today] of [[2, 2, "2027-03-10"], [3, 1, "2026-10-21"], [3, 2, "2027-03-10"]] as const) for (const weeklyHours of [5, 15]) {
    const p = buildPlan(input({ majorId: t.suggestedMajors[0] ?? "economics", year, semester, trackId: t.id, today, weeklyHours, gradApps: "this-cycle" }), d);
    // A feeder that still prepares for a later application (planned, or queued next) isn't late: it must not start after the last one it feeds.
    for (const g of feeders) {
      const mine = termsOf(p, g.id), theirs = g.feeds!.flatMap((f) => termsOf(p, f));
      const queued = p.backlog.some((b) => b.kind === "next" && g.feeds!.includes(b.goalId.split("@")[0]));
      if (mine.length && theirs.length && !queued && mine[0] > Math.max(...theirs)) late.push(`${t.id} ${year}${semester} ${weeklyHours}h: ${g.id} after ${g.feeds!.join("/")}`);
    }
  }
  assert.deepEqual(late, []);
});

test("M01: ticking an identity box never takes a goal out of the plan", () => {
  const boxes = (d.intake as unknown as { optionalIdentity: { tags: string[] } }).optionalIdentity.tags;
  const lost: string[] = [];
  for (const pr of PERSONAS.slice(0, 24)) for (const today of ["2026-10-21", "2027-03-10"]) {
    const base = { ...on(pr, today), identity: [] };
    const without = placed(buildPlan(base, d));
    for (const box of boxes) {
      const withIt = placed(buildPlan({ ...base, identity: [box] }, d));
      for (const g of without) if (!withIt.has(g)) lost.push(`${pr.id} ${today} +${box}: lost ${g}`);
    }
  }
  assert.deepEqual(lost, []);
});

test("BL-03: with under three weeks of a term left, the plan starts next term and says why", () => {
  const p1 = persona("P1");
  const end = buildPlan(on(p1, "2026-12-09"), d);
  assert.equal(end.terms[0].code, "1S", "nothing new in the last two weeks of fall: the plan starts with spring");
  assert.ok(end.terms[0].items.length > 0, "spring is planned");
  assert.ok(end.warnings.some((w) => /nearly over/.test(w)), "a notice says the term is nearly over");
  const mid = buildPlan(on(p1, "2026-11-20"), d);
  assert.equal(mid.terms[0].code, "1F", "with a month left the term is still planned");
  assert.ok(mid.terms[0].items.length > 0);
  assert.ok(!mid.warnings.some((w) => /nearly over/.test(w)));
});

test("DGI-02 / BL-05: when a goal's own first resource is on a step, it leads the step", () => {
  // Before: "Create your StudentAid.gov account" linked the TAG page for a low-income student (TAG scored higher).
  const wrong: string[] = [];
  for (const pr of PERSONAS) for (const { date, semester } of TERM_DATES.filter((x) => x.when === "middle")) {
    const inp = { ...on(pr, date), ...(semester ? { semester } : {}) };
    const p = buildPlan(inp, d), me = identitySet(inp);
    for (const t of p.terms) for (const it of t.items) {
      const goal = d.goals.find((g) => g.id === it.goalId.split("@")[0])!;
      const first = d.resources.find((r) => r.id === goal.resources[0]);
      // Kept from leading, as before: a program for a group the student didn't tick, a paused one, and on a goal that
      // is mostly clubs, everything but the campus directory (engine 0.21.0, 0.23.0).
      if (!first || first.status === "paused" || groupFit(first.identity.filter((x) => !LEGAL.has(x)), me) === "unmatched") continue;
      if (goal.resources.filter((id) => d.resources.find((r) => r.id === id)?.type === "club").length * 2 > goal.resources.length) continue;
      const ids = it.resources.map((r) => r.id);
      if (ids.includes(first.id) && ids[0] !== first.id) wrong.push(`${pr.id} ${date} ${it.goalId}: ${ids[0]} before ${first.id}`);
    }
  }
  assert.deepEqual(wrong, []);
});

test("C3: the next-in-line notice says how many hours a week would fit it, and offers a summer only when one could help", () => {
  const bad: string[] = [];
  let seen = 0;
  for (const pr of PERSONAS) for (const { date, semester } of TERM_DATES.filter((x) => x.when !== "end")) {
    const inp = { ...on(pr, date), ...(semester ? { semester } : {}) };
    const p = buildPlan(inp, d);
    for (const w of p.warnings.filter((x) => /next in line/.test(x))) {
      seen++;
      if (!/about \d+ more hours? a week/.test(w)) bad.push(`${pr.id} ${date}: no hours: ${w}`);
      if (/free up a summer/.test(w) && (inp.summer ?? "full") === "full") bad.push(`${pr.id} ${date}: summer already free: ${w}`);
    }
  }
  assert.ok(seen > 0, "the notice is shown somewhere");
  assert.deepEqual(bad, []);
});

test("C2: applying this cycle when the cycle has passed says so and names the next one", () => {
  for (const id of ["S8", "S14"]) for (const today of ["2027-03-10"]) {
    const p = buildPlan(on(persona(id), today), d);
    assert.ok(p.warnings.some((w) => /this cycle/.test(w) && /gap year/.test(w)), `${id} ${today}: ${JSON.stringify(p.warnings)}`);
  }
});

test("re-planning a plan around its own placements gives the same plan (what Undo and a refresh rely on)", () => {
  // Found while making the 0.25.0 changes: a rank pull toward the application a goal feeds made one plan flip between
  // two versions on every refresh, so Undo didn't put it back. The pull was dropped; this sweep keeps it out.
  const moved: string[] = [];
  const where = (p: Plan) => Object.fromEntries(p.terms.flatMap((t) => t.items.filter((i) => !i.option).map((i) => [i.goalId, t.code])));
  for (const pr of PERSONAS) for (const { date, semester } of TERM_DATES) {
    const inp = { ...on(pr, date), ...(semester ? { semester } : {}) };
    const a = buildPlan(inp, d);
    const b = buildPlan({ ...inp, previousPlan: where(a) }, d);
    if (JSON.stringify(where(a)) !== JSON.stringify(where(b))) moved.push(`${pr.id} ${date}`);
  }
  // Already unsettled before 0.25.0 (engine 0.24.0 had nine, these seven among them): the stability bonus can tip a
  // close call on the second run. Listed for the owner (audit report, "New finding"); no new case may join them.
  const known = ["C3 2026-09-03", "C3 2026-10-21", "O2 2026-12-09", "O2 2027-01-21", "L4 2026-09-03", "L4 2027-08-19", "P1 2027-04-28"];
  assert.deepEqual(moved.filter((x) => !known.includes(x)), []);
});

test("DGI-01 / DGI-07: a program for students like them ranks higher on a step only within the fields it names", () => {
  // The same students against the same data without `areas`: off the field a program never ranks higher than without
  // them; on its field nothing changes.
  const plain = { ...d, resources: d.resources.map((r) => { const { areas: _, ...rest } = r; return rest; }) };
  const fielded = new Map(d.resources.filter((r) => r.areas).map((r) => [r.id, r.areas!]));
  assert.ok(fielded.has("colorstack-rutgers-newark"), "ColorStack names its field");
  const wrong: string[] = [];
  let lowered = 0;
  for (const t of d.tracks.filter((x) => x.area)) for (const today of ["2026-10-01", "2027-02-15"]) {
    const base = input({ majorId: t.suggestedMajors[0] ?? "economics", trackId: t.id, year: 2, today, school: "rutgers-newark", identity: ["black", "latino", "lgbtq"] });
    const at = (p: Plan) => new Map(p.terms.flatMap((x) => x.items).map((i) => [i.goalId, i.resources.map((r) => r.id)]));
    const now = at(buildPlan(base, d)), before = at(buildPlan(base, plain));
    for (const [g, ids] of now) for (const [rid, areas] of fielded) {
      const was = before.get(g)?.indexOf(rid) ?? -1, is = ids.indexOf(rid);
      if (was < 0 || is < 0) continue;
      if (areas.includes(t.area!) ? is !== was : is < was) wrong.push(`${t.id} ${today} ${g}: ${rid} ${was} -> ${is}`);
      if (is > was) lowered++;
    }
  }
  assert.deepEqual(wrong, []);
  assert.ok(lowered > 0, "off its field, a program for the student's group no longer gets the +2");
});

test("C5 in a draft: options shown only in the draft never count as applications still ahead (simulate R24)", () => {
  const base = input({ majorId: "dance", trackId: "performing-arts", year: 2, semester: 2, today: "2027-06-20", weeklyHours: 15, horizon: "1yr" });
  const sig = (p: Plan) => p.terms.map((t) => `${t.code}:${t.items.filter((x) => !x.option).map((x) => x.goalId).join(",")}`).join(" | ");
  assert.equal(sig(buildPlan({ ...base, draft: true }, d)), sig(buildPlan(base, d)));
});
