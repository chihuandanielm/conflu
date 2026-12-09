// Reusable audit fixtures: a population of students and the dates they might open the site on.
// Written for the 2026-12-09 population audit (.claude/skills/conflu-audit). S1–S16 are the run-throughs that found the
// seed findings; the rest fill out every campus, the other-school path, every citizenship answer, every identity box,
// both enrollments, every year including the fifth, and both terms. Tests and probe scripts import from here.
// Data only: no engine calls, so the engine stays the single place that decides anything.
import type { PlanInput } from "../src/engine/types.ts";

export interface Persona {
  id: string;
  /** One line a person can read: who this is. */
  who: string;
  /** The answers, without `today` (a date is picked per run from DATES). */
  input: Omit<PlanInput, "today">;
}

const p = (id: string, who: string, o: Partial<PlanInput> & Pick<PlanInput, "majorId" | "year" | "trackId">): Persona => ({
  id, who,
  input: { status: "college-student", horizon: "graduation", weeklyHours: 5, school: "rutgers-nb", identity: [], experience: [],
    skills: [], credentials: [], ...o } as Omit<PlanInput, "today">,
});

/** The final spring of a fifth year is answered as "Fifth year or later": year 4, semester 2. */
export const PERSONAS: Persona[] = [
  // The 2026-12-09 run-throughs (seed table).
  p("S1", "NB CS first-year, fall", { majorId: "computer-science", year: 1, semester: 1, trackId: "software-engineering", citizenship: "us-citizen", location: "nj" }),
  p("S2", "Newark nursing junior, Black, first-gen", { school: "rutgers-newark", majorId: "nursing", year: 3, semester: 1, trackId: "nursing-clinical", citizenship: "us-citizen", location: "nj", identity: ["black", "first-generation"] }),
  p("S3", "Camden accounting senior, last spring, part-time, veteran, no summers", { school: "rutgers-camden", majorId: "accounting", year: 4, semester: 2, trackId: "public-accounting", enrollment: "part-time", summer: "none", citizenship: "us-citizen", location: "nj", identity: ["veteran"] }),
  p("S4", "NB international data science junior, nonbinary", { majorId: "data-science", year: 3, semester: 1, trackId: "data-analytics", citizenship: "international", location: "nj", identity: ["nonbinary"] }),
  p("S5", "Newark undocumented psychology sophomore, Latino, first-gen", { school: "rutgers-newark", majorId: "psychology", year: 2, semester: 1, trackId: "clinical-mental-health", citizenship: "undocumented", location: "nj", identity: ["latino", "first-generation"] }),
  p("S6", "Other school, pre-med, out of state, gap year", { school: "other", majorId: "biological-sciences", year: 3, semester: 1, trackId: "medicine", gradApps: "after-gap", citizenship: "us-citizen", location: "us-other" }),
  p("S7", "NB first-year, exploring, woman", { majorId: "economics", year: 1, semester: 2, trackId: "exploring", citizenship: "us-citizen", location: "nj", identity: ["women"] }),
  p("S8", "NB fifth year, English to law, applying this cycle", { majorId: "english", year: 4, semester: 2, trackId: "law-school", gradApps: "this-cycle", citizenship: "us-citizen", location: "nj" }),
  p("S9", "NB art to UX, LGBTQ, disability", { majorId: "art", year: 2, semester: 1, trackId: "ux-design", citizenship: "us-citizen", location: "nj", identity: ["lgbtq", "disability"] }),
  p("S10", "International first-year, exploring", { majorId: "economics", year: 1, semester: 1, trackId: "exploring", citizenship: "international", location: "outside-us" }),
  p("S11", "Packaging junior", { majorId: "packaging-engineering", year: 3, semester: 1, trackId: "packaging-cpg", citizenship: "us-citizen", location: "nj" }),
  p("S12", "Camden HR, 2 h a week, graduating late", { school: "rutgers-camden", majorId: "human-resource-management", year: 3, semester: 1, trackId: "human-resources", weeklyHours: 2, graduation: "year-later", citizenship: "us-citizen", location: "nj" }),
  p("S13", "NB nursing sophomore, man", { majorId: "nursing", year: 2, semester: 2, trackId: "nursing-clinical", citizenship: "us-citizen", location: "nj", identity: ["men"] }),
  p("S14", "NB political science senior, last spring, medicine this cycle", { majorId: "political-science", year: 4, semester: 2, trackId: "medicine", gradApps: "this-cycle", citizenship: "us-citizen", location: "nj" }),
  p("S15", "NB CS senior fall, has done the basics", { majorId: "computer-science", year: 4, semester: 1, trackId: "software-engineering", weeklyHours: 10, citizenship: "us-citizen", location: "nj", experience: ["resume", "linkedin", "handshake", "github", "project", "career-fair"] }),
  p("S16", "Newark criminal justice, Latino, PR", { school: "rutgers-newark", majorId: "criminal-justice", year: 2, semester: 1, trackId: "federal-law-enforcement", citizenship: "us-pr", location: "nj", identity: ["latino"] }),
  // Every citizenship answer, at least twice.
  p("C1", "NB finance sophomore, undocumented, low-income", { majorId: "finance", year: 2, semester: 2, trackId: "investment-banking", citizenship: "undocumented", location: "nj", identity: ["low-income"] }),
  p("C2", "Camden biology first-year, international", { school: "rutgers-camden", majorId: "biological-sciences", year: 1, semester: 1, trackId: "research-phd", citizenship: "international", location: "nj" }),
  p("C3", "NB mechanical junior, citizenship skipped", { majorId: "mechanical-engineering", year: 3, semester: 2, trackId: "aerospace-defense-engineering", citizenship: "skip", location: "skip" }),
  p("C4", "Newark IT junior, permanent resident, Asian American", { school: "rutgers-newark", majorId: "information-systems", year: 3, semester: 1, trackId: "cybersecurity", citizenship: "us-pr", location: "nj", identity: ["asian-american"] }),
  p("C5", "NB chemistry senior fall, international", { majorId: "chemistry", year: 4, semester: 1, trackId: "pharma-industry", citizenship: "international", location: "nj" }),
  // Every identity box.
  p("I1", "NB biology sophomore, Native American", { majorId: "biological-sciences", year: 2, semester: 1, trackId: "conservation-natural-resources", citizenship: "us-citizen", location: "nj", identity: ["native-american"] }),
  p("I2", "NB public health junior, Pacific Islander, Pell", { majorId: "public-health", year: 3, semester: 1, trackId: "public-health-practice", citizenship: "us-citizen", location: "nj", identity: ["pacific-islander", "pell-eligible"] }),
  p("I3", "Camden psychology junior, transfer", { school: "rutgers-camden", majorId: "psychology", year: 3, semester: 1, trackId: "social-work-practice", citizenship: "us-citizen", location: "nj", identity: ["transfer"] }),
  p("I4", "NB marketing sophomore, woman, Black, first-gen", { majorId: "marketing", year: 2, semester: 1, trackId: "marketing-brand", citizenship: "us-citizen", location: "nj", identity: ["women", "black", "first-generation"] }),
  p("I5", "NB electrical junior, man, Latino", { majorId: "electrical-computer-engineering", year: 3, semester: 1, trackId: "electrical-hardware-semiconductors", citizenship: "us-citizen", location: "nj", identity: ["men", "latino"] }),
  p("I6", "Newark accounting sophomore, veteran, part-time", { school: "rutgers-newark", majorId: "accounting", year: 2, semester: 1, trackId: "public-accounting", enrollment: "part-time", citizenship: "us-citizen", location: "nj", identity: ["veteran"] }),
  p("I7", "NB CS sophomore, disability, woman", { majorId: "computer-science", year: 2, semester: 2, trackId: "software-engineering", citizenship: "us-citizen", location: "nj", identity: ["disability", "women"] }),
  // Other school, outside NJ.
  p("O1", "Other school, marketing junior, out of state", { school: "other", majorId: "marketing", year: 3, semester: 1, trackId: "sales-business-development", citizenship: "us-citizen", location: "us-other" }),
  p("O2", "Other school, CS sophomore, outside the US", { school: "other", majorId: "computer-science", year: 2, semester: 1, trackId: "ai-ml-engineering", citizenship: "international", location: "outside-us" }),
  p("O3", "Other school, nursing senior spring, NJ", { school: "other", majorId: "nursing", year: 4, semester: 2, trackId: "nursing-clinical", citizenship: "us-citizen", location: "nj" }),
  // Late starters and fifth years.
  p("L1", "NB finance junior spring, nothing done, investment banking", { majorId: "finance", year: 3, semester: 2, trackId: "investment-banking", citizenship: "us-citizen", location: "nj" }),
  p("L2", "Newark biology senior fall, physician assistant this cycle", { school: "rutgers-newark", majorId: "biological-sciences", year: 4, semester: 1, trackId: "physician-assistant", gradApps: "this-cycle", citizenship: "us-citizen", location: "nj" }),
  p("L3", "NB history fifth year, teaching", { majorId: "history", year: 4, semester: 2, trackId: "k12-teaching", citizenship: "us-citizen", location: "nj" }),
  p("L4", "Camden English junior fall, journalism, graduating late", { school: "rutgers-camden", majorId: "english", year: 3, semester: 1, trackId: "news-journalism", graduation: "year-later", citizenship: "us-citizen", location: "nj" }),
  p("L5", "NB sociology senior spring, consulting, 15 h", { majorId: "sociology", year: 4, semester: 2, trackId: "consulting", weeklyHours: 15, citizenship: "us-citizen", location: "nj" }),
  // Spread of paths, campuses, hours, summers.
  p("P1", "NB civil first-year, 20 h, part summer", { majorId: "civil-engineering", year: 1, semester: 1, trackId: "civil-infrastructure-engineering", weeklyHours: 20, summer: "part", citizenship: "us-citizen", location: "nj" }),
  p("P2", "NB pharmacy sophomore", { majorId: "pharmacy", year: 2, semester: 1, trackId: "pharmacist", citizenship: "us-citizen", location: "nj" }),
  p("P3", "Newark social work junior", { school: "rutgers-newark", majorId: "social-work", year: 3, semester: 2, trackId: "social-work-practice", citizenship: "us-citizen", location: "nj", identity: ["first-generation", "low-income"] }),
  p("P4", "Camden graphic design sophomore", { school: "rutgers-camden", majorId: "graphic-design", year: 2, semester: 2, trackId: "graphic-brand-design", citizenship: "us-citizen", location: "nj" }),
  p("P5", "NB animal science junior, vet", { majorId: "animal-science", year: 3, semester: 1, trackId: "veterinary-medicine", gradApps: "not-sure", citizenship: "us-citizen", location: "nj" }),
  p("P6", "Newark political science first-year, law, 2 h", { school: "rutgers-newark", majorId: "political-science", year: 1, semester: 2, trackId: "law-school", weeklyHours: 2, citizenship: "us-citizen", location: "nj" }),
  p("P7", "NB music junior, performing arts, no summer", { majorId: "music", year: 3, semester: 2, trackId: "performing-arts", summer: "none", citizenship: "us-citizen", location: "nj" }),
  p("P8", "Camden CS senior fall, IT and cloud", { school: "rutgers-camden", majorId: "computer-science", year: 4, semester: 1, trackId: "it-infrastructure-cloud", citizenship: "us-citizen", location: "nj" }),
  p("P9", "NB nutritional sciences sophomore, dietitian", { majorId: "nutritional-sciences", year: 2, semester: 1, trackId: "registered-dietitian", citizenship: "us-citizen", location: "nj" }),
  p("P10", "NB math junior, actuarial, 15 h", { majorId: "mathematics", year: 3, semester: 1, trackId: "actuarial", weeklyHours: 15, citizenship: "us-citizen", location: "nj" }),
];

