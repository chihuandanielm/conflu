#!/usr/bin/env node
// Static checks for Conflu rules that no test or script guards yet (see references/rules.md, "Gaps").
// Read-only. Prints JSON: { head, base, findings: [{ id, rule, source, file, line, text }] }.
// A hit here is a *candidate*: it still needs the verify step in SKILL.md before it counts.
// Usage: node .claude/skills/conflu-audit/scripts/scan.mjs [--base origin/main]
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";

const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const base = arg("--base", "origin/main");
const git = (...a) => { try { return execFileSync("git", a, { cwd: root, encoding: "utf8" }).trim(); } catch { return ""; } };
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

// S1 engine purity: no DOM, network, clock or randomness in src/engine (CLAUDE.md; ALGORITHM.md).
const IMPURE = [/\bDate\.now\s*\(/, /\bnew Date\(\s*\)/, /\bfetch\s*\(/, /(?<![.\w])window\./, /(?<![.\w])document\./, /\blocalStorage\b/, /\bsessionStorage\b/, /\bMath\.random\s*\(/, /\bperformance\.now\s*\(/];
for (const f of walk(join(root, "src/engine"), (p) => /\.tsx?$/.test(p) && !isTest(p)))
  lines(f).forEach((l, i) => { if (!/^\s*(\/\/|\*)/.test(l) && IMPURE.some((r) => r.test(l))) add("S1", "engine is pure: no DOM, fetch, clock or randomness", "CLAUDE.md", rel(f), i + 1, l); });

// S2 every test/*.test.ts is in the npm test list (a new file is silently skipped otherwise).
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

// S4 data changed on this branch without a data/version.json bump.
if (git("rev-parse", "--verify", base)) {
  const changed = git("diff", "--name-only", `${base}...HEAD`).split("\n").concat(git("diff", "--name-only").split("\n")).filter(Boolean);
  const data = changed.filter((f) => f.startsWith("data/") && f !== "data/version.json");
  if (data.length && !changed.includes("data/version.json")) add("S4", "bump data/version.json on every data change", "data/version.json _about; CLAUDE.md", data[0], 1, `${data.length} data file(s) changed since ${base}, version.json not`);
}

// S5 words and marks DESIGN.md §5 bans, in text a student reads (data text fields and UI string literals).
const BANNED = /\b(journey|unlock(s|ed|ing)?|seamless(ly)?|empower(s|ed|ing|ment)?)\b/i;
const EMOJI = /\p{Extended_Pictographic}/u;
const TEXT_KEYS = new Set(["title", "summary", "why", "note", "notes", "steps", "doneWhen", "statusNote", "label", "text", "help", "hint", "description", "reason", "body", "caption", "question", "detail"]);
function scanJson(f) {
  const ls = lines(f);
  const visit = (v, key) => {
    if (typeof v === "string") {
      if (!TEXT_KEYS.has(key)) return;
      const why = BANNED.test(v) ? `banned word "${v.match(BANNED)[0]}"` : EMOJI.test(v) ? "emoji" : /[a-z]{2}!(\s|$)/.test(v) ? "exclamation mark" : null;
      if (why) { const i = ls.findIndex((l) => l.includes(v.slice(0, 40))); add("S5", `DESIGN.md §5: no ${why}`, "design/DESIGN.md", rel(f), i + 1, v); }
    } else if (Array.isArray(v)) v.forEach((x) => visit(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) visit(x, k);
  };
  visit(JSON.parse(readFileSync(f, "utf8")), "");
}
// requirements.json holds official Rutgers course titles, copied as the catalog writes them.
walk(join(root, "data"), (p) => p.endsWith(".json") && !p.endsWith("requirements.json")).forEach(scanJson);
for (const f of walk(join(root, "src/app"), (p) => /\.tsx?$/.test(p) && !isTest(p)))
  lines(f).forEach((l, i) => {
    if (/^\s*(\/\/|\*|import )/.test(l)) return;
    const strs = [...l.matchAll(/"([^"\n]{3,})"|'([^'\n]{3,})'|`([^`\n]{3,})`|>([^<>{}\n]{3,})</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? m[4]);
    for (const s of strs) {
      const why = BANNED.test(s) ? `banned word "${s.match(BANNED)[0]}"` : EMOJI.test(s) ? "emoji" : /[a-z]{2}!(\s|$)/.test(s) ? "exclamation mark" : null;
      if (why) add("S5", `DESIGN.md §5: no ${why}`, "design/DESIGN.md", rel(f), i + 1, l);
    }
  });

// S6 sentence case: no all-caps or letter-spaced labels (DESIGN.md §3). Negative tracking (tightening) is allowed.
for (const f of walk(join(root, "src/app"), (p) => /\.(tsx|css)$/.test(p) && !isTest(p)))
  lines(f).forEach((l, i) => {
    if (/\buppercase\b|text-transform:\s*uppercase|\btracking-(wide|wider|widest)\b|\btracking-\[0?\.(0[2-9]|[1-9])|letter-spacing:\s*0?\.(0[2-9]|[1-9])/.test(l)) add("S6", "sentence case; no all-caps or letter-spaced labels", "design/DESIGN.md §3", rel(f), i + 1, l);
  });

// S7 never ask for a name or contact details outside the feedback form (CLAUDE.md).
for (const f of walk(join(root, "src/app"), (p) => /\.tsx$/.test(p) && !isTest(p) && !p.includes("/feedback/")))
  lines(f).forEach((l, i) => {
    if (/type=["'](email|tel)["']|autoComplete=["'](name|given-name|family-name|email|tel)["']|name=["'](name|email|phone|firstName|lastName)["']/.test(l)) add("S7", "never ask for a name or contact info (feedback form excepted)", "CLAUDE.md", rel(f), i + 1, l);
  });

// S8 no third-party scripts, styles, fonts or calls in shipped code (CLAUDE.md). Links students click (<a href>) are fine.
for (const f of [join(root, "index.html"), ...walk(join(root, "src"), (p) => /\.(tsx?|css|html)$/.test(p) && !isTest(p))])
  if (existsSync(f)) lines(f).forEach((l, i) => {
    if (/<script[^>]+src=["']https?:|<link[^>]+href=["']https?:|@import\s+url\(["']?https?:|\bfetch\(\s*["'`]https?:|navigator\.sendBeacon|new\s+(XMLHttpRequest|WebSocket|EventSource)\b|document\.cookie/.test(l)) add("S8", "no third-party scripts, trackers, cookies or calls", "CLAUDE.md", rel(f), i + 1, l);
  });

// S9 counts written in docs agree with the code (stale numbers mislead the next auditor).
const simRules = Math.max(0, ...[...readFileSync(join(root, "scripts/simulate.ts"), "utf8").matchAll(/\bR(\d{1,2})\b/g)].map((m) => +m[1]));
const readme = lines(join(root, "README.md"));
readme.forEach((l, i) => { const m = l.match(/(\d+) rules/); if (m && /simulat/i.test(l) && +m[1] !== simRules) add("S9", "docs state current counts", "README.md", "README.md", i + 1, `${m[0]} here; scripts/simulate.ts goes to R${simRules}`); });

const seen = new Set();
const unique = findings.filter((f) => { const k = `${f.id}|${f.file}|${f.line}`; return !seen.has(k) && seen.add(k); });
findings.length = 0; findings.push(...unique);
console.log(JSON.stringify({ head: git("rev-parse", "--short", "HEAD"), base, count: findings.length, findings }, null, 2));
