import { LEGAL } from "../../engine/engine.ts";
import type { Resource } from "../../types.ts";
import { resources } from "./dataset.ts";

export const resourceById = new Map<string, Resource>(resources.map((r) => [r.id, r]));

/** A group-specific program none of the student's answers match (all of them, when they skipped) gets a
 *  "check eligibility" label (ALGORITHM.md §5, engine 0.19.0). `studentIdentity` is the plan input's identity, gender tags included. */
export function needsEligibilityCheck(r: Resource, studentIdentity: string[]): boolean {
  const groups = r.identity.filter((x) => !LEGAL.has(x) && x !== "underrepresented" && x !== "underrepresented-stem");
  return groups.length > 0 && !groups.some((x) => studentIdentity.includes(x));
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
