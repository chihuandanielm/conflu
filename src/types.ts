// Types for the career resource database. Import the JSON files and cast to these.

export type MajorId =
  | "computer-science" | "information-technology" | "mechanical-engineering" | "biomedical-engineering"
  | "biological-sciences" | "psychology" | "nursing" | "pharmacy" | "public-health" | "exercise-science"
  | "finance" | "accounting" | "marketing" | "supply-chain" | "economics" | "human-resource-management"
  | "communication" | "political-science" | "criminal-justice" | "social-work" | "packaging-engineering"
  | "neuroscience-behavior"
  | "leadership-management" | "spanish" | "mathematics" | "sociology" | "theater" | "agriculture-food-systems"
  | "biochemistry" | "environmental-studies" | "health-administration" | "chemical-engineering"
  | "marine-sciences" | "public-policy" | "religion" | "chemistry" | "music" | "french" | "anthropology"
  | "environmental-sciences" | "dance" | "civil-engineering" | "industrial-engineering" | "filmmaking"
  | "molecular-biology-biochemistry" | "plant-science" | "biotechnology" | "business-analytics-it"
  | "philosophy" | "graphic-design" | "art-history" | "womens-gender-studies" | "food-science"
  | "information-systems" | "nutritional-sciences" | "urban-planning-design" | "statistics"
  | "cognitive-science" | "special-education" | "english" | "art" | "history" | "physics" | "data-science"
  | "journalism" | "aerospace-engineering" | "animal-science" | "cell-biology-neuroscience"
  | "electrical-computer-engineering" | "genetics" | "labor-employment-relations" | "public-administration"
  | "sport-management" | "digital-studies";

export type CampusId = "nb" | "newark" | "camden";

/** A Rutgers campus (data/campuses.json). `school` is the PlanInput.school value. */
export interface Campus { id: CampusId; name: string; short: string; school: "rutgers-nb" | "rutgers-newark" | "rutgers-camden"; url: string }

export interface Major {
  id: MajorId;
  name: string;
  cip: string;            // federal CIP code, joins to O*NET occupations
  cluster:
    | "tech-engineering" | "health-life" | "business" | "social-communication"
    | "arts-humanities" | "environment-agriculture" | "education";
  industries: string[];
  /** Campuses that offer the major, with the school and program page at each. */
  offeredAt: Partial<Record<CampusId, { school: string; url: string }>>;
}

export type Year = 1 | 2 | 3 | 4 | "grad" | "alumni";
export type Scope = "rutgers" | "new_jersey" | "national" | "international";
export type Status = "active" | "paused" | "changed" | "ended";

export interface Resource {
  id: string;
  name: string;
  type: string;                 // see data/vocab.json → types
  scope: Scope;
  /** Rutgers resources only: the campuses whose students can use it, or ["all"]. */
  campuses?: (CampusId | "all")[];
  majors: (MajorId | "all")[];
  years: Year[];
  identity: string[];           // empty = open to everyone; see vocab.json → identity
  interests: string[];
  /** Engine 0.18.0: the career paths (track ids) this resource is for; when set, only students on them see it. */
  paths?: string[];
  /** Engine 0.25.1 (audit DGI-01): the career areas a program for a group names as its field; "for students like you"
   *  only on a path in one of them. */
  areas?: string[];
  pay: string | null;
  season: string | null;
  typicalDeadline: string | null;
  summary: string;
  url: string;                  // home site
  applyUrl: string | null;
  contact: { email?: string; phone?: string; location?: string; how: string };
  status: Status;
  statusNote: string | null;
  verification: {
    state: "search-confirmed" | "link-checked" | "blocked" | "unverified" | "broken";
    checkedOn: string | null;
    httpStatus?: number | null;   // last HTTP status the link checker saw
    finalUrl?: string;            // where the url redirected, when that differs
    note?: string;                // why a check failed or what to do
    applyBroken?: true;           // the applyUrl failed the last check (scripts/check-links.mjs); the Apply link is not shown
    /** Where a citizenship or other legal rule in `identity` was read (audit 2026-12-09): the official page, the day it
     *  was read, its words, and how (opened, or found by a search limited to the official site). The link check keeps it. */
    eligibility?: { source: string; checkedOn: string; quote: string; via?: string };
  };
  tags: string[];
}

export interface ResourceFile { _about: string; resources: Resource[] }

/** Resources that apply to a student's major and year, active ones first. */
export function forStudent(all: Resource[], major: MajorId, year: Year): Resource[] {
  const order: Record<Status, number> = { active: 0, changed: 1, paused: 2, ended: 3 };
  return all
    .filter((r) => (r.majors.includes("all") || r.majors.includes(major)) && r.years.includes(year))
    .sort((a, b) => order[a.status] - order[b.status]);
}
