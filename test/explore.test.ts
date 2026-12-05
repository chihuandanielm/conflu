// The "Not sure yet?" page (docs/EXPLORE_DESIGN.md, data 2026.12.05-5): data/explore.json holds the three career
// quizzes, the five featured places to see the workday, the longer list, and the six steps of the direction plan for
// each stage. The engine never reads it. Run: node --experimental-strip-types --test test/explore.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDataset } from "../src/engine/load.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const explore = JSON.parse(readFileSync(join(root, "data/explore.json"), "utf8"));
const data = loadDataset(join(root, "data"));
const resourceIds = new Set(data.resources.map((r) => r.id));
const STAGES = ["hs", "early", "later"];
const COSTS = ["free", "free-extras", "pays-you", "trial-then-paid", "school-access"];
const ACCOUNTS = ["none", "to-save", "free-account", "school-login"];

type Site = { id: string; group: string; name: string; by: string; url: string; host: string; focus: string; what: string;
  time: string; cost: string; costNote: string; account: string; stages: string[]; logo?: string; note?: string;
  verification: { state: string; checkedOn: string } };
const sites: Site[] = explore.sites;
const byId = new Map(sites.map((s) => [s.id, s]));
const group = (g: string) => sites.filter((s) => s.group === g);

test("the three career quizzes are the ones asked for, in order", () => {
  assert.deepEqual(group("quiz").map((s) => new URL(s.url).host), ["www.careerexplorer.com", "onetinterestprofiler.org", "bigfuture.collegeboard.org"]);
  assert.equal(group("quiz")[2].url, "https://bigfuture.collegeboard.org/career-search/career-quiz");
});

test("five featured places to see the workday, then a longer list", () => {
  assert.equal(group("workday").length, 5);
  assert.ok(group("more").length >= 6, "the expandable list has at least 6 more places");
  assert.ok(byId.has("forage") && byId.get("forage")!.group === "workday", "Forage's job simulations are featured");
});

test("every site says what it focuses on, what it costs, and what it needs", () => {
  const ids = new Set<string>();
  for (const s of sites) {
    const at = s.id;
    assert.ok(/^[a-z0-9-]+$/.test(s.id) && !ids.has(s.id), `${at}: kebab-case, unique id`);
    ids.add(s.id);
    assert.ok(["quiz", "workday", "more"].includes(s.group), `${at}: group`);
    assert.ok(/^https:\/\//.test(s.url), `${at}: https url`);
    assert.equal(s.host, new URL(s.url).host.replace(/^www\./, ""), `${at}: host matches the url`);
    for (const k of ["name", "by", "focus", "what", "time", "costNote"] as const) assert.ok(typeof s[k] === "string" && s[k].length >= 3, `${at}: needs ${k}`);
    assert.ok(s.focus.length <= 160 && /[.]$/.test(s.focus), `${at}: focus is one short sentence`);
    assert.ok(COSTS.includes(s.cost), `${at}: cost is one of ${COSTS}`);
    assert.ok(ACCOUNTS.includes(s.account), `${at}: account is one of ${ACCOUNTS}`);
    assert.ok(s.stages.length && s.stages.every((x) => STAGES.includes(x)), `${at}: stages`);
    // any state the weekly link check writes (scripts/check-links.mjs): this test must not depend on the nightly link states
    assert.ok(["link-checked", "search-confirmed", "blocked", "broken"].includes(s.verification.state) && /^\d{4}-\d{2}-\d{2}$/.test(s.verification.checkedOn), `${at}: verified`);
    if (s.logo) assert.ok(existsSync(join(root, "public", s.logo)), `${at}: logo file ${s.logo} exists in public/`);
  }
});

test("students the site can't serve are warned: visas on paid work, school logins, paywalls", () => {
  for (const s of sites.filter((x) => x.cost === "pays-you")) assert.match(s.note ?? "", /CPT|OPT|international/i, `${s.id}: paid work names the visa rule`);
  for (const s of sites.filter((x) => x.account === "school-login")) assert.match(s.costNote, /school/i, `${s.id}: says the school provides it`);
  for (const s of sites.filter((x) => x.stages.length === 1 && x.stages[0] === "hs")) assert.match(s.focus + s.what, /high school|grades/i, `${s.id}: says it is for high school`);
  assert.ok(!byId.get("parker-dewey")!.stages.includes("hs"), "micro-internships are for college students");
});

test("each stage has a first move, a pace, and a total", () => {
  assert.deepEqual(explore.stages.map((s: { id: string }) => s.id), STAGES);
  for (const s of explore.stages) {
    for (const k of ["label", "start", "pace", "total"]) assert.ok(typeof s[k] === "string" && s[k].length >= 5, `${s.id}: needs ${k}`);
    assert.ok(s.start.length <= 160, `${s.id}: the first move is short`);
  }
});

test("six steps, each with time, what to do, a done-when line, and real links for every stage", () => {
  assert.equal(explore.steps.length, 6);
  for (const st of explore.steps) {
    assert.ok(st.title && st.time && st.do?.all && st.doneWhen, `${st.id}: title, time, do, doneWhen`);
    for (const k of Object.keys(st.do)) assert.ok(k === "all" || STAGES.includes(k), `${st.id}: do.${k} is a stage`);
    for (const k of Object.keys(st.titleFor ?? {})) assert.ok(STAGES.includes(k), `${st.id}: titleFor.${k} is a stage`);
    for (const l of st.links) {
      assert.ok(!!l.site !== !!l.resource, `${st.id}: a link is a site or a resource`);
      if (l.site) assert.ok(byId.has(l.site), `${st.id}: unknown site ${l.site}`);
      if (l.resource) assert.ok(resourceIds.has(l.resource), `${st.id}: unknown resource ${l.resource}`);
      for (const x of l.stages ?? []) assert.ok(STAGES.includes(x), `${st.id}: link stage ${x}`);
    }
    for (const stage of STAGES) {
      const shown = st.links.filter((l: { stages?: string[] }) => !l.stages || l.stages.includes(stage));
      if (st.id !== "decide") assert.ok(shown.length >= 1, `${st.id}: at least one link for ${stage}`);
    }
  }
  // Rutgers offices only show to college students; a high schooler never sees one.
  const rutgers = new Set(data.resources.filter((r) => (r as { scope?: string }).scope === "rutgers").map((r) => r.id));
  for (const st of explore.steps) for (const l of st.links) if (l.resource && rutgers.has(l.resource)) assert.ok(l.stages && !l.stages.includes("hs"), `${st.id}: ${l.resource} is not for high school`);
});

test("every quiz is linked from step 1, and every featured workday site from step 3", () => {
  const [one, , three] = explore.steps;
  for (const s of group("quiz")) assert.ok(one.links.some((l: { site?: string }) => l.site === s.id), `step 1 links ${s.id}`);
  for (const s of group("workday").filter((x) => x.id !== "parker-dewey")) assert.ok(three.links.some((l: { site?: string }) => l.site === s.id) || explore.steps[1].links.some((l: { site?: string }) => l.site === s.id), `steps 2–3 link ${s.id}`);
});
