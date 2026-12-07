// Campus expansion (engine 0.4.0, data 2026.11.16-1): Rutgers–Newark, Rutgers–Camden, and Packaging Engineering.
// Run: node --experimental-strip-types --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { availableAt, buildPlan, campusOf, ENGINE_VERSION } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { Plan, PlanInput, ResourceLite } from "../src/engine/types.ts";

const here = dirname(fileURLToPath(import.meta.url));
const data = loadDataset(join(here, "../data"));
const majors = JSON.parse(readFileSync(join(here, "../data/majors.json"), "utf8")).majors as { id: string; offeredAt: Record<string, unknown> }[];
const res = new Map(data.resources.map((r) => [r.id, r as ResourceLite & { campuses?: string[] }]));
const SCHOOL = { nb: "rutgers-nb", newark: "rutgers-newark", camden: "rutgers-camden" } as const;

const base: PlanInput = { status: "college-student", majorId: "computer-science", year: 2, trackId: "software-engineering",
  horizon: "graduation", today: "2026-11-13", weeklyHours: 8, summer: "full", location: "nj" };
const shown = (p: Plan) => p.terms.flatMap((t) => t.items.flatMap((i) => i.resources.map((r) => res.get(r.id)!)));
const usableAt = (r: { scope: string; campuses?: string[] }, campus: string | null) =>
  r.scope !== "rutgers" || (campus !== null && !!r.campuses && (r.campuses.includes("all") || r.campuses.includes(campus)));

test("campusOf maps PlanInput.school, defaulting to New Brunswick as before", () => {
  assert.equal(campusOf(undefined), "nb");
  assert.equal(campusOf("rutgers-nb"), "nb");
  assert.equal(campusOf("rutgers-newark"), "newark");
  assert.equal(campusOf("rutgers-camden"), "camden");
  assert.equal(campusOf("other"), null);
});

test("availableAt: Rutgers resources only at their campuses; NJ and national everywhere", () => {
  const ces = res.get("rutgers-ces")!, nwk = res.get("rutgers-newark-career")!, cam = res.get("rutgers-camden-career")!;
  const anyCampus = res.get("rutgers-study-abroad")!, national = res.get("fafsa")!;
  assert.equal(availableAt(ces, { ...base, school: "rutgers-nb" }), true);
  assert.equal(availableAt(ces, { ...base, school: "rutgers-newark" }), false);
  assert.equal(availableAt(nwk, { ...base, school: "rutgers-newark" }), true);
  assert.equal(availableAt(cam, { ...base, school: "rutgers-newark" }), false);
  assert.equal(availableAt(anyCampus, { ...base, school: "rutgers-camden" }), true);
  assert.equal(availableAt(anyCampus, { ...base, school: "other" }), false);
  assert.equal(availableAt(national, { ...base, school: "other" }), true);
});

test("New Brunswick plans match the stored baseline (re-record with scripts/nb-baseline.ts when planning changes on purpose)", () => {
  const { engineVersion, plans } = JSON.parse(readFileSync(join(here, "fixtures/nb-plans-baseline.json"), "utf8")) as
    { engineVersion: string; plans: { input: PlanInput; terms: { code: string; items: string[] }[]; backlog: string[] }[] };
  assert.equal(engineVersion, ENGINE_VERSION, "the baseline was recorded with an older engine: re-run scripts/nb-baseline.ts and explain the change");
  // Link states change with each nightly link check; the baseline pins them all to checked (see scripts/nb-baseline.ts).
  const pinned = { ...data, resources: data.resources.map((r) => ({ ...r, verification: { ...r.verification, state: "link-checked" } })) };
  for (const b of plans) {
    const p = buildPlan(b.input, pinned);
    const label = `${b.input.trackId} y${b.input.year} ${b.input.citizenship ?? ""} ${(b.input.identity ?? []).join("+")}`;
    // Resource order on a card depends on live link checks (verified links rank higher), so compare which resources
    // a card shows, not their order; placements and hours must match exactly.
    const norm = (s: string) => { const [g, h, part, rs] = s.split("|"); return `${g}|${h}|${part}|${rs.split(",").filter(Boolean).sort().join(",")}`; };
    assert.deepEqual(p.terms.map((t) => ({ code: t.code, items: t.items.map((i) => norm(`${i.goalId}|${i.hours}|${i.partial}|${i.resources.map((r) => r.id).join(",")}`)) })),
      b.terms.map((t) => ({ code: t.code, items: t.items.map(norm) })), `${label}: placements changed`);
    assert.deepEqual(p.backlog.map((x) => x.goalId), b.backlog, `${label}: backlog changed`);
    for (const r of shown(p)) assert.ok(usableAt(r, "nb"), `${label}: shows ${r.id}, which NB students can't use`);
  }
});

