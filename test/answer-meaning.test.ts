// What a student's answers mean (.claude/skills/conflu-audit/references/expectations.md, engine 0.23.0). Each test is
// a row of the answer-meaning catalog: given what the student told us, nothing here may show anywhere on their plan.
// Written from the 2026-12-09 expectation audit, where a student who answered "Man" was shown the Association for
// Women in Science, and 21 more findings were confirmed by a second agent. Every check runs on the real data and
// asserts it ran on something.
// Run: node --experimental-strip-types --test test/answer-meaning.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan, eligibleFor, identitySet } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { Plan, PlanInput } from "../src/engine/types.ts";

const d = loadDataset(join(dirname(fileURLToPath(import.meta.url)), "..", "data"));
const res = new Map(d.resources.map((r) => [r.id, r]));
const goal = new Map(d.goals.map((g) => [g.id, g]));
const base = (o: Partial<PlanInput>): PlanInput => ({ status: "college-student", majorId: "psychology", year: 2, trackId: "human-resources",
  horizon: "graduation", today: "2026-09-10", weeklyHours: 10, school: "rutgers-nb", identity: [], experience: [], ...o } as PlanInput);
/** Every goal the student is shown: planned, draft options, ongoing, and "when you have more time". */
const shown = (p: Plan) => new Set([...p.terms.flatMap((t) => t.items.map((i) => i.goalId)), ...p.ongoing.map((o) => o.goalId),
  ...p.backlog.filter((b) => b.kind === "next" || b.kind === "optional").map((b) => b.goalId)].map((g) => g.split("@")[0]));
const cards = (p: Plan) => p.terms.flatMap((t) => t.items.flatMap((i) => i.resources.map((r) => r.id)));
const can = (id: string, i: PlanInput) => eligibleFor(res.get(id)!, identitySet(i), i);

test("living outside New Jersey rules out NJ-resident aid (audit H1-01, H2-01)", () => {
  const away = base({ location: "us-other" }), abroad = base({ location: "outside-us" }), home = base({ location: "nj" }), unsaid = base({ location: "skip" });
  const nj = d.resources.filter((r) => r.identity.includes("nj-resident"));
  assert.ok(nj.length >= 9);
  for (const r of nj) {
    assert.equal(can(r.id, away), false, `${r.id} for a student living in another state`);
    assert.equal(can(r.id, abroad), false, `${r.id} for a student living outside the US`);
    assert.equal(can(r.id, home), true, `${r.id} for an NJ student`);
    assert.equal(can(r.id, unsaid), true, `${r.id} hidden from a student who didn't say`);
  }
  // Resources whose own text says "for New Jersey residents" carry the tag.
  assert.ok(res.get("nj-film-commission-internship")!.identity.includes("nj-resident"));
});

test("a stated citizenship rules out programs only for another status (audit H1-02, H1-04)", () => {
  const citizen = base({ citizenship: "us-citizen" }), intl = base({ citizenship: "international" }), undoc = base({ citizenship: "undocumented" }), unsaid = base({ citizenship: "skip" });
  assert.equal(can("thedream-us", citizen), false, "TheDream.US (undocumented and DACA students) for a U.S. citizen");
  assert.equal(can("thedream-us", intl), false);
  assert.equal(can("thedream-us", undoc), true);
  assert.equal(can("thedream-us", unsaid), true);
  assert.equal(can("rutgers-global-isss", citizen), false, "the international students' office for a U.S. citizen");
  assert.equal(can("rutgers-global-isss", intl), true);
  // "U.S. citizens or permanent residents" in its own text.
  assert.equal(can("njpf-internship", intl), false, "NJPF internship for an international student");
  assert.equal(can("njpf-internship", base({ citizenship: "us-pr" })), true);
});

test("an international student is never sent to federal internships (audit H3-06)", () => {
  // 10 of the step's 12 resources are citizen-only, and its first step says to search Pathways roles.
  for (const trackId of ["government-policy", "federal-law-enforcement", "law-school"]) for (const year of [1, 2, 3] as const) {
    const p = buildPlan(base({ trackId, majorId: "political-science", year, citizenship: "international", draft: true }), d);
    assert.ok(!shown(p).has("ap-federal"), `${trackId} year ${year}`);
  }
  assert.ok(shown(buildPlan(base({ trackId: "federal-law-enforcement", majorId: "criminal-justice", year: 2, citizenship: "us-citizen", draft: true }), d)).has("ap-federal"));
});

