// Requests every resource's url (and applyUrl) and records the result in its verification field. It also checks the
// official catalog page behind each major's course list (data/requirements.json; report only, nothing is written), so a
// catalog that moves or disappears is caught the same week (docs/IMPROVEMENT_PLAN.md 7.2).
// Run: node scripts/check-links.mjs   (needs Node 22+ and internet access; CI runs it weekly)
//      node scripts/check-links.mjs --catalogs-only   (just the catalog pages, writes nothing)
//
// States it writes:
//   link-checked  the page loaded (2xx after redirects)
//   blocked       the site answered but refused an automated visitor (401/403/429/999, bot walls, timeouts).
//                 Most of these work fine in a browser. A previous search-confirmed state is kept.
//   broken        the page is gone (404/410), the host doesn't resolve, or it fails with a server error twice
// A broken applyUrl is recorded as applyBroken: true, so the site and the PDF drop that Apply link.
// It also records httpStatus and finalUrl (when a redirect changed the address), so moved pages are easy to spot.
// finalUrl drops one-time tokens (stableUrl) so repeated runs don't commit changes when nothing moved.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const resDir = join(root, "data/resources");
const today = new Date().toISOString().slice(0, 10);
const CONCURRENCY = 8;

// A normal browser request. Many university and government sites reject unknown user agents outright.
const HEADERS = {
  "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
};
const BLOCK_CODES = new Set([401, 403, 405, 406, 429, 503, 999]); // refusals and "try later", not "gone"
const GONE_CODES = new Set([404, 410]);

/** @returns {Promise<{ state: "link-checked" | "blocked" | "broken", httpStatus: number | null, finalUrl: string, why?: string }>} */
export async function check(url) {
  let last = { state: "broken", httpStatus: null, finalUrl: url, why: "no response" };
  for (let attempt = 0; attempt < 2; attempt++) { // GET, not HEAD: bot walls answer 200 and only the body tells
    const method = "GET";
    try {
      const res = await fetch(url, { method, redirect: "follow", headers: HEADERS, signal: AbortSignal.timeout(25000) });
      const finalUrl = res.url || url;
      if (res.ok) {
        const body = (await res.text()).slice(0, 20000).toLowerCase();
        if (/just a moment|attention required|cf-chl|captcha|access denied/.test(body)) return { state: "blocked", httpStatus: res.status, finalUrl, why: "bot wall" };
        return { state: "link-checked", httpStatus: res.status, finalUrl };
      }
      await res.body?.cancel();
      if (GONE_CODES.has(res.status)) return { state: "broken", httpStatus: res.status, finalUrl, why: `HTTP ${res.status}` };
      last = { state: BLOCK_CODES.has(res.status) ? "blocked" : "broken", httpStatus: res.status, finalUrl, why: `HTTP ${res.status}` };
    } catch (e) {
      const code = e?.cause?.code ?? e?.name ?? "error";
      if (code === "ENOTFOUND") return { state: "broken", httpStatus: null, finalUrl: url, why: "host not found" };
      last = { state: "blocked", httpStatus: null, finalUrl: url, why: code === "TimeoutError" ? "timed out" : String(code) };
    }
  }
  return last;
}

/** Merge a check result into the stored verification. A blocked check never erases a search confirmation. */
/** `apply` is the applyUrl's check, when there is one: a broken one is recorded as applyBroken (audit DM4). */
export function merge(prev, result, day, apply = null) {
  const final = result.finalUrl ? stableUrl(result.finalUrl) : null;
  const moved = final && normalize(final) !== normalize(stableUrl(prev.url)) ? { finalUrl: final } : {};
  // The eligibility source is a person's reading of the program's rules, not a link result: every check keeps it.
  // So is the field citation behind `areas` (engine 0.25.1).
  const eligibility = { ...(prev.verification?.eligibility ? { eligibility: prev.verification.eligibility } : {}),
    ...(prev.verification?.areas ? { areas: prev.verification.areas } : {}) };
  const base = { checkedOn: day, httpStatus: result.httpStatus, ...moved, ...(apply?.state === "broken" ? { applyBroken: true } : {}), ...eligibility };
  if (result.state === "blocked" && prev.verification?.state === "search-confirmed") {
    const { applyBroken: _old, ...kept } = prev.verification; // the new apply result decides, not the old one
    return { ...kept, ...base, state: "search-confirmed", note: `Confirmed by search; automated check was refused (${result.why}).` };
  }
  const note = result.state === "link-checked" ? undefined
    : result.state === "blocked" ? `Site refused the automated check (${result.why}); open it by hand.`
    : `Link failed (${result.why}); needs a new URL.`;
  return { state: result.state, ...base, ...(note ? { note } : {}) };
}
const normalize = (u) => u.replace(/\/+$/, "").replace(/^https?:\/\/www\./, "https://").toLowerCase();