/** Three dates in each term of the 2026–27 school year: the start, the middle, and the last two weeks. */
export const TERM_DATES: { term: "fall" | "spring" | "summer"; when: "start" | "middle" | "end"; date: string; semester?: 1 | 2 }[] = [
  { term: "fall", when: "start", date: "2026-09-03", semester: 1 },
  { term: "fall", when: "middle", date: "2026-10-21", semester: 1 },
  { term: "fall", when: "end", date: "2026-12-09", semester: 1 },
  { term: "spring", when: "start", date: "2027-01-21", semester: 2 },
  { term: "spring", when: "middle", date: "2027-03-10", semester: 2 },
  { term: "spring", when: "end", date: "2027-04-28", semester: 2 },
  { term: "summer", when: "start", date: "2027-05-24" },
  { term: "summer", when: "middle", date: "2027-07-08" },
  { term: "summer", when: "end", date: "2027-08-19" },
];

/** Every second Wednesday from 2026-08-26: 26 dates across one calendar year, for date sweeps. */
export const SWEEP_DATES: string[] = Array.from({ length: 26 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 7, 26 + 14 * i));
  return d.toISOString().slice(0, 10);
});

/** A persona's answers on a given date; the semester answer follows the date unless the persona sets its own. */
export const on = (persona: Persona, today: string): PlanInput => ({ ...persona.input, today } as PlanInput);
