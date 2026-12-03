// Phase 3 of docs/EXPANSION_PLAN.md: the approved career paths (docs/CAREER_PATHS_RESEARCH.md), grouped by area.
// Run: node --experimental-strip-types --test test/paths.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPlan } from "../src/engine/engine.ts";
import { loadDataset } from "../src/engine/load.ts";
import type { PlanInput } from "../src/engine/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f: string) => JSON.parse(readFileSync(join(root, f), "utf8"));
type T = { id: string; name: string; area?: string; suggestedMajors: string[]; recruitingNote: string | null; boosts: Record<string, number>; gates: string[] };
const tracks = read("data/tracks.json").tracks as T[];
const byId = new Map(tracks.map((t) => [t.id, t]));
const goals = new Map((read("data/goals.json").goals as { id: string; majors: string[] | null }[]).map((g) => [g.id, g]));
const resources = readdirSync(join(root, "data/resources")).flatMap((f) => read(`data/resources/${f}`).resources as { id: string; name: string; summary: string }[]);

const AREAS = ["tech-data", "engineering", "health-care", "science-environment", "business-finance", "law-government", "education", "arts-media"];
const NEW = [
  "ai-ml-engineering", "it-infrastructure-cloud", "game-interactive-media",
  "electrical-hardware-semiconductors", "civil-infrastructure-engineering", "chemical-process-engineering", "aerospace-defense-engineering",
  "physician-assistant", "dentistry", "veterinary-medicine", "registered-dietitian", "genetic-counseling", "clinical-lab-science", "healthcare-administration",
  "clinical-research", "food-science-industry", "environmental-consulting", "conservation-natural-resources", "agriculture-agribusiness",
  "actuarial", "commercial-banking-credit", "market-social-research", "sales-business-development", "sports-business",
  "urban-planning", "nonprofit-public-management", "corrections-probation",
  "k12-teaching", "libraries-archives-museums",
  "graphic-brand-design", "animation-illustration", "film-tv-production", "performing-arts", "publishing-editing", "content-technical-writing",
  "translation-interpreting", "news-journalism",
];
const NEW_GOALS = [
  "p-game-jam", "e-hardware-project",
  "e-pa-patient-care", "a-caspa", "a-dat", "e-vet-hours", "a-vmcas", "a-dietetics-apps", "a-mls-program", "c-ascp-mls", "e-gc-experience", "a-gc-apps", "n-ache",
  "c-gis", "c-food-safety", "e-food-product-competition", "c-hazwoper", "e-field-season", "e-farm-experience", "a-soa-p", "a-soa-fm", "a-vee", "e-sales-competition", "e-sports-event-staff",
  "e-planning-internship", "s-grant-writing", "e-corrections-field", "a-praxis-subject", "a-teacher-prep-apply", "e-classroom-experience", "a-mlis-apps", "e-archives-experience",
  "p-design-portfolio", "p-demo-reel", "a-auditions", "e-film-set", "e-newsroom-internship", "c-medical-interpreter",
];

test("64 paths plus 'still exploring', every path in one of 8 areas (data 2026.12.02-3)", () => {
  assert.equal(NEW.length, 37);
  assert.equal(tracks.length, 65);
  for (const id of NEW) assert.ok(byId.has(id), id);
  assert.ok(!byId.has("insurance-risk"), "insurance is folded into actuarial and corporate finance");
  for (const t of tracks.filter((x) => x.id !== "exploring")) assert.ok(AREAS.includes(t.area!), `${t.id}: area ${t.area}`);
  for (const a of AREAS) assert.ok(tracks.filter((t) => t.area === a).length >= 2, `${a} has at least 2 paths`);
});

test("the new paths' own steps exist", () => {
  for (const id of NEW_GOALS) assert.ok(goals.has(id), id);
  const boosted = new Set(tracks.flatMap((t) => [...Object.keys(t.boosts), ...t.gates]));
  for (const id of NEW_GOALS) assert.ok(boosted.has(id), `${id} is used by a path`);
});

test("each new major's own path is listed for it, and the phase 2 stand-ins are gone", () => {
  const main: Record<string, string> = {
    "aerospace-engineering": "aerospace-defense-engineering", "agriculture-food-systems": "agriculture-agribusiness", "plant-science": "agriculture-agribusiness",
    "animal-science": "veterinary-medicine", "art-history": "libraries-archives-museums", "chemical-engineering": "chemical-process-engineering",
    "civil-engineering": "civil-infrastructure-engineering", "electrical-computer-engineering": "electrical-hardware-semiconductors",
    "environmental-sciences": "environmental-consulting", "environmental-studies": "environmental-consulting", "marine-sciences": "conservation-natural-resources",
    filmmaking: "film-tv-production", art: "animation-illustration", "graphic-design": "graphic-brand-design", "food-science": "food-science-industry",
    "health-administration": "healthcare-administration", mathematics: "actuarial", statistics: "actuarial", "nutritional-sciences": "registered-dietitian",
    music: "performing-arts", theater: "performing-arts", dance: "performing-arts", "public-administration": "nonprofit-public-management",
    "special-education": "k12-teaching", "sport-management": "sports-business", "urban-planning-design": "urban-planning",
    "digital-studies": "game-interactive-media", journalism: "news-journalism", english: "publishing-editing", spanish: "translation-interpreting",
    french: "translation-interpreting", genetics: "genetic-counseling", sociology: "market-social-research", anthropology: "market-social-research",
  };
  for (const [m, t] of Object.entries(main)) assert.ok(byId.get(t)!.suggestedMajors.includes(m), `${t} lists ${m}`);
  for (const m of ["music", "theater", "dance"]) assert.ok(!byId.get("pr-media")!.suggestedMajors.includes(m), `pr-media drops ${m}`);
  assert.ok(!byId.get("social-work-practice")!.suggestedMajors.includes("special-education"));
  assert.ok(!byId.get("marketing-brand")!.suggestedMajors.includes("art"));
});

