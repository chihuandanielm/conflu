// What to do for each goal (data/goals.json steps, doneWhen, guides) and which steps this student has checked off.
// Checked steps are a per-browser convenience: they live in localStorage under cpm.steps.v1 and never change the plan.
import type { Resource } from "../../types.ts";
import { goals } from "../data/dataset.ts";
import { resourceById } from "../data/resources.ts";
import { load, save } from "./storage.ts";

export const STEPS_KEY = "cpm.steps.v1";
/** Checked step indexes per plan item key (yearly goals are checked per year: "f-fafsa@Y2"). */
export type StepProgress = Record<string, number[]>;

const goalById = new Map(goals.map((g) => [g.id, g]));

export interface HowTo { steps: string[]; doneWhen: string | null; guides: Resource[] }
/**
 * A plan item's steps. Engine 0.12.0 items carry `text`, the wording chosen for their timing (late, last chance, after
 * graduation), and `phaseSteps`, the steps for this term's part of a goal that runs over several terms. Plans saved
 * before 0.12.0 have neither: their `late` flag picks the goal's late wording, as it did then.
 */
export type ItemRef = string | { goalId: string; late?: boolean; text?: { steps: string[]; doneWhen: string | null }; phaseSteps?: number[]; started?: number };
const keyOf = (item: ItemRef) => (typeof item === "string" ? item : item.goalId);
/** `trackId`: the student's path. A guide that names paths shows only on those (expectation audit H3-03: a law-school
 *  student's entrance-exam step linked to MCAT planning). Without it, every guide shows, as before. */
export function howTo(item: ItemRef, trackId?: string): HowTo {
  const g = goalById.get(keyOf(item).split("@")[0]);
  const guides = (g?.guides ?? []).map((id) => resourceById.get(id))
    .filter((r): r is Resource => !!r && (!trackId || !r.paths || r.paths.includes(trackId)));
  if (typeof item !== "string" && item.text) return { steps: item.text.steps, doneWhen: item.text.doneWhen, guides };
  const late = typeof item !== "string" && item.late ? (g?.variants?.find((v) => v.when === "late") ?? g?.variants?.[0]) : undefined;
  return { steps: late?.steps ?? g?.steps ?? [], doneWhen: late?.doneWhen ?? g?.doneWhen ?? null, guides };
}

export function loadSteps(): StepProgress {
  const raw = load<StepProgress>(STEPS_KEY);
  return raw && typeof raw === "object" ? raw : {};
}
/**
 * Checked steps for a plan item. Until the student ticks anything, a goal they've partly done (engine 0.14.0, `started`)
 * starts with that share of its steps checked, from the beginning; their own ticks always win.
 */
export function checkedSteps(item: ItemRef, p: StepProgress): number[] {
  const key = keyOf(item);
  if (p[key]) return p[key];
  const started = typeof item === "string" ? 0 : item.started ?? 0;
  return [...Array(Math.round(started * howTo(item).steps.length)).keys()];
}

/** Ticks or unticks step i. `persist` false (the landing's sample plan) keeps it in memory only. */
export function toggleStep(p: StepProgress, item: ItemRef, i: number, persist = true): StepProgress {
  const itemKey = keyOf(item);
  const cur = checkedSteps(item, p);
  const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b);
  const out = { ...p, [itemKey]: next };
  if (!next.length) delete out[itemKey];
  if (persist) save(STEPS_KEY, out);
  return out;
}
/** The first step not checked yet, with its number, or null when every step is checked. */
export function nextStep(item: ItemRef, p: StepProgress): { n: number; text: string; done: number; total: number } | null {
  const itemKey = keyOf(item);
  const { steps } = howTo(item);
  const done = checkedSteps(item, p).filter((i) => i < steps.length);
  // This term's part first (engine 0.12.0), then anything still unchecked.
  const focus = typeof item === "string" ? [] : (item.phaseSteps ?? []).filter((k) => k < steps.length);
  const inFocus = focus.find((k) => !done.includes(k));
  const i = inFocus ?? steps.findIndex((_, k) => !done.includes(k));
  return i < 0 ? null : { n: i + 1, text: steps[i], done: done.length, total: steps.length };
}
