// Phase 5 resource targets (docs/EXPANSION_PLAN.md): what a student should see, measured over plans for every path's
// usual majors at each Rutgers campus that offers them. `test/targets.test.ts` holds the data to them.
// Run: node --experimental-strip-types scripts/targets.ts
import { buildPlan } from "../src/engine/engine.ts";
import { readFileSync } from "node:fs";
import type { Dataset, ResourceLite } from "../src/engine/types.ts";

// Campuses that offer each major: a plan for a major a campus doesn't offer isn't a real student.
const offered = new Map((JSON.parse(readFileSync(new URL("../data/majors.json", import.meta.url), "utf8")).majors as { id: string; offeredAt?: Record<string, unknown> }[])
  .map((m) => [m.id, new Set(Object.keys(m.offeredAt ?? {}))]));

export const TARGETS = { ownPerPath: 15, oppThreeCards: 0.9, genericOnlyMax: 0.1, howtoTwoCards: 0.95, eventsPerAreaSeason: 1 };
// What the data holds now (data 2026.12.03-6, 1,002 resources, every new one checked by search). The test keeps the data
// from falling below these; raise them toward TARGETS as real resources are found, never by padding.
export const FLOORS = { ownPerPath: 12, oppThreeCards: 0.7, genericOnlyMax: 0.14, howtoTwoCards: 0.95, eventsPerAreaSeason: 1 };
const OPP_LANES = new Set(["experience", "applications", "network", "credentials"]);
const HOWTO_LANES = new Set(["foundation", "presence", "academics", "skills"]);
const OPP_TYPES = new Set(["internship", "employer_program", "pipeline_program", "research_program", "competition", "event", "conference",
  "professional_org", "scholarship", "fellowship", "co_op", "job_board", "club", "program", "federal_program", "certification", "grant", "service_program"]);
const GENERIC_TYPES = new Set(["directory", "guide", "campus_office", "tool", "job_board"]);
const EVENT = (r: ResourceLite) => ["competition", "event", "conference"].includes(r.type) || /hackathon|game jam|challenge|datathon/i.test(r.name);

export function measure(data: Dataset) {
  const res = new Map(data.resources.map((r) => [r.id, r]));
  const goal = new Map(data.goals.map((g) => [g.id, g]));
  const paths = data.tracks.filter((t) => t.id !== "exploring");
  // A path's steps: its own (boosts, gates, bridge) plus every step its students' plans hold (joining a club, a conference).
  const planned: Record<string, Set<string>> = {};
  const plans = (t: (typeof paths)[number]) => t.suggestedMajors.flatMap((majorId) => ["nb", "newark", "camden"].filter((c) => offered.get(majorId)?.has(c)).map((c) => `rutgers-${c}`).flatMap((school) => [1, 3].map((year) =>
    buildPlan({ status: "college-student", majorId, year, semester: 1, trackId: t.id, school, horizon: "graduation", today: "2026-10-01", weeklyHours: 8, summer: "full", location: "nj" } as never, data))));
  const all = new Map(paths.map((t) => [t.id, plans(t)]));
  for (const t of paths) planned[t.id] = new Set(all.get(t.id)!.flatMap((p) => p.terms.flatMap((x) => x.items.map((i) => i.goalId.split("@")[0]!))));
  const pathGoals = (t: (typeof paths)[number]) => new Set([...Object.keys(t.boosts), ...t.gates, ...Object.keys(t.bridge?.goals ?? {}), ...planned[t.id]!]);

  // 1. Opportunity resources that belong to each path: named for it, or tagged for its usual majors, on its steps.
  const own: Record<string, number> = {};
  for (const t of paths) {
    const ids = new Set([...pathGoals(t)].flatMap((g) => goal.get(g)?.resources ?? []));
    own[t.id] = [...ids].filter((id) => { const r = res.get(id); if (!r || !OPP_TYPES.has(r.type) || r.status === "ended") return false;
      return r.paths ? r.paths.includes(t.id) : !r.majors.includes("all") && r.majors.some((m) => t.suggestedMajors.includes(m)); }).length;
  }

  // 2–4. What plans show.
  let opp = 0, opp3 = 0, steps = 0, genericOnly = 0, howto = 0, howto2 = 0;
  for (const t of paths) for (const p of all.get(t.id)!) {
    for (const it of p.terms.flatMap((x) => x.items)) {
      const cards = it.resources.map((r) => res.get(r.id)!);
      // Generic cards are right for a resume step; on an opportunity step (an internship, a society, a competition)
      // they mean the student has nothing specific to apply to.
      if (OPP_LANES.has(it.lane)) { opp++; steps++; if (cards.length >= 3) opp3++;
        if (cards.every((r) => !r.paths && r.majors.includes("all") && GENERIC_TYPES.has(r.type))) genericOnly++; }
      // A how-to step's drawer shows its cards and its guides together.
      if (HOWTO_LANES.has(it.lane)) { howto++; if (new Set([...cards.map((r) => r.id), ...(goal.get(it.goalId.split("@")[0]!)?.guides ?? [])]).size >= 2) howto2++; }
    }
  }

  // 5. Hackathons, competitions, build events, and conferences on each area's paths, by semester.
  const events: Record<string, { fall: number; spring: number }> = {};
  for (const t of paths) {
    const e = (events[t.area!] ??= { fall: 0, spring: 0 });
    const ids = new Set([...pathGoals(t)].flatMap((g) => goal.get(g)?.resources ?? []));
    for (const id of ids) { const r = res.get(id); if (!r || !EVENT(r) || r.status === "ended" || (r.paths && !r.paths.includes(t.id))) continue;
      const s = (r as ResourceLite & { season?: string | null }).season;
      if (!s || s === "fall" || s === "academic-year" || s === "year-round") e.fall++;
      if (!s || s === "spring" || s === "academic-year" || s === "year-round") e.spring++; }
  }
  return { own, oppThreeCards: opp3 / opp, genericOnly: genericOnly / steps, howtoTwoCards: howto2 / howto, events, resources: data.resources.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { loadDataset } = await import("../src/engine/load.ts");
  const m = measure(loadDataset(new URL("../data", import.meta.url).pathname));
  const short = Object.entries(m.own).filter(([, n]) => n < TARGETS.ownPerPath).sort((a, b) => a[1] - b[1]);
  console.log(`resources: ${m.resources}`);
  console.log(`1. paths under ${TARGETS.ownPerPath} own opportunity resources: ${short.length} of ${Object.keys(m.own).length}`);
  console.log(`   ${short.map(([t, n]) => `${t} ${n}`).join(", ")}`);
  console.log(`2. opportunity steps with 3+ cards: ${(100 * m.oppThreeCards).toFixed(1)}% (target ${100 * TARGETS.oppThreeCards}%)`);
  console.log(`3. opportunity steps with no specific card: ${(100 * m.genericOnly).toFixed(1)}% (target under ${100 * TARGETS.genericOnlyMax}%)`);
  console.log(`4. how-to steps with 2+ cards: ${(100 * m.howtoTwoCards).toFixed(1)}% (target ${100 * TARGETS.howtoTwoCards}%)`);
  console.log(`5. events by area (fall/spring): ${Object.entries(m.events).map(([a, e]) => `${a} ${e.fall}/${e.spring}`).join(", ")}`);
}
