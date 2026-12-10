// The "Not sure yet?" page's data (data/explore.json, docs/EXPLORE_DESIGN.md): the stage a student picks, the six steps
// of the direction plan for that stage, and every outside site or resource they link. Pure: the page and the PDF share it.
import exploreFile from "../../../data/explore.json";
import { campuses, resources } from "../data/dataset.ts";

export type StageId = "hs" | "early" | "later";
export type Cost = "free" | "free-extras" | "pays-you" | "trial-then-paid" | "school-access";
export type Account = "none" | "to-save" | "free-account" | "school-login";
export interface Site {
  id: string; group: "quiz" | "workday" | "more"; name: string; by: string; url: string; host: string; focus: string; what: string;
  time: string; cost: Cost; costNote: string; account: Account; stages: StageId[]; note?: string; logo?: string;
}
export interface Stage { id: StageId; label: string; start: string; pace: string; total: string }
interface StepLink { site?: string; resource?: string; stages?: StageId[] }
export interface Step {
  id: string; title: string; titleFor?: Partial<Record<StageId, string>>; time: string;
  do: { all: string } & Partial<Record<StageId, string>>; doneWhen: string; links: StepLink[];
}
/** A link as the page and the PDF show it: a name, where it goes, one line on what it is, and its labels. */
export interface Shown { key: string; name: string; url: string; line: string; where?: string; labels: string[]; note?: string }

const file = exploreFile as unknown as { stages: Stage[]; steps: Step[]; sites: Site[] };
export const stages = file.stages;
export const steps = file.steps;
export const sites = file.sites;
export const sitesIn = (group: Site["group"]) => sites.filter((s) => s.group === group);
const siteById = new Map(sites.map((s) => [s.id, s]));
const resourceById = new Map(resources.map((r) => [r.id, r]));

export const COST_LABEL: Record<Cost, string> = {
  free: "Free", "free-extras": "Free, paid extras", "pays-you": "Pays you", "trial-then-paid": "Trial, then paid", "school-access": "Through a school",
};
export const ACCOUNT_LABEL: Record<Account, string> = {
  none: "No account", "to-save": "Account only to save", "free-account": "Free account", "school-login": "School login",
};
export const siteLabels = (s: Site) => [COST_LABEL[s.cost], ACCOUNT_LABEL[s.account]];
/** Who a site is for, when it isn't everyone. */
export function forWhom(s: Site): string | undefined {
  if (s.stages.length === 3) return undefined;
  if (s.stages.length === 1 && s.stages[0] === "hs") return "For high school";
  if (!s.stages.includes("hs")) return "For college students";
  return undefined;
}
/** A site fits the stage the student picked (or any stage, when they haven't picked). */
export const fits = (s: { stages?: StageId[] }, stage: StageId | null) => !stage || !s.stages || s.stages.includes(stage);

export const stepTitle = (st: Step, stage: StageId | null) => (stage && st.titleFor?.[stage]) || st.title;
export const stepText = (st: Step, stage: StageId | null) => (stage && st.do[stage]) || st.do.all;

const campusLabel = (ids: string[] | undefined) => {
  if (!ids?.length) return undefined;
  if (ids.includes("all")) return "Rutgers, every campus";
  return ids.map((c) => campuses.find((x) => x.id === c)?.name ?? c).join(", ");
};

/** The links a step shows for a stage, resolved to what the page needs. With no stage picked, every link shows. */
export function stepLinks(st: Step, stage: StageId | null): Shown[] {
  return st.links.filter((l) => fits(l, stage)).flatMap((l): Shown[] => {
    if (l.site) {
      const s = siteById.get(l.site);
      return s ? [{ key: s.id, name: s.name, url: s.url, line: s.focus, labels: siteLabels(s), note: s.note }] : [];
    }
    const r = l.resource ? resourceById.get(l.resource) : undefined;
    if (!r) return [];
    const where = r.scope === "rutgers" ? campusLabel((r as { campuses?: string[] }).campuses) : undefined;
    const pay = ["paid", "stipend", "salary"].includes(r.pay ?? "") ? "Pays you" : ["fee", "tuition"].includes(r.pay ?? "") ? "Costs money" : "Free";
    return [{ key: r.id, name: r.name, url: r.url, line: r.summary, where, labels: [pay] }];
  });
}
/** Steps 4 and 5 link Rutgers offices; a college student elsewhere gets the same idea at their own school. */
export const hasRutgers = (st: Step, stage: StageId | null) => stepLinks(st, stage).some((l) => l.where);
export const NOT_RUTGERS = "Not at Rutgers? Your own school's career center and student activities office do the same.";

/**
 * A stage's "Start here" sentence, cut where it names a site from data/explore.json, so the page can link the name
 * straight to it (owner, 2026-12-10). Longest names first, so "O*NET Interest Profiler" wins over a shorter name inside it.
 */
export function linkSites(text: string): (string | Site)[] {
  const byLength = [...sites].sort((a, b) => b.name.length - a.name.length);
  const out: (string | Site)[] = [];
  let rest = text;
  for (;;) {
    let best: { at: number; s: Site } | null = null;
    for (const s of byLength) { const at = rest.indexOf(s.name); if (at >= 0 && (!best || at < best.at)) best = { at, s }; }
    if (!best) { if (rest) out.push(rest); return out; }
    if (best.at > 0) out.push(rest.slice(0, best.at));
    out.push(best.s);
    rest = rest.slice(best.at + best.s.name.length);
  }
}