test("changes to existing paths (CAREER_PATHS_RESEARCH.md)", () => {
  const has = (t: string, ms: string[]) => { for (const m of ms) assert.ok(byId.get(t)!.suggestedMajors.includes(m), `${t} lists ${m}`); };
  assert.equal(byId.get("allied-health")!.name, "Physical therapy, occupational therapy, and athletic training");
  has("supply-chain-ops", ["industrial-engineering", "business-analytics-it", "information-systems"]);
  has("data-analytics", ["statistics", "data-science", "mathematics", "business-analytics-it", "information-systems", "cognitive-science", "sociology", "anthropology"]);
  has("research-phd", ["physics", "chemistry", "mathematics", "cognitive-science", "chemical-engineering", "biochemistry", "molecular-biology-biochemistry", "cell-biology-neuroscience", "genetics"]);
  has("human-resources", ["labor-employment-relations"]);
  has("investment-banking", ["mathematics", "statistics", "physics"]);
  has("law-school", ["philosophy", "history", "english", "religion"]);
  has("medicine", ["biochemistry", "molecular-biology-biochemistry", "cell-biology-neuroscience", "genetics"]);
  has("software-engineering", ["data-science", "electrical-computer-engineering", "mathematics", "physics", "digital-studies"]);
  has("ux-design", ["cognitive-science", "anthropology", "sociology", "digital-studies"]);
  has("cybersecurity", ["electrical-computer-engineering", "business-analytics-it", "information-systems"]);
  has("marketing-brand", ["sport-management"]);
  has("pr-media", ["journalism", "english"]);
  has("nonprofit-public-management", ["public-administration"]);
  has("corrections-probation", ["criminal-justice"]);
  assert.ok(!byId.get("government-policy")!.suggestedMajors.includes("public-administration"), "public administration moves to nonprofit management");
  assert.match(byId.get("news-journalism")!.recruitingNote ?? "", /6%/, "the reporter outlook is stated");
});

test("programs that have ended are not listed (CAREER_PATHS_RESEARCH.md, Corrections)", () => {
  const gone = /Certified Professional Technical Communicator|\bCPTC\b|Equity Membership Candidate|\bEMC points|AFL-CIO Organizing Institute|\bRIOS\b/;
  assert.deepEqual(resources.filter((r) => gone.test(`${r.name} ${r.summary}`)).map((r) => r.id), []);
});

test("every new path builds a plan for its own majors and for a major outside it", () => {
  const data = loadDataset(join(root, "data"));
  for (const id of NEW) {
    const t = byId.get(id)!;
    for (const majorId of [t.suggestedMajors[0], "psychology"]) {
      const input = { status: "college-student", majorId, year: 2, semester: 1, trackId: id, school: "rutgers-nb", horizon: "graduation", today: "2026-10-01", weeklyHours: 6, summer: "full" } as PlanInput;
      const p = buildPlan(input, data);
      assert.ok(p.terms.flatMap((x) => x.items).length >= 6, `${id} / ${majorId}: a real plan`);
    }
  }
});

test("with news journalism its own path, PR and media is named for what it covers (data 2026.12.03-3)", () => {
  const t = byId.get("pr-media")!;
  assert.equal(t.name, "Public relations and communications");
  assert.doesNotMatch(`${t.name} ${(t as unknown as { description: string }).description}`, /journalism|newsroom/i);
});

test("the four milestones the owner approved after phase 3 are steps on their paths (data 2026.12.03-4)", () => {
  const boost = (t: string, g: string) => byId.get(t)!.boosts[g] ?? 0;
  for (const g of ["c-it-fundamentals", "p-docs-sample", "c-osha-30"]) assert.ok(goals.has(g), g);
  assert.ok(boost("it-infrastructure-cloud", "c-it-fundamentals") >= 0.7, "A+ or Network+ is the IT milestone");
  assert.ok(boost("content-technical-writing", "p-docs-sample") >= 0.85, "a documentation sample is the writing portfolio piece");
  const osha = boost("civil-infrastructure-engineering", "c-osha-30");
  assert.ok(osha > 0 && osha <= 0.5, "OSHA 30 is a low-priority option for the construction route");
  const citi = read("data/goals.json").goals.find((g: { id: string }) => g.id === "c-citi");
  assert.match(`${citi.title} ${citi.steps.join(" ")}`, /Good Clinical Practice/, "CITI training covers GCP for clinical research");
  assert.ok(boost("clinical-research", "c-citi") > 0);
});
