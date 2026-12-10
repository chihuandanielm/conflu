// M04: data/skill-relevance.json, which orders the intake's skills step by end goal and major. Every path and major is
// covered, every skill it names is an intake option, every ranking carries its O*NET evidence, and every path with
// occupations cites O*NET (and BLS, or says why not). Method: docs/research/skills-by-path.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (f: string) => JSON.parse(readFileSync(join(root, "data", f), "utf8"));
const rel = read("skill-relevance.json");
const options: string[] = read("intake.json").skills.map((s: { id: string }) => s.id);
const tracks: string[] = read("tracks.json").tracks.map((t: { id: string }) => t.id);
const vocab = read("vocab.json");

test("every path and every major has an entry", () => {
  assert.deepEqual(Object.keys(rel.paths).sort(), [...tracks].sort());
  assert.deepEqual(Object.keys(rel.majors).sort(), read("majors.json").majors.map((m: { id: string }) => m.id).sort());
  assert.deepEqual(Object.keys(rel.measures).sort(), [...options].sort());
});

test("paths: first and more name intake skills once, each with its O*NET evidence and citations", () => {
  for (const [id, p] of Object.entries(rel.paths) as [string, any][]) {
    const named = [...p.first, ...p.more];
    assert.equal(new Set(named).size, named.length, `${id}: a skill listed twice`);
    for (const s of named) {
      assert.ok(options.includes(s), `${id}: unknown skill ${s}`);
      assert.ok(p.evidence[s]?.occupations?.length, `${id}: ${s} has no evidence`);
      for (const c of p.evidence[s].occupations) assert.ok(p.occupations.some((o: { code: string }) => o.code === c), `${id}: ${s} cites ${c}, not one of the path's occupations`);
    }
    if (!p.occupations.length) { assert.ok(p.note, `${id}: no occupations and no note`); continue; }
    for (const o of p.occupations) {
      assert.match(o.code, /^\d\d-\d{4}\.\d\d$/);
      assert.equal(o.source, `https://www.onetonline.org/link/summary/${o.code}`);
    }
    assert.ok(p.verification.onet?.checkedOn, `${id}: no O*NET verification`);
    if (p.verification.bls) {
      assert.match(p.verification.bls.source, /^https:\/\/www\.bls\.gov\/ooh\//);
      assert.ok(vocab.verificationStates.includes(p.verification.bls.state));
      assert.equal(p.verification.bls.via, "search limited to bls.gov");
      assert.ok(p.verification.bls.qualities.length);
    } else assert.ok(p.note, `${id}: no BLS citation and no note saying why`);
    // The rule: rated skills at Important (3.0) or above and In Demand software show first; listed software leads "more".
    for (const s of p.first) {
      const e = p.evidence[s];
      if (rel.measures[s].kind === "rated") assert.ok(e.importance >= rel.rule.important, `${id}: ${s}`);
      else assert.equal(e.inDemand, true, `${id}: ${s} shown first without In Demand`);
    }
    for (const s of p.more) assert.equal(p.evidence[s].inDemand, false, `${id}: ${s}`);
  }
});

test("majors: first names intake skills that meet the rule in at least half the major's occupations (a stand-in: or in its main occupation)", () => {
  for (const [id, m] of Object.entries(rel.majors) as [string, any][]) {
    assert.ok(m.verification.onet.source.startsWith("https://www.onetcenter.org/crosswalks/"), id);
    assert.ok(m.rankedOn.length, `${id}: no rated occupation from the crosswalk`);
    for (const c of m.rankedOn) assert.ok(m.occupations.includes(c), `${id}: ${c} not in its crosswalk list`);
    for (const s of m.first) {
      assert.ok(options.includes(s), `${id}: ${s}`);
      assert.equal(m.evidence[s].of, m.rankedOn.length);
      assert.ok(m.evidence[s].meets * 2 >= m.evidence[s].of || m.evidence[s].main, `${id}: ${s}`);
      if (m.evidence[s].main) assert.ok(["modeling", "dsa", "lab"].includes(s), `${id}: only a stand-in comes from the main occupation`);
    }
  }
});

test("what the research found: nursing is not shown code, data analytics is, writing leads where O*NET rates it", () => {
  const first = (p: string) => rel.paths[p].first as string[];
  for (const s of ["python", "sql", "viz"]) assert.ok(!first("nursing-clinical").includes(s), s);
  for (const s of ["python", "sql", "viz", "r"]) assert.ok(first("data-analytics").includes(s), s);
  for (const p of ["nursing-clinical", "law-school", "pr-media", "publishing-editing", "news-journalism", "content-technical-writing", "clinical-mental-health"])
    assert.ok(first(p).includes("writing"), p);
  assert.ok(first("translation-interpreting").includes("language"));
  assert.ok(first("software-engineering").includes("dsa"));
  assert.ok(first("mechanical-design").includes("cad"));
  assert.ok(first("marketing-brand").includes("digital-mktg"));
  for (const s of ["python", "sql", "viz"]) assert.ok(!rel.majors.nursing.first.includes(s), s);
});

test("stand-in skills: 3.5 or more, Financial modeling only on business and finance paths, algorithms practice only on coding paths", () => {
  const areaOf = new Map(read("tracks.json").tracks.map((t: { id: string; area?: string }) => [t.id, t.area]));
  const coding = ["software-engineering", "data-analytics", "ai-ml-engineering", "game-interactive-media"];
  for (const [id, p] of Object.entries(rel.paths) as [string, any][]) {
    for (const s of ["modeling", "dsa", "lab"]) if (p.first.includes(s)) assert.ok(p.evidence[s].importance >= 3.5, `${id}: ${s} at ${p.evidence[s].importance}`);
    if (p.first.includes("modeling")) assert.equal(areaOf.get(id), "business-finance", `${id}: Financial modeling`);
    if (p.first.includes("dsa")) assert.ok(coding.includes(id), `${id}: algorithms practice`);
  }
  for (const p of ["medicine", "human-resources", "nonprofit-public-management", "data-analytics"]) assert.ok(!rel.paths[p].first.includes("modeling"), p);
  for (const p of ["ux-design", "medical-devices-biotech", "it-infrastructure-cloud"]) assert.ok(!rel.paths[p].first.includes("dsa"), p);
  assert.ok(!rel.paths["ai-ml-engineering"].first.includes("lab"));
  assert.ok(rel.paths["investment-banking"].first.includes("modeling"));
  assert.ok(rel.paths["software-engineering"].first.includes("dsa"));
  assert.ok(rel.paths["clinical-lab-science"].first.includes("lab"));
});

test("majors: a stand-in needs 3.5 in half the major's occupations; modeling only from business majors, algorithms practice only from software and data majors", () => {
  const clusterOf = new Map(read("majors.json").majors.map((m: { id: string; cluster: string }) => [m.id, m.cluster]));
  for (const [id, m] of Object.entries(rel.majors) as [string, any][]) {
    for (const s of ["modeling", "dsa", "lab"]) if (m.first.includes(s)) {
      assert.equal(m.evidence[s].minImportance, 3.5, `${id}: ${s}`);
      const e = m.evidence[s];
      assert.ok(e.meets * 2 >= e.of || (e.main && e.main.code === m.mainOccupation?.code && e.main.importance >= 3.5), `${id}: ${s}`);
    }
    if (m.first.includes("modeling")) assert.equal(clusterOf.get(id), "business", `${id}: Financial modeling`);
    if (m.first.includes("dsa")) {
      assert.equal(clusterOf.get(id), "tech-engineering", `${id}: algorithms practice`);
      assert.ok(m.rankedOn.filter((c: string) => c.startsWith("15-")).length * 2 >= m.rankedOn.length, `${id}: software or data roles`);
    }
  }
  assert.ok(!rel.majors["nursing"].first.includes("lab"));
  assert.ok(rel.majors["biochemistry"].first.includes("lab"));
  assert.ok(rel.majors["chemistry"].first.includes("lab"));
  assert.ok(rel.majors["biological-sciences"].first.includes("lab"));
  assert.ok(rel.majors["computer-science"].first.includes("dsa"));
  assert.ok(rel.majors["data-science"].first.includes("dsa"));
  assert.ok(rel.majors["finance"].first.includes("modeling"));
});

test("majors: a recorded main occupation is one of the major's occupations, cited on O*NET OnLine", () => {
  const owner = { "chemistry": "19-2031.00", "biological-sciences": "19-1029.04", "computer-science": "15-1252.00", "data-science": "15-2051.00" };
  for (const [id, code] of Object.entries(owner)) assert.equal(rel.majors[id].mainOccupation?.code, code, id);
  for (const [id, m] of Object.entries(rel.majors) as [string, any][]) {
    if (!m.mainOccupation) continue;
    assert.ok(m.rankedOn.includes(m.mainOccupation.code), `${id}: main occupation is ranked`);
    assert.equal(m.mainOccupation.source, `https://www.onetonline.org/link/summary/${m.mainOccupation.code}`, id);
    assert.ok(m.mainOccupation.title, id);
  }
});
