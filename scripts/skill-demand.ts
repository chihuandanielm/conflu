// Ranks the intake's skill options for each path and major from the O*NET database, and writes the result into
// data/skill-relevance.json (`first`, `more`, `evidence`). Everything else in that file is curated by hand: which
// occupations each path leads to, the CIP crosswalk lists, and the BLS citations.
//
//   node --experimental-strip-types scripts/skill-demand.ts <folder with the O*NET 31.0 CSV files>
//
// The CSV files come from https://www.onetcenter.org/database.html (essential_skills.csv, transferable_skills.csv,
// knowledge.csv, software_skills.csv). They are not kept in the repo. The method is in docs/research/skills-by-path.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const file = join(root, "data/skill-relevance.json");
const dir = process.argv[2];
if (!dir) { console.error("usage: skill-demand.ts <O*NET CSV folder>"); process.exit(2); }

/** RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks. */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const csv = (name: string) => parseCsv(readFileSync(join(dir, `${name}.csv`), "utf8"));

type Measure = {
  kind: "rated" | "software"; file?: string; element?: string; examples?: string[]; categories?: string[];
  /** A stand-in (no exact O*NET measure): it needs `minImportance`, and shows only on these `areas` or `paths`,
   *  and is added only by majors in these `majorClusters` (dsa: also software or data roles, SOC 15-). */
  standIn?: boolean; minImportance?: number; areas?: string[]; paths?: string[];
  majorClusters?: string[]; majorSoc?: string;
};
const data = JSON.parse(readFileSync(file, "utf8"));
const measures = data.measures as Record<string, Measure>;
const order = Object.keys(measures);
const rule = data.rule as { important: number; tier1: number; tier2: number };

// Importance (IM) ratings by occupation and element.
const rating = new Map<string, number>();
const rated = new Set<string>();
for (const f of ["essential_skills", "transferable_skills", "knowledge"]) {
  for (const r of csv(f)) {
    if (r["Scale ID"] !== "IM") continue;
    rating.set(`${r["O*NET-SOC Code"]}|${r["Element ID"]}`, Number(r["Data Value"]));
    rated.add(r["O*NET-SOC Code"]);
  }
}
const software = new Map<string, Record<string, string>[]>();
for (const r of csv("software_skills")) {
  const code = r["O*NET-SOC Code"];
  if (!software.has(code)) software.set(code, []);
  software.get(code)!.push(r);
}

type Ev = { tier: number; importance?: number; inDemand?: boolean; hot?: boolean } | null;
/** One option's evidence in one occupation: its tier (1 strongest, 3 weakest), or null when O*NET has nothing for it. */
function evidence(opt: string, code: string): Ev {
  const m = measures[opt];
  if (m.kind === "rated") {
    const im = rating.get(`${code}|${m.element}`);
    if (im === undefined || im < rule.important) return null;
    return { tier: im >= rule.tier1 ? 1 : im >= rule.tier2 ? 2 : 3, importance: im };
  }
  const rows = (software.get(code) ?? []).filter((r) =>
    (m.examples ?? []).includes(r["Workplace Example"]) || (m.categories ?? []).includes(r["Element Name"]));
  if (!rows.length) return null;
  const inDemand = rows.some((r) => r["In Demand"] === "Y");
  return { tier: inDemand ? 1 : 3, inDemand, hot: rows.some((r) => r["Hot Technology"] === "Y") };
}
/** Shown first: a rated skill at Important or above, or software employers demand for the occupation. */
const isFirst = (opt: string, e: Ev) => !!e && (measures[opt].kind === "rated" || e.tier === 1);

const areaOf = new Map<string, string | undefined>(
  JSON.parse(readFileSync(join(root, "data/tracks.json"), "utf8")).tracks.map((t: { id: string; area?: string }) => [t.id, t.area]));
/** Whether a stand-in may show on this path at all, and at what importance (M04 review). */
function standInAllows(opt: string, pathId: string, e: Ev): boolean {
  const m = measures[opt];
  if (!m.standIn) return true;
  if (m.areas && !m.areas.includes(areaOf.get(pathId) ?? "")) return false;
  if (m.paths && !m.paths.includes(pathId)) return false;
  return (e?.importance ?? 0) >= (m.minImportance ?? rule.important);
}

