// Checks every resource file against the rules the site depends on.
// Run: node scripts/validate.mjs
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vocab = JSON.parse(readFileSync(join(root, "data/vocab.json"), "utf8"));
const majors = JSON.parse(readFileSync(join(root, "data/majors.json"), "utf8")).majors;
const majorIds = new Set(majors.map((m) => m.id));
const pathIds = new Set(JSON.parse(readFileSync(join(root, "data/tracks.json"), "utf8")).tracks.map((t) => t.id).filter((id) => id !== "exploring"));
const campusIds = JSON.parse(readFileSync(join(root, "data/campuses.json"), "utf8")).campuses.map((c) => c.id);
const errors = [];
const seen = new Map();
const resById = new Map();
let total = 0;

const resDir = join(root, "data/resources");
for (const file of readdirSync(resDir).filter((f) => f.endsWith(".json"))) {
  const { resources } = JSON.parse(readFileSync(join(resDir, file), "utf8"));
  for (const r of resources) {
    total++;
    const at = `${file} › ${r.id}`;
    if (!/^[a-z0-9-]+$/.test(r.id)) errors.push(`${at}: id must be kebab-case`);
    if (seen.has(r.id)) errors.push(`${at}: duplicate id (also in ${seen.get(r.id)})`);
    seen.set(r.id, file);
    resById.set(r.id, r);
    for (const k of ["name", "type", "scope", "summary", "url", "status"]) if (!r[k]) errors.push(`${at}: missing ${k}`);
    if (!vocab.types.includes(r.type)) errors.push(`${at}: unknown type "${r.type}"`);
    if (!vocab.scopes.includes(r.scope)) errors.push(`${at}: unknown scope "${r.scope}"`);
    if (!vocab.statuses.includes(r.status)) errors.push(`${at}: unknown status "${r.status}"`);
    if (r.status !== "active" && !r.statusNote) errors.push(`${at}: non-active status needs a statusNote`);
    if (!/^https:\/\//.test(r.url)) errors.push(`${at}: url must start with https://`);
    if (r.scope === "rutgers") {
      if (!Array.isArray(r.campuses) || !r.campuses.length) errors.push(`${at}: Rutgers resources need campuses (${campusIds.join(", ")}, or all)`);
      else {
        for (const c of r.campuses) if (!vocab.campuses.includes(c)) errors.push(`${at}: unknown campus "${c}"`);
        if (r.campuses.includes("all") && r.campuses.length > 1) errors.push(`${at}: campuses "all" can't be combined with others`);
      }
    } else if (r.campuses) errors.push(`${at}: only Rutgers resources carry campuses`);
    if (r.applyUrl && !/^https:\/\//.test(r.applyUrl)) errors.push(`${at}: applyUrl must start with https://`);
    if (!vocab.verificationStates.includes(r.verification?.state)) errors.push(`${at}: unknown verification state "${r.verification?.state}"`);
    if (r.areas !== undefined && (!Array.isArray(r.areas) || !r.areas.length || r.areas.some((a) => !(vocab.areas ?? []).some((x) => x.id === a)))) errors.push(`${at}: areas must be a non-empty list of area ids (data/vocab.json areas)`);
    if (r.areas !== undefined && !r.verification?.areas?.source) errors.push(`${at}: areas need verification.areas with the official page that names the field`);
    if (r.paths !== undefined && (!Array.isArray(r.paths) || !r.paths.length || r.paths.some((p) => !pathIds.has(p)))) errors.push(`${at}: paths must be a non-empty list of path ids`);
    if (!Array.isArray(r.majors) || r.majors.length === 0) errors.push(`${at}: majors must be a non-empty array`);
    for (const m of r.majors || []) if (m !== "all" && !majorIds.has(m)) errors.push(`${at}: unknown major "${m}"`);
    for (const t of r.identity || []) if (!vocab.identity.includes(t)) errors.push(`${at}: unknown identity tag "${t}"`);
    for (const y of r.years || []) if (!vocab.years.includes(y)) errors.push(`${at}: unknown year "${y}"`);
    if (r.pay && !vocab.pay.includes(r.pay)) errors.push(`${at}: unknown pay "${r.pay}"`);
    if (r.season && !vocab.seasons.includes(r.season)) errors.push(`${at}: unknown season "${r.season}"`);
  }
}

const perMajor = Object.fromEntries(majors.map((m) => [m.id, 0]));
for (const file of readdirSync(resDir).filter((f) => f.endsWith(".json"))) {
  for (const r of JSON.parse(readFileSync(join(resDir, file), "utf8")).resources) {
    for (const m of r.majors.includes("all") ? Object.keys(perMajor) : r.majors) perMajor[m]++;
  }
}

// ---- goals, tracks, intake: referential integrity and a cycle check ----
const goalsFile = JSON.parse(readFileSync(join(root, "data/goals.json"), "utf8"));
const goals = goalsFile.goals, goalIds = new Set(goals.map((g) => g.id)), terms = goalsFile.terms;
const allResources = new Set(seen.keys());
for (const g of goals) {
  const at = `goals › ${g.id}`;
  for (const p of g.prereqs) if (!goalIds.has(p)) errors.push(`${at}: unknown prereq ${p}`);
  for (const r of g.resources) if (!allResources.has(r)) errors.push(`${at}: unknown resource ${r}`);
  for (const m of g.majors ?? []) if (!majorIds.has(m)) errors.push(`${at}: unknown major ${m}`);
  for (const x of g.satisfies ?? []) if (!goalIds.has(x)) errors.push(`${at}: satisfies unknown goal ${x}`);
  const w = g.window, i = (c) => terms.indexOf(c);
  if (!(i(w.earliest) <= i(w.ideal[0]) && i(w.ideal[0]) <= i(w.ideal[1]) && i(w.ideal[1]) <= i(w.latest))) errors.push(`${at}: window out of order`);
  if (g.baseWeight < 0 || g.baseWeight > 1) errors.push(`${at}: baseWeight must be 0–1`);
}
const visiting = new Set(), done = new Set(), byGoal = new Map(goals.map((g) => [g.id, g]));
const visit = (id, path) => {
  if (done.has(id)) return; if (visiting.has(id)) { errors.push(`goals: prerequisite cycle ${[...path, id].join(" → ")}`); return; }
  visiting.add(id); for (const p of byGoal.get(id)?.prereqs ?? []) visit(p, [...path, id]); visiting.delete(id); done.add(id);
};
for (const g of goals) visit(g.id, []);
const tracks = JSON.parse(readFileSync(join(root, "data/tracks.json"), "utf8")).tracks;
for (const t of tracks) {
  for (const k of [...Object.keys(t.boosts), ...t.gates, ...t.suppress, ...Object.keys(t.windowOverrides ?? {})]) if (!goalIds.has(k)) errors.push(`tracks › ${t.id}: unknown goal ${k}`);
  for (const m of t.suggestedMajors) if (!majorIds.has(m)) errors.push(`tracks › ${t.id}: unknown major ${m}`);
  for (const g of t.gates) if (t.suppress.includes(g)) errors.push(`tracks › ${t.id}: ${g} is both a gate and suppressed`);
  if (t.id !== "exploring" && !(vocab.areas ?? []).some((x) => x.id === t.area)) errors.push(`tracks › ${t.id}: unknown or missing area "${t.area}"`);
}
const intake = JSON.parse(readFileSync(join(root, "data/intake.json"), "utf8"));
for (const o of [...intake.experience, ...intake.skills, ...intake.credentials]) for (const c of o.completes) if (!goalIds.has(c.goal)) errors.push(`intake › ${o.id}: unknown goal ${c.goal}`);
const ui = JSON.parse(readFileSync(join(root, "data/ui/intake.json"), "utf8"));
const grouped = ui.experienceGroups.flatMap((g) => g.options);
for (const o of intake.experience) {
  const n = grouped.filter((x) => x === o.id).length;
  if (n !== 1) errors.push(`ui/intake › experience option ${o.id} is in ${n} groups (needs exactly 1)`);
}
for (const id of grouped) if (!intake.experience.some((o) => o.id === id)) errors.push(`ui/intake › unknown experience option ${id}`);
// Every goal says what to do: 3–6 steps, a done-when line, and guides any campus can open (test/goals.test.ts checks the same).
if (!goals.some((g) => g.id === "ap-grad-apps" && g.gradStep === "apply")) errors.push("goals › ap-grad-apps must be the generic gradStep apply goal");
for (const g of goals) {
  if (!Array.isArray(g.steps) || g.steps.length < 3 || g.steps.length > 6) errors.push(`goals › ${g.id}: needs 3–6 steps`);
  if (typeof g.doneWhen !== "string" || g.doneWhen.length < 15) errors.push(`goals › ${g.id}: needs a doneWhen line`);
  // Timing variants and phases (engine 0.12.0).
  if (g.late) errors.push(`goals › ${g.id}: late was replaced by variants [{ when: "late", ... }]`);
  const whens = (g.variants ?? []).map((v) => v.when);
  if (new Set(whens).size !== whens.length) errors.push(`goals › ${g.id}: one variant per timing`);
  for (const v of g.variants ?? []) {
    if (!["late", "last-chance", "after-grad"].includes(v.when)) errors.push(`goals › ${g.id}: variant when must be late, last-chance, or after-grad`);
    if ((!v.title && !v.why && !v.steps) || (v.steps && (v.steps.length < 3 || v.steps.length > 6))) errors.push(`goals › ${g.id}: variant ${v.when} needs a title, why, or steps, and 3–6 steps if it has steps`);
  }
  for (const [who, ph, steps] of [[g.id, g.phases, g.steps], ...(g.variants ?? []).map((v) => [`${g.id}/${v.when}`, v.phases, v.steps ?? g.steps])]) {
    if (!ph) continue;
    for (const k of ["start", "continue", "finish"]) if (!Array.isArray(ph[k]) || !ph[k].length || ph[k].some((i) => !Number.isInteger(i) || i < 0 || i >= steps.length)) errors.push(`goals › ${who}: phases.${k} must list step indexes`);
  }
  if (g.forNextYear && g.repeat !== "yearly") errors.push(`goals › ${g.id}: forNextYear only applies to yearly goals`);
  // Lead time and purpose (engine 0.10.0).
  if (g.minTermsLeft !== undefined && !(Number.isInteger(g.minTermsLeft) && g.minTermsLeft >= 1 && g.minTermsLeft <= 4)) errors.push(`goals › ${g.id}: minTermsLeft must be 1–4`);
  for (const f of g.feeds ?? []) if (f === g.id || !goals.some((x) => x.id === f && x.category === "applications")) errors.push(`goals › ${g.id}: feeds must name application goals (${f})`);
  for (const s of g.supersededBy ?? []) if (s === g.id || !goals.some((x) => x.id === s)) errors.push(`goals › ${g.id}: supersededBy has unknown goal ${s}`);
  if (g.majorRule !== undefined && (g.majorRule !== "only" || !g.majors)) errors.push(`goals › ${g.id}: majorRule "only" needs a majors list`);
  if (g.alternative !== undefined) {
    const alt = goals.find((x) => x.id === g.alternative);
    if (!alt || !alt.onlyAsAlternative) errors.push(`goals › ${g.id}: alternative ${g.alternative} must exist and be onlyAsAlternative`);
  }
  if (g.onlyAsAlternative && !goals.some((x) => x.alternative === g.id)) errors.push(`goals › ${g.id}: onlyAsAlternative but no goal names it`);
  // Application rounds and grad-school timing (engine 0.11.0).
  if (g.cycle !== undefined) for (const k of ["opens", "closes"]) if (!(Number.isInteger(g.cycle[k]) && g.cycle[k] >= 1 && g.cycle[k] <= 12)) errors.push(`goals › ${g.id}: cycle.${k} must be a month 1–12`);
  if (g.gradStep !== undefined && !["prep", "apply"].includes(g.gradStep)) errors.push(`goals › ${g.id}: gradStep must be prep or apply`);
  for (const t of g.paths ?? []) if (!tracks.some((x) => x.id === t)) errors.push(`goals › ${g.id}: unknown path ${t} in paths`);
  for (const id of g.guides ?? []) {
    const r = resById.get(id);
    if (!r) errors.push(`goals › ${g.id}: unknown guide ${id}`);
    else if (r.scope === "rutgers") errors.push(`goals › ${g.id}: guide ${id} must be usable at every campus`);
  }
  // Somewhere to start (engine 0.15.0, docs/IMPROVEMENT_PLAN.md 2.4 and 6.1).
  if (g.findOnCampus !== undefined && (typeof g.findOnCampus !== "string" || g.findOnCampus.length < 15 || /[.]$/.test(g.findOnCampus))) errors.push(`goals › ${g.id}: findOnCampus must be a phrase ("your school's …"), no final period`);
  if (g.needsProgram !== undefined && (g.needsProgram !== true || !g.resources.length)) errors.push(`goals › ${g.id}: needsProgram must be true and list the program in resources`);
  const offCampus = [...g.resources, ...(g.guides ?? [])].some((id) => resById.get(id) && resById.get(id).scope !== "rutgers");
  if (!offCampus && !g.findOnCampus && !g.needsProgram) errors.push(`goals › ${g.id}: needs a resource or guide outside Rutgers, a findOnCampus hint, or needsProgram`);
  for (const c of campusIds) {
    const here = g.resources.some((id) => { const r = resById.get(id); return r && (r.scope !== "rutgers" || r.campuses.includes("all") || r.campuses.includes(c)); });
    if (!here && !(g.guides ?? []).length && !g.findOnCampus && !g.needsProgram) errors.push(`goals › ${g.id}: nothing usable at campus ${c} (add a resource, a guide, or findOnCampus)`);
  }
}
const expIds = new Set(intake.experience.map((o) => o.id));
for (const g of ui.experienceGroups) if (!g.label || !g.hint) errors.push(`ui/intake › experience group ${g.id} needs a label and a hint`);
for (const o of intake.experience) if (!ui.experienceKeywords?.[o.id]) errors.push(`ui/intake › experience option ${o.id} has no search keywords`);
for (const id of Object.keys(ui.experienceKeywords ?? {})) if (!expIds.has(id)) errors.push(`ui/intake › keywords for unknown experience option ${id}`);
const followers = new Set();
for (const [k, fs] of Object.entries(ui.experienceFollowUps ?? {})) for (const id of [k, ...fs]) {
  if (!expIds.has(id)) errors.push(`ui/intake › follow-up: unknown experience option ${id}`);
  if (fs.includes(id)) { if (followers.has(id)) errors.push(`ui/intake › ${id} follows more than one option`); followers.add(id); }
}
for (const id of ui.experienceBasics ?? []) {
  if (!expIds.has(id)) errors.push(`ui/intake › basics: unknown experience option ${id}`);
  if (followers.has(id)) errors.push(`ui/intake › basics: ${id} is a follow-up`);
}
if ((ui.experienceBasics ?? []).length < 8) errors.push("ui/intake › experienceBasics needs at least 8 options to fill Suggested");
for (const [m, ids] of Object.entries(ui.experienceSuggested ?? {})) {
  if (!majorIds.has(m)) errors.push(`ui/intake › suggested: unknown major ${m}`);
  if (ids.length !== 8) errors.push(`ui/intake › suggested for ${m} needs exactly 8 options`);
  for (const id of ids) if (!expIds.has(id) || followers.has(id)) errors.push(`ui/intake › suggested for ${m}: ${id} is unknown or a follow-up`);
}
// Year and semester in one question; gender tags must be identity tags; recruiting notes tagged by year.
for (const y of intake.yearTerms ?? []) if (![1, 2, 3, 4].includes(y.year) || ![1, 2].includes(y.semester)) errors.push(`intake › yearTerms ${y.id}: bad year or semester`);
if (new Set((intake.yearTerms ?? []).map((y) => y.id)).size !== (intake.yearTerms ?? []).length) errors.push("intake › yearTerms ids must be unique");
for (const o of intake.gender?.options ?? []) for (const t of o.tags) if (!vocab.identity.includes(t)) errors.push(`intake › gender ${o.id}: unknown identity tag ${t}`);
for (const t of tracks) {
  if (typeof t.recruiterFocus !== "string" || !t.recruiterFocus.endsWith(".")) errors.push(`tracks › ${t.id}: recruiterFocus must be one sentence`);
  if (!Array.isArray(t.recruiterSources) || !t.recruiterSources.length || t.recruiterSources.some((u) => !/^https:\/\/\S+$/.test(u))) errors.push(`tracks › ${t.id}: recruiterSources must be https links`);
}
for (const t of tracks) if (t.recruitingNoteUntil && !goalsFile.terms.includes(t.recruitingNoteUntil)) errors.push(`tracks › ${t.id}: recruitingNoteUntil ${t.recruitingNoteUntil} is not a term`);
for (const t of intake.optionalIdentity.tags) if (!ui.identityLabels?.[t]) errors.push(`ui/intake › identity tag ${t} has no label`);
for (const m of ui.coop.majors) if (!majorIds.has(m)) errors.push(`ui/intake › co-op: unknown major ${m}`);
const uiRes = JSON.parse(readFileSync(join(root, "data/ui/resources.json"), "utf8"));
const grouped2 = uiRes.groups.flatMap((g) => g.types);
for (const t of vocab.types) if (grouped2.filter((x) => x === t).length !== 1) errors.push(`ui/resources › type ${t} must be in exactly one group`);
const payAll = Object.values(uiRes.pay).flat();
for (const v of vocab.pay) { if (!payAll.includes(v)) errors.push(`ui/resources › pay ${v} is not in a filter bucket`); if (!uiRes.payLabels[v]) errors.push(`ui/resources › pay ${v} has no label`); }
for (const v of vocab.scopes) if (!uiRes.scopeLabels[v]) errors.push(`ui/resources › scope ${v} has no label`);
for (const v of vocab.seasons) if (!uiRes.seasonLabels[v]) errors.push(`ui/resources › season ${v} has no label`);
for (const t of vocab.identity) if (!ui.identityLabels[t]) errors.push(`ui/intake › identity ${t} has no label`);
for (const m of majors) {
  const at = `majors › ${m.id}`;
  if (!m.offeredAt || !Object.keys(m.offeredAt).length) errors.push(`${at}: needs offeredAt with at least one campus`);
  for (const [c, o] of Object.entries(m.offeredAt ?? {})) {
    if (!campusIds.includes(c)) errors.push(`${at}: unknown campus ${c}`);
    if (!o.school) errors.push(`${at} › ${c}: missing school`);
    if (!/^https:\/\//.test(o.url ?? "")) errors.push(`${at} › ${c}: url must start with https://`);
  }
}
for (const c of campusIds) if (!vocab.campuses.includes(c)) errors.push(`campuses: ${c} missing from vocab.campuses`);
const campusSchools = JSON.parse(readFileSync(join(root, "data/campuses.json"), "utf8")).campuses.map((c) => c.school);
for (const s of campusSchools) if (!ui.school.options.some((o) => o.id === s)) errors.push(`ui/intake › school options are missing campus ${s}`);
// ---- major requirements (data/requirements.json): one entry per major at each campus that offers it ----
const reqs = JSON.parse(readFileSync(join(root, "data/requirements.json"), "utf8")).requirements;
const reqKeys = new Set();
for (const e of reqs) {
  const at = `requirements › ${e.campus}/${e.majorId}`;
  const key = `${e.campus}/${e.majorId}`;
  if (reqKeys.has(key)) errors.push(`${at}: duplicate entry`);
  reqKeys.add(key);
  if (!majorIds.has(e.majorId)) errors.push(`${at}: unknown major`);
  else if (!(e.campus in majors.find((m) => m.id === e.majorId).offeredAt)) errors.push(`${at}: major not offered at this campus`);
  for (const k of ["degree", "catalog", "pageUrl", "sequence", "checked"]) if (!e[k]) errors.push(`${at}: missing ${k}`);
  if (e.checked && !/^\d{4}-\d{2}-\d{2}$/.test(e.checked)) errors.push(`${at}: checked must be a YYYY-MM-DD date`);
  if (!["official", "prerequisites"].includes(e.sequence)) errors.push(`${at}: sequence must be official or prerequisites`);
  for (const u of [e.pageUrl, ...(e.sources ?? [])]) if (!/^https:\/\/\S+$/.test(u ?? "")) errors.push(`${at}: url must start with https:// (${u})`);
  if (!e.sources?.length) errors.push(`${at}: needs sources`);
  const ids = new Set();
  for (const i of e.items ?? []) {
    if (ids.has(i.id)) errors.push(`${at}: duplicate item ${i.id}`);
    ids.add(i.id);
    if (i.year !== null && !(Number.isInteger(i.year) && i.year >= 1 && i.year <= 6)) errors.push(`${at}: ${i.id}: year must be 1-6 or null`);
    if (i.kind === "course") {
      if (!i.options?.length) errors.push(`${at}: ${i.id}: a course needs options`);
      for (const o of i.options ?? []) if (!o.title) errors.push(`${at}: ${i.id}: option ${o.code} has no title`);
    } else if (i.kind !== "elective" || !i.text) errors.push(`${at}: ${i.id}: an elective needs text`);
  }
  if (!(e.items ?? []).some((i) => i.kind === "course")) errors.push(`${at}: no courses`);
}
for (const m of majors) for (const c of Object.keys(m.offeredAt)) if (!reqKeys.has(`${c}/${m.id}`)) errors.push(`requirements: missing ${c}/${m.id}`);

const uncovered = [...majorIds].filter((m) => !tracks.some((t) => t.suggestedMajors.includes(m)));
if (uncovered.length) errors.push(`tracks: majors with no suggested track: ${uncovered.join(", ")}`);

// ---- the "Not sure yet?" page (data/explore.json; test/explore.test.ts checks the same and more) ----
const explore = JSON.parse(readFileSync(join(root, "data/explore.json"), "utf8"));
const siteIds = new Set();
for (const x of explore.sites) {
  const at = `explore › ${x.id}`;
  if (!/^[a-z0-9-]+$/.test(x.id) || siteIds.has(x.id)) errors.push(`${at}: id must be kebab-case and unique`);
  siteIds.add(x.id);
  if (!["quiz", "workday", "more"].includes(x.group)) errors.push(`${at}: unknown group "${x.group}"`);
  if (!/^https:\/\//.test(x.url)) errors.push(`${at}: url must start with https://`);
  for (const k of ["name", "by", "focus", "what", "time", "cost", "costNote", "account"]) if (!x[k]) errors.push(`${at}: missing ${k}`);
  if (!vocab.verificationStates.includes(x.verification?.state)) errors.push(`${at}: unknown verification state`);
}
for (const st of explore.steps) for (const l of st.links) {
  if (l.site && !siteIds.has(l.site)) errors.push(`explore › step ${st.id}: unknown site ${l.site}`);
  if (l.resource && !allResources.has(l.resource)) errors.push(`explore › step ${st.id}: unknown resource ${l.resource}`);
}

// ---- the skills step's order (data/skill-relevance.json, M04; test/skill-relevance.test.ts checks the same and more) ----
const skillRel = JSON.parse(readFileSync(join(root, "data/skill-relevance.json"), "utf8"));
const skillIds = new Set(intake.skills.map((s) => s.id));
for (const t of tracks) if (!skillRel.paths[t.id]) errors.push(`skill-relevance: no entry for path ${t.id}`);
for (const m of majors) if (!skillRel.majors[m.id]) errors.push(`skill-relevance: no entry for major ${m.id}`);
for (const [id, p] of Object.entries(skillRel.paths)) {
  for (const s of [...p.first, ...p.more]) if (!skillIds.has(s)) errors.push(`skill-relevance › ${id}: unknown skill ${s}`);
  for (const o of p.occupations) if (!o.source?.startsWith("https://www.onetonline.org/")) errors.push(`skill-relevance › ${id}: ${o.code} needs its O*NET source`);
  if (p.verification?.bls && !vocab.verificationStates.includes(p.verification.bls.state)) errors.push(`skill-relevance › ${id}: unknown BLS verification state`);
  if (p.occupations.length && !p.verification?.bls && !p.note) errors.push(`skill-relevance › ${id}: no BLS citation and no note`);
}
for (const [id, m] of Object.entries(skillRel.majors)) for (const s of m.first) if (!skillIds.has(s)) errors.push(`skill-relevance › ${id}: unknown skill ${s}`);
for (const [id, m] of Object.entries(skillRel.majors)) if (m.mainOccupation && (!m.occupations.includes(m.mainOccupation.code) || !m.mainOccupation.source?.startsWith("https://www.onetonline.org/"))) errors.push(`skill-relevance › ${id}: main occupation must be one of its occupations, with its O*NET source`);

if (errors.length) {
  console.error(errors.join("\n"));
  console.error(`\n${errors.length} problem(s) in ${total} resources.`);
  process.exit(1);
}
console.log(`OK: ${total} resources, ${majors.length} majors, ${campusIds.length} campuses, ${goals.length} goals, ${tracks.length} tracks, ${reqs.length} major requirement pages.`);
console.log("Resources reachable per major:", perMajor);
