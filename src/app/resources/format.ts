import { LEGAL } from "../../engine/engine.ts";
import type { Resource } from "../../types.ts";
import { majors } from "../data/dataset.ts";
import { identityLabel } from "../intake/model.ts";

/** Who a group program is for, named as a group (audit 2026-12-09 DGI-13): the intake's answer labels ("Woman",
 *  "Living with a disability") are one student's answer and read wrongly on a card. Tags not listed use the intake label. */
const GROUP: Record<string, string> = {
  women: "women", men: "men", nonbinary: "non-binary students", disability: "students with disabilities",
  "first-generation": "first-generation college students", "low-income": "students from low-income households",
  "pell-eligible": "Pell Grant eligible students", black: "Black or African American students",
  latino: "Hispanic or Latino students", "asian-american": "Asian American students",
  "pacific-islander": "Native Hawaiian or Pacific Islander students", "native-american": "American Indian or Alaska Native students",
  lgbtq: "LGBTQ+ students", veteran: "veterans and service members", transfer: "transfer students",
  underrepresented: "students from groups underrepresented in the field", "underrepresented-stem": "students underrepresented in STEM",
  international: "international students", undocumented: "undocumented or DACA students",
  "migrant-farmworker": "students from migrant or farmworker families",
};
const groupLabel = (tag: string) => GROUP[tag] ?? identityLabel(tag);

const YEAR = { 1: "first-year", 2: "second-year", 3: "third-year", 4: "fourth-year" } as Record<string, string>;

/** "Who it's for" in plain words: years, majors, and any group or legal requirement. */
export function audience(r: Resource): string {
  const years = r.years.filter((y) => typeof y === "number") as number[];
  const extra = r.years.filter((y) => typeof y === "string") as string[];
  const yearText = years.length === 4 ? "All undergraduate years" : years.length
    ? `${years.map((y) => YEAR[y]).join(", ").replace(/, ([^,]*)$/, " and $1")} students` : "";
  const after = extra.length ? `${yearText ? "; also " : ""}${extra.map((e) => (e === "grad" ? "graduate students" : "alumni")).join(" and ")}` : "";
  const majorText = r.majors.includes("all") ? "any major"
    : r.majors.map((m) => majors.find((x) => x.id === m)?.name ?? m).slice(0, 3).join(", ") + (r.majors.length > 3 ? `, and ${r.majors.length - 3} more` : "");
  const groups = r.identity.filter((x) => !LEGAL.has(x)).map(groupLabel);
  const legal = r.identity.filter((x) => LEGAL.has(x)).map(identityLabel);
  const parts = [`${capital(yearText)}${after}, ${majorText}.`];
  if (groups.length) parts.push(`For: ${groups.join("; ")}.`);
  if (legal.length) parts.push(`Requires: ${legal.join(" or ")}.`);
  return parts.join(" ");
}
const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** The address a link goes to, shown in mono so the student sees where it leads before clicking. */
export const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

export function contactParts(r: Resource): { label: string; value: string; href?: string }[] {
  const c = r.contact ?? { how: "" };
  const out: { label: string; value: string; href?: string }[] = [];
  if (c.email) out.push({ label: "Email", value: c.email, href: `mailto:${c.email}` });
  if (c.phone) out.push({ label: "Phone", value: c.phone, href: `tel:${c.phone.replace(/[^0-9+]/g, "")}` });
  if (c.location) out.push({ label: "Where", value: c.location });
  if (c.how) out.push({ label: "How", value: c.how });
  return out;
}

/** A resource's kind as words, first letter capital ("summer_program" → "Summer program"), for the facts line. */
export const kindLabel = (type: string) => { const w = type.replace(/[_-]+/g, " "); return w.charAt(0).toUpperCase() + w.slice(1); };

/**
 * A name as it reads mid-sentence: the first letter drops to lowercase only when the first word is an ordinary word,
 * so "Software engineering" → "software engineering", while "UX and product design", "AI and machine learning", "IT
 * infrastructure" and names like "Rutgers" keep their capitals (owner, 2026-12-10: proper names stay capitalized).
 */
export function midSentence(name: string): string {
  const first = name.split(/[\s,(]/)[0];
  if (/[A-Z].*[A-Z&]/.test(first) || PROPER.has(first)) return name;
  return name.charAt(0).toLowerCase() + name.slice(1);
}
const PROPER = new Set(["Rutgers", "New", "NJ", "Google", "Microsoft"]);