for (const [pathId, p] of Object.entries(data.paths) as [string, any][]) {
  const codes: string[] = p.occupations.map((o: { code: string }) => o.code);
  const ranked: { opt: string; tier: number; im: number; nd: number; first: boolean; ev: Record<string, unknown> }[] = [];
  for (const opt of order) {
    const evs = codes.map((c) => [c, evidence(opt, c)] as const).filter(([, e]) => e && standInAllows(opt, pathId, e));
    if (!evs.length) continue;
    const tier = Math.min(...evs.map(([, e]) => e!.tier));
    const best = evs.filter(([, e]) => e!.tier === tier);
    const im = Math.max(0, ...evs.map(([, e]) => e!.importance ?? 0));
    const nd = evs.filter(([, e]) => e!.inDemand).length;
    const ev: Record<string, unknown> = { tier, occupations: best.map(([c]) => c) };
    if (measures[opt].kind === "rated") ev.importance = im;
    else { ev.inDemand = nd > 0; ev.hotTechnology = evs.some(([, e]) => e!.hot); }
    ranked.push({ opt, tier, im, nd, first: evs.some(([, e]) => isFirst(opt, e)), ev });
  }
  ranked.sort((a, b) => a.tier - b.tier || b.im - a.im || b.nd - a.nd || order.indexOf(a.opt) - order.indexOf(b.opt));
  p.first = ranked.filter((r) => r.first).map((r) => r.opt);
  p.more = ranked.filter((r) => !r.first).map((r) => r.opt);
  p.evidence = Object.fromEntries(ranked.map((r) => [r.opt, r.ev]));
}

const clusterOf = new Map<string, string>(
  JSON.parse(readFileSync(join(root, "data/majors.json"), "utf8")).majors.map((m: { id: string; cluster: string }) => [m.id, m.cluster]));
/** Whether a major may add a stand-in at all (owner decision 2026-12-10): the same 3.5 as paths, and the right majors. */
function majorAllows(opt: string, majorId: string, codes: string[]): boolean {
  const m = measures[opt];
  if (!m.standIn) return true;
  if (m.majorClusters && !m.majorClusters.includes(clusterOf.get(majorId) ?? "")) return false;
  if (m.majorSoc && codes.filter((c) => c.startsWith(m.majorSoc!)).length * 2 < codes.length) return false;
  return true;
}
const meetsFor = (opt: string, e: Ev) =>
  isFirst(opt, e) && (!measures[opt].standIn || (e?.importance ?? 0) >= (measures[opt].minImportance ?? rule.important));

for (const [majorId, m] of Object.entries(data.majors) as [string, any][]) {
  const withData = (m.occupations as string[]).filter((c) => rated.has(c));
  const nonTeaching = withData.filter((c) => !c.startsWith("25-1"));
  const codes = nonTeaching.length ? nonTeaching : withData;
  // A stand-in also comes from the major's main occupation at 3.5 (owner decision 2026-12-10).
  const mainCode: string | undefined = m.mainOccupation?.code;
  const rows = order.filter((opt) => majorAllows(opt, majorId, codes)).map((opt) => {
    const hits = codes.filter((c) => meetsFor(opt, evidence(opt, c)));
    const viaMain = !!mainCode && !!measures[opt].standIn && codes.includes(mainCode) && meetsFor(opt, evidence(opt, mainCode));
    return { opt, n: hits.length, main: viaMain ? { code: mainCode!, importance: evidence(opt, mainCode!)!.importance } : undefined };
  }).filter((r) => codes.length && (r.n * 2 >= codes.length || r.main));
  rows.sort((a, b) => b.n - a.n || order.indexOf(a.opt) - order.indexOf(b.opt));
  m.first = rows.map((r) => r.opt);
  m.evidence = Object.fromEntries(rows.map((r) => [r.opt,
    !measures[r.opt].standIn ? { of: codes.length, meets: r.n }
      : { of: codes.length, meets: r.n, minImportance: measures[r.opt].minImportance, ...(r.main ? { main: r.main } : {}) }]));
  m.rankedOn = codes;
}

writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
console.log(`skill-relevance: ${Object.keys(data.paths).length} paths, ${Object.keys(data.majors).length} majors ranked from ${dir}`);
