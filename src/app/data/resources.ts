import { groupFit, identitySet, LEGAL } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import type { Resource } from "../../types.ts";
import { resources } from "./dataset.ts";
import { PAID_WORK } from "../resources/tailor.ts";

/** What a resource card compares a program's groups with: the same answers the list ranks by (the engine's
 *  `identitySet`: ticked boxes, gender, and the citizenship answer), so a card never says "For students like you" and
 *  "Check eligibility" at once (audit 2026-12-09 DGI-04). */
export const cardIdentity = (input: PlanInput): string[] => [...identitySet(input)];

export const resourceById = new Map<string, Resource>(resources.map((r) => [r.id, r]));

/** A group-specific program none of the student's answers match (all of them, when they skipped) gets a
 *  "check eligibility" label (ALGORITHM.md §5). Engine 0.23.0: the same rule as the plan's ranking (`groupFit`), so
 *  "underrepresented" programs match the race and ethnicity answers and carry the label otherwise.
 *  `studentIdentity` is the plan input's identity, gender tags included. */
export function needsEligibilityCheck(r: Resource, studentIdentity: string[]): boolean {
  return groupFit(r.identity.filter((x) => !LEGAL.has(x)), new Set(studentIdentity)) === "unmatched";
}

/** "link last checked {date}" only when the link checker actually loaded it. */
export function lastChecked(r: Resource): string | null {
  return r.verification.state === "link-checked" && r.verification.checkedOn ? r.verification.checkedOn : null;
}

/** A link the checker marked broken is never shown as if it works: the card and the PDF say so (data/resources, verification.state). */
/** A broken applyUrl (audit DM4): the Apply link is dropped and this note shown instead. */
export function brokenApplyNote(r: Resource): string | null {
  return r.applyUrl && r.verification.applyBroken ? "The Apply link failed when last checked. Use Visit site to find the current application." : null;
}

/** The resource's status note, shown on its box whatever its status (audit DM1/DM3: an active program can still be
 *  closed this cycle). A resource that is not active and has no note says its status. */
export function statusNote(r: Resource): string | null {
  return r.statusNote ?? (r.status !== "active" ? `Status: ${r.status}` : null);
}

export function brokenLinkNote(r: Resource): string | null {
  return r.verification.state === "broken" ? "This link failed when last checked. Search for the name to find the current page." : null;
}

/**
 * Paid work and U.S. work authorization (owner decision on audit AE05 / AE16: say it, never hide the program). Only
 * for a student who said they're international or undocumented, and only on a paid role. Where the program's own
 * description in data/ says it needs work authorization, the card says so plainly; otherwise it asks the student to
 * check, because the data holds no rule for that program and none is made up here.
 */
export function workNote(r: Pick<Resource, "pay" | "summary">, citizenship: PlanInput["citizenship"]): string | null {
  if ((citizenship !== "international" && citizenship !== "undocumented") || !r.pay || !PAID_WORK.has(r.pay)) return null;
  if (/work authorization/i.test(r.summary)) return "Needs U.S. work authorization.";
  return citizenship === "international"
    ? "Paid work: check with your international student office that your visa allows it before you apply."
    : "Paid work: check the program's eligibility page for U.S. work authorization before you apply.";
}