test("Newark and Camden students never see another campus's Rutgers offices", () => {
  for (const campus of ["newark", "camden"] as const) {
    for (const m of majors.filter((x) => campus in x.offeredAt)) {
      const track = data.tracks.find((t) => t.suggestedMajors.includes(m.id)) ?? data.tracks.find((t) => t.id === "exploring")!;
      for (const year of [1, 2, 3, 4] as const) {
        const p = buildPlan({ ...base, majorId: m.id, trackId: track.id, year, school: SCHOOL[campus] }, data);
        for (const r of shown(p)) assert.ok(usableAt(r, campus), `${campus} ${m.id} y${year}: shows ${r.id} (${r.campuses?.join(",")})`);
      }
    }
  }
});

test("each campus gets its own career office and Handshake on the same goals", () => {
  const card = (school: PlanInput["school"], goalId: string) => {
    const p = buildPlan({ ...base, year: 1, today: "2026-09-15", school }, data);
    return p.terms.flatMap((t) => t.items).find((i) => i.goalId === goalId)?.resources.map((r) => r.id) ?? [];
  };
  assert.ok(card("rutgers-nb", "f-ces-advisor").includes("rutgers-ces"));
  assert.ok(card("rutgers-newark", "f-ces-advisor").includes("rutgers-newark-career"));
  assert.ok(card("rutgers-camden", "f-ces-advisor").includes("rutgers-camden-career"));
  assert.ok(card("rutgers-camden", "f-handshake-profile").includes("rutgers-camden-handshake"));
  assert.ok(!card("rutgers-camden", "f-ces-advisor").includes("rutgers-ces"));
});

test("students at another school see no Rutgers-only resources", () => {
  const p = buildPlan({ ...base, school: "other" }, data);
  assert.equal(shown(p).filter((r) => r.scope === "rutgers").length, 0);
  assert.ok(shown(p).length > 0, "national and NJ resources still show");
});

test("every campus, offered major, track, and year satisfies the core invariants", () => {
  for (const [campus, school] of Object.entries(SCHOOL)) for (const m of majors.filter((x) => campus in x.offeredAt)) {
    for (const track of data.tracks.filter((t) => t.suggestedMajors.includes(m.id) || t.id === "exploring")) for (const year of [1, 2, 3, 4] as const) {
      const p = buildPlan({ ...base, majorId: m.id, trackId: track.id, year, school }, data);
      for (const t of p.terms) assert.ok(t.usedHours <= t.capacityHours + 1, `${campus} ${m.id} ${track.id} y${year}: over capacity in ${t.code}`);
      const first = new Map<string, number>(), last = new Map<string, number>();
      p.terms.forEach((t, i) => t.items.forEach((it) => { if (!first.has(it.goalId)) first.set(it.goalId, i); last.set(it.goalId, i); }));
      for (const e of p.edges) {
        const g = data.goals.find((x) => x.id === e.from)!;
        assert.ok(last.get(e.from)! < first.get(e.to)! || (last.get(e.from) === first.get(e.to) && g.hours <= 6), `${campus} ${m.id} ${track.id}: ${e.to} before ${e.from}`);
      }
    }
  }
});

test("identity answers still never remove goals for Newark and Camden students", () => {
  for (const school of ["rutgers-newark", "rutgers-camden"] as const) {
    const keys = (p: Plan) => new Set([...p.terms.flatMap((t) => t.items.map((i) => i.goalId)), ...p.backlog.map((b) => b.goalId)]);
    const without = keys(buildPlan({ ...base, school }, data));
    const withId = keys(buildPlan({ ...base, school, identity: ["first-generation", "low-income"] }, data));
    for (const k of without) assert.ok(withId.has(k), `${school}: ${k} disappeared with identity`);
  }
});