// One profession's steps, attached by major, reached every path a major could take (audit H3-04, H3-05): the CPA plan
// for an accounting major training to teach, actuarial exams for a journalist, vet hours for a future doctor.
const PROFESSION: Record<string, [string, string]> = { // goal -> a major it lists and a path it must not reach
  "a-cpa-plan": ["accounting", "k12-teaching"], "a-soa-p": ["economics", "news-journalism"], "a-soa-fm": ["finance", "translation-interpreting"],
  "a-vee": ["economics", "law-school"], "e-vet-hours": ["biological-sciences", "medicine"], "e-pa-patient-care": ["psychology", "human-resources"],
  "e-clinical-hours": ["psychology", "human-resources"], "e-shadowing": ["psychology", "human-resources"], "c-emt": ["biological-sciences", "research-phd"],
  "c-rbt": ["psychology", "market-social-research"], "c-aphr": ["psychology", "clinical-mental-health"], "e-gc-experience": ["biological-sciences", "medicine"],
  "e-classroom-experience": ["english", "publishing-editing"], "a-teacher-prep-apply": ["english", "publishing-editing"],
};
test("a profession's own steps reach only the paths into that profession (audit H3-04, H3-05)", () => {
  let checked = 0;
  for (const [g, [majorId, trackId]] of Object.entries(PROFESSION)) {
    const ms = goal.get(g)!.majors ?? [];
    assert.ok(ms.includes(majorId as never) || ms.includes("all" as never), `${g} lists ${majorId}`);
    for (const year of [1, 2, 3] as const) for (const draft of [false, true]) {
      checked++;
      assert.ok(!shown(buildPlan(base({ majorId, trackId, year, draft, weeklyHours: 15 }), d)).has(g), `${g} on ${majorId} → ${trackId}, year ${year}${draft ? " draft" : ""}`);
    }
  }
  assert.ok(checked > 50);
});

// Admissions and test-prep resources for one profession, attached by major (audit H3-01, H3-02).
const PROFESSION_RES: Record<string, string[]> = { // resource -> paths it must not reach
  "aamc-msar": ["clinical-mental-health", "registered-dietitian", "veterinary-medicine"], "aamc-premed": ["research-phd", "veterinary-medicine"],
  "aba-required-disclosures": ["clinical-mental-health", "social-work-practice"], "lawhub": ["research-phd", "medicine"],
  "rutgers-shp-pa": ["registered-dietitian", "veterinary-medicine", "clinical-mental-health"], "rutgers-ba-ms-pa": ["veterinary-medicine", "registered-dietitian"],
  // Fix check, 2026-12-09: the same class on other apply steps.
  "ada-dat": ["allied-health", "medicine"], "adea-aadsas": ["allied-health", "medicine"],
  "rutgers-pre-law": ["allied-health", "clinical-mental-health"], "ala-accredited-programs": ["clinical-mental-health", "allied-health"],
};
test("admissions resources for one profession show only on its path (audit H3-01, H3-02)", () => {
  let plans = 0;
  for (const [rid, paths] of Object.entries(PROFESSION_RES)) for (const trackId of paths) {
    const t = d.tracks.find((x) => x.id === trackId)!;
    for (const majorId of [...t.suggestedMajors.slice(0, 3), ...res.get(rid)!.majors.slice(0, 2)]) for (const year of [2, 3, 4] as const) {
      plans++;
      const p = buildPlan(base({ majorId, trackId, year, gradApps: "this-cycle", draft: true }), d);
      assert.ok(!cards(p).includes(rid), `${rid} on ${majorId} → ${trackId}, year ${year}`);
    }
  }
  assert.ok(plans > 50);
  // And they still show where they belong.
  assert.ok(cards(buildPlan(base({ majorId: "biological-sciences", trackId: "medicine", year: 3, gradApps: "this-cycle", draft: true }), d)).includes("aamc-msar"));
});

test("a resource whose own text names its audience carries the tag (audit variants, 2026-12-09)", () => {
  // "the sports business network for women"
  assert.deepEqual(res.get("wise-student-membership")!.identity, ["women"]);
  // "open to all engineering students": no tag, so a man in engineering sees the Rutgers SWE section.
  assert.deepEqual(res.get("rutgers-swe")!.identity, []);
});

test("a program whose application closed before the student's year isn't offered in it (audit H2-02)", () => {
  // "apply by August 1 before senior year"
  assert.ok(!res.get("rutgers-economics-honors-research")!.years.includes(4));
});

test("a New Jersey employer card doesn't tell a student at another school it recruits Rutgers students (fix check H2-07)", () => {
  // scope new_jersey reaches every school; "recruits Rutgers students" is a claim about one.
  const bad = d.resources.filter((r) => r.scope !== "rutgers" && /recruits Rutgers students/.test(r.summary)).map((r) => r.id);
  assert.deepEqual(bad, []);
});