// Query parameters that change on every visit (sign-in tokens, sessions, tracking). Recording them would make every
// run commit a meaningless change, e.g. ISM's sign-in redirect carries a fresh 96-character "vt" token each time.
const VOLATILE_KEYS = /^(utm_.*|fbclid|gclid|mc_eid|sid|sessionid|session|jsessionid|phpsessid|token|state|nonce|code|ts|timestamp|_)$/i;
const OPAQUE_VALUE = /^[A-Za-z0-9_\-+/=.%]{24,}$/; // long random-looking values, like hex or base64 tokens

/** The redirect target without one-time tokens, so the recorded address only changes when the page really moved. */
export function stableUrl(u) {
  const [noHash] = u.split("#");
  const q = noHash.indexOf("?");
  if (q < 0) return noHash;
  const decode = (x) => { try { return decodeURIComponent(x.replace(/\+/g, " ")); } catch { return x; } };
  // Filter the original pairs as written, so kept parameters keep their exact encoding.
  const kept = noHash.slice(q + 1).split("&").filter((pair) => {
    if (!pair) return false;
    const [k, v = ""] = pair.split("=");
    return !VOLATILE_KEYS.test(decode(k)) && !OPAQUE_VALUE.test(v);
  });
  return kept.length ? `${noHash.slice(0, q)}?${kept.join("&")}` : noHash.slice(0, q);
}


async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

/** The catalog pages behind data/requirements.json, each checked once. Broken ones are listed; nothing is written. */
async function checkCatalogs() {
  const req = JSON.parse(readFileSync(join(root, "data/requirements.json"), "utf8")).requirements;
  const urls = [...new Set(req.flatMap((r) => [r.pageUrl, ...(r.sources ?? [])]).filter(Boolean))];
  const results = await pool(urls, CONCURRENCY, (u) => check(u));
  const broken = urls.flatMap((u, k) => (results[k].state === "broken" ? [`requirements › ${u} (${results[k].why})`] : []));
  const blocked = results.filter((r) => r.state === "blocked").length;
  console.log(`Catalog pages: ${urls.length - broken.length - blocked} loaded, ${blocked} blocked (check by hand), ${broken.length} broken`);
  return broken;
}

if (import.meta.url === `file://${process.argv[1]}` && process.argv.includes("--catalogs-only")) {
  const broken = await checkCatalogs();
  if (broken.length) console.log(`\nBroken:\n${broken.join("\n")}`);
  process.exitCode = broken.length ? 1 : 0;
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const files = readdirSync(resDir).filter((f) => f.endsWith(".json")).sort();
  const report = { "link-checked": 0, blocked: 0, broken: [], moved: [], applyBroken: [] };
  for (const file of files) {
    const path = join(resDir, file);
    const data = JSON.parse(readFileSync(path, "utf8"));
    const results = await pool(data.resources, CONCURRENCY, async (r) => ({ main: await check(r.url), apply: r.applyUrl ? await check(r.applyUrl) : null }));
    data.resources.forEach((r, k) => {
      const { main, apply } = results[k];
      r.verification = merge(r, main, today, apply);
      const s = r.verification.state;
      if (s === "broken") report.broken.push(`${file} › ${r.id} › ${r.url} (${main.why})`);
      else report[s === "blocked" ? "blocked" : "link-checked"]++;
      if (r.verification.finalUrl) report.moved.push(`${r.id}: ${r.url} → ${r.verification.finalUrl}`);
      if (apply?.state === "broken") report.applyBroken.push(`${r.id}: applyUrl ${r.applyUrl} (${apply.why})`);
    });
    writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
  }
  // The "Not sure yet?" page's sites (data/explore.json) are checked and recorded the same way.
  const explorePath = join(root, "data/explore.json");
  const explore = JSON.parse(readFileSync(explorePath, "utf8"));
  const exploreResults = await pool(explore.sites, CONCURRENCY, (x) => check(x.url));
  explore.sites.forEach((x, k) => {
    x.verification = merge(x, exploreResults[k], today);
    const s = x.verification.state;
    if (s === "broken") report.broken.push(`explore.json › ${x.id} › ${x.url} (${exploreResults[k].why})`);
    else report[s === "blocked" ? "blocked" : "link-checked"]++;
  });
  writeFileSync(explorePath, JSON.stringify(explore, null, 2) + "\n");
  report.broken.push(...await checkCatalogs());
  console.log(`Loaded: ${report["link-checked"]}  Blocked (check by hand): ${report.blocked}  Broken: ${report.broken.length}`);
  if (report.moved.length) console.log(`\nRedirected (consider updating):\n${report.moved.join("\n")}`);
  if (report.applyBroken.length) console.log(`\nBroken apply links:\n${report.applyBroken.join("\n")}`);
  if (report.broken.length) console.log(`\nBroken:\n${report.broken.join("\n")}`);
  process.exitCode = report.broken.length ? 1 : 0;
}