test("a packaging engineering student gets packaging goals, the co-op, and packaging resources", () => {
  const p = buildPlan({ ...base, majorId: "packaging-engineering", trackId: "packaging-cpg", school: "rutgers-nb", openToCoop: true }, data);
  const items = p.terms.flatMap((t) => t.items);
  const all = new Set([...items.map((i) => i.goalId), ...p.backlog.map((b) => b.goalId)]);
  assert.ok(all.has("e-pack-competition"), "packaging competition goal considered");
  assert.ok(all.has("e-coop"), "co-op considered");
  assert.ok(items.some((i) => i.resources.some((r) => r.id === "iopp-student-ameristar" || r.id === "rutgers-packaging-coop" || r.id === "iopp")), "packaging resources shown");
  assert.ok(p.warnings.some((w) => w.includes("Packaging co-ops")), "packaging recruiting note");
});

test("the international-student note names the right office for each campus (engine 0.5.0)", () => {
  const note = (school: PlanInput["school"]) => buildPlan({ ...base, school, citizenship: "international" }, data).warnings.find((w) => w.includes("CPT or OPT"))!;
  assert.match(note("rutgers-nb"), /Rutgers Global/);
  assert.match(note("rutgers-newark"), /Rutgers–Newark/);
  assert.doesNotMatch(note("rutgers-newark"), /Rutgers Global/);
  assert.match(note("rutgers-camden"), /Rutgers–Camden/);
  assert.match(note("other"), /international student office/);
});

test("part-time students are told the plan assumes a full-time pace; full-time students are not (engine 0.5.0)", () => {
  const partTime = buildPlan({ ...base, enrollment: "part-time" }, data);
  assert.ok(partTime.warnings.some((w) => /part-time/i.test(w) && /advisor/.test(w)));
  assert.ok(!buildPlan({ ...base, enrollment: "full-time" }, data).warnings.some((w) => /part-time/i.test(w)));
  assert.ok(!buildPlan(base, data).warnings.some((w) => /part-time/i.test(w)), "missing enrollment means full-time, as before");
  // Enrollment only adds a note: the same goals and terms either way.
  const key = (p: Plan) => p.terms.map((t) => t.items.map((i) => i.goalId).join(",")).join("|");
  assert.equal(key(partTime), key(buildPlan(base, data)));
});

test("Neuroscience and Behavior is a Newark-only major with its catalog requirements (data 2026.12.02-1)", () => {
  const m = majors.find((x) => x.id === "neuroscience-behavior");
  assert.ok(m, "the major exists");
  assert.deepEqual(Object.keys(m!.offeredAt), ["newark"]);
  const tracks = JSON.parse(readFileSync(join(here, "../data/tracks.json"), "utf8")).tracks as { id: string; suggestedMajors: string[] }[];
  for (const id of ["research-phd", "medicine", "clinical-mental-health"])
    assert.ok(tracks.find((t) => t.id === id)!.suggestedMajors.includes("neuroscience-behavior"), id);
  const reqs = JSON.parse(readFileSync(join(here, "../data/requirements.json"), "utf8")).requirements as
    { majorId: string; campus: string; credits: { major: string }; items: { options?: { code: string }[] }[] }[];
  const r = reqs.find((x) => x.majorId === "neuroscience-behavior" && x.campus === "newark");
  assert.ok(r, "requirements entry");
  assert.equal(r!.credits.major, "43");
  const codes = r!.items.flatMap((i) => (i.options ?? []).map((o) => o.code));
  for (const c of ["21:120:200", "21:830:210", "21:830:101", "21:830:303"]) assert.ok(codes.includes(c), c);
  // A Newark plan for each suggested path builds and stays on Newark's offices.
  for (const trackId of ["research-phd", "medicine", "clinical-mental-health"]) {
    const p = buildPlan({ ...base, majorId: "neuroscience-behavior" as PlanInput["majorId"], trackId, school: "rutgers-newark" }, data);
    assert.ok(p.terms.some((t) => t.items.length > 0), trackId);
    assert.ok(shown(p).every((x) => usableAt(x, "newark")), trackId);
  }
});