test("federal and citizens-only programs carry their citizenship rule, with its source (audit 2026-12-09 AE01-AE04)", () => {
  // Each rule was read on the program's official site (verification.eligibility.source). Until then an international
  // student was offered NSF REUs in Start here and an undocumented student the Rutgers–Newark McNair program.
  const citizenOrPr = ["nsf-reu", "dimacs-reu", "nih-sip", "doe-suli", "nsf-grfp", "rutgers-newark-mcnair", "goldwater", "udall"];
  const citizenOnly = ["noaa-hollings", "truman", "boren", "fulbright", "wrp", "cdc-phap", "rangel-sep", "loc-junior-fellows", "nj-space-grant", "marshall"];
  const citizen = base({ citizenship: "us-citizen" }), pr = base({ citizenship: "us-pr" }), unsaid = base({ citizenship: "skip" });
  const intl = base({ citizenship: "international" }), undoc = base({ citizenship: "undocumented" });
  for (const id of [...citizenOrPr, ...citizenOnly]) {
    const r = res.get(id)!;
    assert.ok(r, id);
    assert.equal(can(id, citizen), true, `${id} for a U.S. citizen`);
    assert.equal(can(id, unsaid), true, `${id} hidden from a student who didn't say`);
    assert.equal(can(id, intl), false, `${id} for an international student`);
    assert.equal(can(id, undoc), false, `${id} for an undocumented student`);
    assert.equal(can(id, pr), citizenOrPr.includes(id), `${id} for a permanent resident`);
    const src = (r.verification as { eligibility?: { source?: string; checkedOn?: string } }).eligibility;
    assert.match(src?.source ?? "", /^https:\/\//, `${id} cites the page its rule comes from`);
    assert.match(src?.checkedOn ?? "", /^\d{4}-\d{2}-\d{2}$/, `${id} says when the rule was read`);
  }
});

test("the Marshall Scholarship is offered on both national-fellowship steps (owner check, 2026-12-10)", () => {
  // Open only to U.S. citizens (dual citizens included), so the citizenship test above covers who sees it.
  for (const id of ["a-fellowship-advising", "a-fellowship-apps"]) assert.ok(goal.get(id)!.resources.includes("marshall"), id);
  assert.deepEqual(res.get("marshall")!.years, [4, "alumni"]);
});

test("Road to Wall Street is for first-years only: they apply to join as sophomores (owner check, 2026-12-10)", () => {
  const r = res.get("rbs-road-to-wall-street")!;
  assert.deepEqual(r.years, [1]);
  const src = (r.verification as { eligibility?: { source?: string; checkedOn?: string } }).eligibility;
  assert.match(src?.source ?? "", /^https:\/\/[a-z.]*business\.rutgers\.edu\//);
});

test("the FAFSA card says eligible noncitizens can file too, with its source (audit AE12, checked by the owner)", () => {
  const r = res.get("fafsa")!;
  assert.match(r.summary, /eligible noncitizens/i);
  assert.match(r.summary, /refugees/);
  assert.match((r.verification as { eligibility?: { source?: string } }).eligibility?.source ?? "", /^https:\/\/studentaid\.gov\//);
});

test("the aid check names TAG, which undocumented New Jersey students reach through the state's own form (audit AE06)", () => {
  // TAG's only other step is the FAFSA, which an undocumented student can't file; the aid check is their way to it.
  assert.ok(goal.get("f-aid-check")!.resources.includes("nj-tag"));
  const undoc = base({ citizenship: "undocumented", location: "nj", school: "rutgers-newark", year: 2, today: "2026-09-10" });
  assert.equal(can("nj-tag", undoc), true);
  // The step is planned, so the Resources tab lists TAG under it ("Helps with"). Which four cards the step itself
  // shows first is ranked by score, not the goal's order: that rule is an owner decision (audit DGI-02).
  const p = buildPlan(undoc, d);
  assert.ok(p.terms.flatMap((t) => t.items).some((i) => i.goalId.startsWith("f-aid-check")), "the aid check is planned");
  assert.ok(!shown(p).has("f-fafsa"), "and the FAFSA, TAG's other step, is not");
});

test("a step's wording fits every student it's planned for (audit DGI-11, DGI-09)", () => {
  // The exam step read "(MCAT, LSAT, GRE, PCAT)" to a pre-med and a pre-law student alike.
  assert.doesNotMatch(goal.get("a-test-prep")!.title, /MCAT|LSAT|GRE|PCAT/);
  // The FAFSA is planned every year; its first step had told a third-year to create the account they already have.
  assert.doesNotMatch(goal.get("f-fafsa")!.steps![0], /^Create your StudentAid\.gov account/);
  assert.match(goal.get("f-fafsa")!.steps![0], /log in/i);
});
