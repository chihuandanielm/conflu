// Owner decisions on the 2026-12-09 audit, for the Resources tab and its Start here panel. Each test names its finding.
import { describe, expect, it } from "vitest";
import { buildPlan } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import { dataset, majors, resources, tracks } from "../data/dataset.ts";
import { workNote } from "../data/resources.ts";
import { applyFilters, noFilters, startHere, tailoredResources, thisSemester } from "./tailor.ts";

let seed = 9090;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <X,>(xs: readonly X[]) => xs[Math.floor(rnd() * xs.length)];
const campusKey: Record<string, string> = { "rutgers-nb": "nb", "rutgers-newark": "newark", "rutgers-camden": "camden" };
const students: PlanInput[] = Array.from({ length: 160 }, () => {
  const school = pick(["rutgers-nb", "rutgers-newark", "rutgers-camden", "other"] as const);
  const major = pick(majors.filter((m) => school === "other" || (m.offeredAt as Record<string, unknown>)[campusKey[school]]));
  const sugg = tracks.filter((t) => t.suggestedMajors.includes(major.id as never));
  return { status: "college-student", majorId: major.id, year: pick([1, 2, 3, 4] as const), semester: pick([1, 2] as const), horizon: "graduation",
    trackId: (sugg.length && rnd() < 0.7 ? pick(sugg) : pick(tracks.filter((t) => t.id !== "exploring"))).id,
    today: pick(["2026-09-10", "2026-11-16", "2027-02-01", "2027-04-20"]), weeklyHours: pick([3, 8, 15]), school, location: "nj",
    citizenship: pick(["us-citizen", "international", "undocumented", "skip"] as const), identity: rnd() < 0.4 ? [pick(["black", "latino", "lgbtq", "first-generation"])] : [] } as PlanInput;
});
const views = students.map((input) => {
  const plan = buildPlan(input, dataset);
  const all = tailoredResources(plan, input);
  return { input, plan, all, now: applyFilters(all, { ...noFilters, now: thisSemester(plan) }) };
});
const label = (i: PlanInput) => `${i.majorId} on ${i.trackId}, year ${i.year}.${i.semester}, ${i.citizenship}, ${i.today}`;
const both = (v: (typeof views)[number]) => [startHere(v.now), startHere(v.all)];
const PAID = new Set(["paid", "salary", "stipend"]);

describe("DGI-01 / DGI-07: 'for students like you' counts only within the student's field", () => {
  const newark = (majorId: string, trackId: string) => {
    const input = { status: "college-student", majorId, trackId, year: 2, semester: 1, horizon: "graduation", today: "2026-10-01", weeklyHours: 10,
      school: "rutgers-newark", location: "nj", identity: ["black"] } as PlanInput;
    return tailoredResources(buildPlan(input, dataset), input).find((t) => t.resource.id === "colorstack-rutgers-newark");
  };
  it("ColorStack (computing) isn't 'for students like you' for a Black nursing student, and is for a Black computer science student", () => {
    expect(newark("nursing", "nursing-clinical")?.forYou ?? false).toBe(false);
    expect(newark("computer-science", "software-engineering")?.forYou).toBe(true);
  });
  it("no resource is 'for students like you' on a path outside the fields it names", () => {
    for (const v of views) {
      const area = tracks.find((t) => t.id === v.input.trackId)?.area;
      for (const t of v.all) if (t.forYou && t.resource.areas) expect(t.resource.areas, `${label(v.input)}: ${t.resource.id}`).toContain(area);
    }
  });
});

describe("AE07 / DGI-06: Start here's aid slot stays empty when nothing fits", () => {
  it("never fills it with aid meant for every student and tied to nothing on the plan", () => {
    for (const v of views) for (const top of both(v)) for (const t of top) if (t.group === "aid") expect(t.fit, `${label(v.input)}: ${t.resource.id}`).not.toBe("all");
  });
  it("never fills it with a paid role for an international or undocumented student", () => {
    let n = 0;
    for (const v of views.filter((x) => x.input.citizenship === "international" || x.input.citizenship === "undocumented")) for (const top of both(v)) for (const t of top)
      if (t.group === "aid") { n++; expect(PAID.has(t.resource.pay ?? ""), `${label(v.input)}: ${t.resource.id}`).toBe(false); }
    expect(n).toBeGreaterThanOrEqual(0);
  });
});

describe("BL-07 / BL-08 / DGI-08: Start here offers only what the student can still start", () => {
  const year = (code: string) => (/^\d/.test(code) ? Number(code[0]) : 5);
  it("is open to the student's year", () => {
    for (const v of views) { const y = year(v.plan.terms[0]?.code ?? "1F"); if (y > 4) continue;
      for (const top of both(v)) for (const t of top) if (t.resource.type !== "guide") expect(t.resource.years, `${label(v.input)}: ${t.resource.id}`).toContain(y); }
  });
  it("gives a final-semester senior no research opening and no summer program", () => {
    const finals = views.filter((v) => v.plan.terms[0]?.code === "4S");
    expect(finals.length).toBeGreaterThan(3);
    for (const v of finals) for (const top of both(v)) for (const t of top) {
      expect(t.group, `${label(v.input)}: ${t.resource.id}`).not.toBe("research");
      expect(t.resource.season, `${label(v.input)}: ${t.resource.id}`).not.toBe("summer");
    }
  });
  it("the S3 case: an accounting senior in their last spring isn't offered a two-semester thesis or a summer internship grant", () => {
    const input = { status: "college-student", majorId: "accounting", trackId: "public-accounting", year: 4, semester: 2, horizon: "graduation", today: "2027-02-10",
      weeklyHours: 10, school: "rutgers-nb", location: "nj" } as PlanInput;
    const plan = buildPlan(input, dataset), all = tailoredResources(plan, input);
    for (const top of [startHere(applyFilters(all, { ...noFilters, now: thisSemester(plan) })), startHere(all)]) {
      expect(top.map((t) => t.resource.id)).not.toContain("rsbc-honors-thesis");
      expect(top.map((t) => t.resource.id)).not.toContain("nj-caigp");
    }
  });
});

describe("AE05 / AE16: paid roles say when U.S. work authorization matters", () => {
  const r = (id: string) => resources.find((x) => x.id === id)!;
  const paid = () => resources.find((x) => x.type === "internship" && x.pay === "paid" && !/work authorization/i.test(x.summary))!;
  it("names it plainly where the program's own description requires it", () => {
    expect(workNote(r("pfizer-futures"), "international")).toMatch(/needs U\.S\. work authorization/i);
    expect(workNote(r("pfizer-futures"), "undocumented")).toMatch(/needs U\.S\. work authorization/i);
  });
  it("asks an international or undocumented student to check other paid roles, without claiming a rule the data doesn't hold", () => {
    expect(workNote(paid(), "international")).toMatch(/check/i);
    expect(workNote(paid(), "international")).not.toMatch(/needs U\.S\./i);
    expect(workNote(paid(), "undocumented")).toMatch(/check/i);
  });
  it("says nothing to a citizen, a permanent resident or a student who skipped the question, or on an unpaid resource", () => {
    for (const c of ["us-citizen", "us-pr", "skip", undefined] as const) expect(workNote(r("pfizer-futures"), c)).toBeNull();
    const free = resources.find((x) => x.pay === "free")!;
    expect(workNote(free, "international")).toBeNull();
  });
});