test("Phase 2 majors: 52 new majors on the campuses whose catalogs list them, each with requirements (data 2026.12.02-2)", () => {
  const want: Record<string, string[]> = {
    "aerospace-engineering": ["nb"], "agriculture-food-systems": ["nb"], "animal-science": ["nb"], anthropology: ["nb", "newark"],
    "art-history": ["nb", "newark"], biochemistry: ["nb"], biotechnology: ["nb"], "business-analytics-it": ["nb"],
    "leadership-management": ["nb", "newark", "camden"], "cell-biology-neuroscience": ["nb"], "chemical-engineering": ["nb"],
    chemistry: ["nb", "newark", "camden"], "civil-engineering": ["nb"], "cognitive-science": ["nb"],
    "electrical-computer-engineering": ["nb"], "data-science": ["nb"], english: ["nb", "newark", "camden"],
    "environmental-sciences": ["nb", "newark"], "environmental-studies": ["nb"], filmmaking: ["nb"], art: ["nb", "newark", "camden"],
    "food-science": ["nb"], spanish: ["nb", "newark", "camden"], french: ["nb"], "womens-gender-studies": ["nb", "newark"],
    genetics: ["nb"], "graphic-design": ["nb", "newark", "camden"], "health-administration": ["nb"], history: ["nb", "newark", "camden"],
    "industrial-engineering": ["nb"], "information-systems": ["newark"], journalism: ["nb", "newark"],
    "labor-employment-relations": ["nb"], "marine-sciences": ["nb"], mathematics: ["nb", "newark", "camden"],
    "molecular-biology-biochemistry": ["nb"], "nutritional-sciences": ["nb"], music: ["nb", "newark", "camden"],
    theater: ["nb", "camden"], dance: ["nb"], philosophy: ["nb", "newark", "camden"], physics: ["nb", "newark", "camden"],
    "public-administration": ["newark"], "public-policy": ["nb"], sociology: ["nb", "newark", "camden"],
    "special-education": ["nb"], "sport-management": ["nb"], statistics: ["nb"], religion: ["nb"], "plant-science": ["nb"],
    "urban-planning-design": ["nb"], "digital-studies": ["camden"],
  };
  assert.equal(Object.keys(want).length, 52);
  const reqs = JSON.parse(readFileSync(join(here, "../data/requirements.json"), "utf8")).requirements as { majorId: string; campus: string }[];
  const tracks = JSON.parse(readFileSync(join(here, "../data/tracks.json"), "utf8")).tracks as { suggestedMajors: string[] }[];
  for (const [id, campuses] of Object.entries(want)) {
    const m = majors.find((x) => x.id === id);
    assert.ok(m, id);
    assert.deepEqual(Object.keys(m!.offeredAt).sort(), [...campuses].sort(), id);
    for (const c of campuses) assert.ok(reqs.some((r) => r.majorId === id && r.campus === c), `${id}/${c} requirements`);
    assert.ok(tracks.some((t) => t.suggestedMajors.includes(id)), `${id} has a path`);
  }
  // Social Work gains Newark.
  assert.ok(majors.find((x) => x.id === "social-work")!.offeredAt.newark, "social-work at newark");
  assert.ok(reqs.some((r) => r.majorId === "social-work" && r.campus === "newark"));
});

// Engine 0.20.0 (audit 2026-12-05, HE1): the +3 for a Rutgers resource applies at every campus, as ALGORITHM.md §5 and
// docs/CAMPUS_EXPANSION.md say ("+3 ... now always means your campus"). It was New Brunswick only, so Newark and Camden
// job-search and internship cards dropped the campus Handshake for national sites.
test("Newark and Camden cards rank their own campus's Rutgers resources like New Brunswick's (Handshake on the job search)", () => {
  const handshake = { nb: "rutgers-handshake", newark: "rutgers-newark-handshake", camden: "rutgers-camden-handshake" } as const;
  for (const campus of ["nb", "newark", "camden"] as const) {
    const p = buildPlan({ ...base, year: 4, school: SCHOOL[campus] }, data);
    const job = p.terms.flatMap((t) => t.items).filter((i) => i.goalId.split("@")[0] === "ap-fulltime");
    assert.ok(job.length, `${campus}: the job search is planned`);
    for (const it of job) assert.ok(it.resources.some((r) => r.id === handshake[campus]), `${campus}: ${it.goalId} card lacks ${handshake[campus]}: ${it.resources.map((r) => r.id)}`);
  }
});

