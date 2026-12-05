#!/usr/bin/env node
// Static checks for Conflu rules that no test or script guards yet (see references/rules.md).
// Read-only. Prints JSON: { head, base, count, findings: [{ id, rule, source, file, line, text }] }.
// A hit here is a *candidate*: it still needs the verify step in SKILL.md before it counts. A clean run is not proof
// either: these are regexes, and references/rules.md lists what they can't see.
// Usage: node <skill>/scripts/scan.mjs [--base origin/main] [--root <repo>]
// The repo is --root, else the git checkout the command runs in, else the checkout that holds this script.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const top = (cwd) => { try { return execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const root = arg("--root", "") || top(process.cwd()) || top(dirname(fileURLToPath(import.meta.url)));
if (!root || !existsSync(join(root, "src/engine"))) { console.error(`not a Conflu checkout: "${root}"`); process.exit(2); }
const base = arg("--base", "origin/main");
const git = (...a) => { try { return execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const findings = [];
const add = (id, rule, source, file, line, text) => findings.push({ id, rule, source, file, line, text: String(text).trim().slice(0, 200) });

function walk(dir, ok) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (n === "node_modules" || n === "dist" || n.startsWith(".")) continue;
    if (statSync(p).isDirectory()) out.push(...walk(p, ok)); else if (ok(p)) out.push(p);
  }
  return out;
}
const lines = (p) => readFileSync(p, "utf8").split("\n");
const rel = (p) => relative(root, p);
const isTest = (p) => /\.(test|spec)\.tsx?$/.test(p);
// Blank out comments so commented-out code doesn't count (keeps line numbers).
const code = (p) => readFileSync(p, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).split("\n").map((l) => p.endsWith(".css") ? l : l.replace(/(^|[^:"'`(=])\/\/.*$/, "$1")); // CSS has no // comments

// S1 engine purity: no DOM, network, clock, timers or randomness in src/engine (CLAUDE.md).
const IMPURE = [/\bDate\.now\b/, /\bnew Date\(\s*\)/, /\bfetch\s*\(/, /(?<![.\w])(window|document|navigator|globalThis|self)\./, /\b(local|session)Storage\b/,
  /\bMath\.random\b/, /\bperformance\.now\b/, /\bcrypto\.(randomUUID|getRandomValues)\b/, /\b(setTimeout|setInterval|requestAnimationFrame)\s*\(/,
  /\bgetTimezoneOffset\s*\(/, /\bIntl\.DateTimeFormat\(\s*\)\.resolvedOptions/];
for (const f of walk(join(root, "src/engine"), (p) => /\.tsx?$/.test(p) && !isTest(p)))
  code(f).forEach((l, i) => { if (IMPURE.some((r) => r.test(l))) add("S1", "engine is pure: no DOM, fetch, clock or randomness", "CLAUDE.md", rel(f), i + 1, l); });

// S2 every test/*.test.ts is in the npm test list. A file can be left out on purpose (3df2603 waited for its data):
// then the verify step drops it, but the owner should know a test isn't running.
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const f of readdirSync(join(root, "test")).filter((n) => n.endsWith(".test.ts")))
  if (!pkg.scripts.test.includes(`test/${f}`)) add("S2", "every node test file runs in npm test", "package.json", `test/${f}`, 1, "not listed in scripts.test");

// S3 one engine version everywhere it is written down.
const ev = (readFileSync(join(root, "src/engine/engine.ts"), "utf8").match(/ENGINE_VERSION\s*=\s*"([^"]+)"/) ?? [])[1];
const draft = (readFileSync(join(root, "test/draft.test.ts"), "utf8").match(/engine version is ([0-9.]+)/) ?? [])[1];
const fixture = join(root, "test/fixtures/nb-plans-baseline.json");
const fx = existsSync(fixture) ? (readFileSync(fixture, "utf8").match(/"engineVersion"\s*:\s*"([^"]+)"/) ?? [])[1] : undefined;
for (const [file, v] of [["test/draft.test.ts", draft], ["test/fixtures/nb-plans-baseline.json", fx]])
  if (v && ev && v !== ev) add("S3", "engine version agrees everywhere", "CLAUDE.md", file, 1, `${v} here, ${ev} in src/engine/engine.ts`);

// S4 data changed on this branch (or in the working tree) without a data/version.json bump.
if (git("rev-parse", "--verify", base)) {
  const changed = [...new Set([...git("diff", "--name-only", `${base}...HEAD`).split("\n"), ...git("diff", "--name-only").split("\n"), ...git("diff", "--name-only", "--cached").split("\n")])].filter(Boolean);
  const data = changed.filter((f) => f.startsWith("data/") && f !== "data/version.json");
  if (data.length && !changed.includes("data/version.json")) add("S4", "bump data/version.json on every data change", "data/version.json note; CLAUDE.md", data[0], 1, `${data.length} data file(s) changed since ${base}, version.json not: ${data.slice(0, 4).join(", ")}`);
}

// S5 DESIGN.md §5 "Not used anywhere": the four words, exclamation marks, emoji, symbol bullets. In text a student
// reads: data text fields and UI text. Proper names and quotes still need the verify step (see verify.md).
const BANNED = /\b(journey|unlock(s|ed|ing)?|seamless(ly)?|empower(s|ed|ing|ment)?)\b/i;
const why = (s) => BANNED.test(s) ? `banned word "${s.match(BANNED)[0]}"` : /\p{Extended_Pictographic}/u.test(s) ? "emoji"
  : /[a-z]{2}!(\s|$|["'<])/.test(s) ? "exclamation mark" : /^\s*[•●▪►✓✔→]\s/.test(s) ? "symbol bullet" : null;
const TEXT_KEYS = new Set(["title", "summary", "why", "note", "notes", "steps", "doneWhen", "statusNote", "label", "text", "help", "hint",
  "description", "reason", "body", "caption", "question", "detail", "how", "prompt", "options", "sub", "lead"]);
function scanJson(f) {
  const ls = lines(f);
  const visit = (v, key) => {
    if (typeof v === "string") {
      if (!TEXT_KEYS.has(key)) return;
      const w = why(v);
      if (w) { const i = ls.findIndex((l) => l.includes(JSON.stringify(v).slice(1, 41))); add("S5", `DESIGN.md §5: no ${w}`, "design/DESIGN.md §5", rel(f), i + 1, v); }
    } else if (Array.isArray(v)) v.forEach((x) => visit(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) visit(x, k);
  };
  visit(JSON.parse(readFileSync(f, "utf8")), "");
}
// requirements.json holds official Rutgers course titles, copied as the catalog writes them.
walk(join(root, "data"), (p) => p.endsWith(".json") && !p.endsWith("requirements.json")).forEach(scanJson);
for (const f of walk(join(root, "src/app"), (p) => /\.tsx?$/.test(p) && !isTest(p)))
  code(f).forEach((l, i) => {
    if (/^\s*import /.test(l)) return;
    const strs = [...l.matchAll(/"([^"\n]{3,})"|'([^'\n]{3,})'|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);
    if (/\.tsx$/.test(f) && /^\s*[^<>{}()=;:"'`/]*[A-Za-z]{3,}[^<>{}()=;"'`]*$/.test(l) && !/^\s*(return|const|let|export|case|default|break)\b/.test(l)) strs.push(l); // JSX text on its own line
    for (const s of strs) { const w = why(s); if (w) { add("S5", `DESIGN.md §5: no ${w}`, "design/DESIGN.md §5", rel(f), i + 1, l); break; } }
  });

// S6 sentence case (DESIGN.md §3): no all-caps or letter-spaced labels. Negative tracking (tightening) is allowed.
// The window bars' lowercase mono labels (DESIGN.md §7) are a known, likely intended hit.
for (const f of walk(join(root, "src/app"), (p) => /\.(tsx|css)$/.test(p) && !isTest(p)))
  code(f).forEach((l, i) => {
    if (/\buppercase\b|text-transform:\s*(uppercase|lowercase)|\bsmall-caps\b|\btracking-(wide|wider|widest)\b|\btracking-\[0?\.(0[2-9]|[1-9])|letter-spacing:\s*0?\.(0[2-9]|[1-9])|letterSpacing:\s*["']?0?\.(0[2-9]|[1-9])/.test(l)
      || (/\.tsx$/.test(f) && />\s*[A-Z]{2,}(\s+[A-Z]{2,}){1,}\s*</.test(l))) add("S6", "sentence case; no all-caps or letter-spaced labels", "design/DESIGN.md §3", rel(f), i + 1, l);
  });

// S7 never ask for a name or contact info outside the feedback form (CLAUDE.md), in the UI or in the intake data.
const ASKS = /type=\{?["'](email|tel)["']\}?|inputMode=\{?["'](email|tel)["']\}?|autoComplete=\{?["'](name|given-name|family-name|email|tel|street-address|postal-code)["']\}?|name=\{?["'](name|fullName|full_name|firstName|lastName|email|phone|address)["']\}?/;
for (const f of walk(join(root, "src/app"), (p) => /\.tsx?$/.test(p) && !isTest(p) && !p.includes("/feedback/")))
  code(f).forEach((l, i) => { if (ASKS.test(l)) add("S7", "never ask for a name or contact info (feedback form excepted)", "CLAUDE.md", rel(f), i + 1, l); });
for (const f of [join(root, "data/intake.json"), join(root, "data/ui/intake.json")].filter(existsSync))
  lines(f).forEach((l, i) => { if (/"[^"]*\b(your (full |first |last )?name|e-?mail( address)?|phone( number)?|home address|zip code)\b[^"]*"/i.test(l)) add("S7", "never ask for a name or contact info", "CLAUDE.md", rel(f), i + 1, l); });

// S8 no third-party scripts, styles, fonts, images or calls in shipped code (CLAUDE.md). Links students click are fine.
for (const f of [join(root, "index.html"), ...walk(join(root, "src"), (p) => /\.(tsx?|css|html)$/.test(p) && !isTest(p))].filter(existsSync))
  code(f).forEach((l, i) => {
    if (/<(script|img|iframe|source|video|audio)[^>]+src=\{?["'`](https?:)?\/\/|<link[^>]+href=["'](https?:)?\/\/|@import\s+(url\()?["']?(https?:)?\/\/|url\(\s*["']?(https?:)?\/\/|\bfetch\(\s*["'`](https?:)?\/\/|navigator\.sendBeacon|new\s+(XMLHttpRequest|WebSocket|EventSource|Image)\b|document\.cookie|gtag\(|dataLayer|import\(\s*["'`]https?:/.test(l))
      add("S8", "no third-party scripts, trackers, cookies or calls", "CLAUDE.md", rel(f), i + 1, l);
  });

// S9 counts in docs agree with the code: simulate's rule count, and the number of stored plans.
const simRules = Math.max(0, ...[...readFileSync(join(root, "scripts/simulate.ts"), "utf8").matchAll(/\bR(\d{1,2})\b/g)].map((m) => +m[1]));
for (const doc of ["README.md", "docs/ALGORITHM.md"].filter((d) => existsSync(join(root, d))))
  lines(join(root, doc)).forEach((l, i) => {
    const m = l.match(/(\d+) rules/);
    if (m && /simulat/i.test(l) && +m[1] !== simRules) add("S9", "docs state current counts", doc, doc, i + 1, `${m[0]} here; scripts/simulate.ts goes to R${simRules}`);
  });
const plans = existsSync(fixture) ? (JSON.parse(readFileSync(fixture, "utf8")).plans ?? []).length : 0;
const nb = join(root, "scripts/nb-baseline.ts");
if (plans && existsSync(nb)) lines(nb).forEach((l, i) => { const m = l.match(/(\d+) (New Brunswick )?plans/); if (m && +m[1] !== plans) add("S9", "docs state current counts", "scripts/nb-baseline.ts", "scripts/nb-baseline.ts", i + 1, `${m[0]} here; the fixture holds ${plans}`); });

const seen = new Set();
const unique = findings.filter((f) => { const k = `${f.id}|${f.file}|${f.line}`; return !seen.has(k) && seen.add(k); });
console.log(JSON.stringify({ head: git("rev-parse", "--short", "HEAD"), base, root, count: unique.length, findings: unique }, null, 2));