// Data 2026.12.05-5 (audit UI3 and its variants): a club whose own summary says which students it is for carries those
// identity tags, so it gets the +2 for those students and the "check eligibility" label for others.
test("clubs for named groups of students carry those identity tags (ColorStack, Girls Who Code, SHPE)", () => {
  const byId = new Map(data.resources.map((r) => [r.id, r]));
  const want: Record<string, string[]> = {
    "colorstack-rutgers-newark": ["black", "latino"],
    "girls-who-code-rutgers-newark": ["women", "nonbinary"],
    "rutgers-she": ["latino"],
  };
  for (const [id, tags] of Object.entries(want)) assert.deepEqual([...byId.get(id)!.identity].sort(), [...tags].sort(), id);
});

// Audit DM2: typicalDeadline is the usual timing. A dated example says which year it was ("Dec. 4 in 2026"), and status
// text (closed, check next year) belongs in statusNote.
test("typical deadlines give the usual timing, not this year's status", () => {
  const bad = data.resources.filter((r) => /^\s*20\d\d|closed;|check in 20\d\d|\(20\d\d [a-z]+: /i.test((r as { typicalDeadline?: string | null }).typicalDeadline ?? "")).map((r) => `${r.id}: ${(r as { typicalDeadline?: string | null }).typicalDeadline}`);
  assert.deepEqual(bad, []);
});

test("a goal lists no resource whose years keep it off every card for that goal (audit HE4)", () => {
  // rankResources keeps a resource only in the years it lists, so one whose years fall outside every year the goal can
  // be planned in is never shown. A lateOk goal can also run past its window to the end of year 4 (city-year shows on
  // e-classroom-experience in year 4 that way). The owner removed spaa-pi-alpha-alpha, rpif and socra-ccrp; a sweep of
  // 133,120 plans across all three campuses had never shown them.
  const yr = (c: string) => (c.startsWith("G") ? 5 : +c[0]);
  const out: string[] = [];
  for (const g of data.goals) {
    const e = yr(g.window.earliest), l = g.lateOk ? 4 : Math.max(e, Math.min(4, yr(g.window.latest)));
    for (const id of g.resources) if (!res.get(id)!.years.map(Number).some((y) => y >= e && y <= l)) out.push(`${g.id}:${id}`);
  }
  assert.deepEqual(out, []);
  for (const id of ["spaa-pi-alpha-alpha", "rpif", "socra-ccrp"]) assert.equal(res.has(id), false, `${id} is removed`);
});

test("advanced-standing-msw points to a national page, not one school's (audit DM5)", () => {
  const r = res.get("advanced-standing-msw")!;
  assert.equal(r.scope, "national");
  assert.doesNotMatch(r.url, /rutgers\.edu/);
  assert.match(r.url, /^https:\/\/www\.cswe\.org\//);
});

test("on \"Join 1–2 organizations\" the campus's club directory leads its ties (audit UI3; engine 0.21.0)", () => {
  // Before 0.21.0 all-major clubs tied with the directory sorted by id, so a Newark Public Administration student's
  // "Go to" line led with ColorStack and the Chorus instead of RaiderLink, the list of every club.
  const DIR = { nb: "rutgers-getinvolved", newark: "rutgers-newark-raiderlink", camden: "rutgers-camden-involvement" } as const;
  let checked = 0;
  for (const campus of ["nb", "newark", "camden"] as const) {
    for (const m of majors.filter((x) => x.offeredAt[campus])) {
      const p = buildPlan({ ...base, majorId: m.id, trackId: "exploring", year: 1, today: "2026-09-15", school: SCHOOL[campus] }, data);
      const it = p.terms.flatMap((t) => t.items).find((i) => i.goalId.split("@")[0] === "e-join-orgs");
      if (!it) continue;
      const ids = it.resources.map((r) => r.id);
      const lead = ids.findIndex((id) => res.get(id)!.type === "directory");
      assert.ok(lead !== -1, `${campus} ${m.id}: a directory is on the card (${ids.join(", ")})`);
      // Only a resource that ranks above a general card for a stronger reason (a path's own, or one for the student's
      // group) may come before it; no identity is given here, so only path resources.
      for (const id of ids.slice(0, lead)) assert.ok(res.get(id)!.paths, `${campus} ${m.id}: ${id} comes before the directory`);
      if (campus === "newark" && m.id === "public-administration") assert.equal(ids[0], DIR.newark);
      checked++;
    }
  }
  assert.ok(checked > 50, `checked ${checked} plans`);
  assert.ok(ENGINE_VERSION.split(".").map(Number).reduce((a, n) => a * 1000 + n, 0) >= 21000); // 0.21.0, compared as numbers
});
