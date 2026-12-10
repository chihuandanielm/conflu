import { describe, expect, it } from "vitest";
import { dataset, tracks, majors, skillRelevance } from "../data/dataset.ts";
import { skillChoices, SKILLS_FIRST_MAX } from "./model.ts";

// M04: which skills the skills step shows first, from data/skill-relevance.json (O*NET 31.0; method in
// docs/research/skills-by-path.md). The end goal leads, the major adds, the rest stays one tap away.
const skills = dataset.intake.skills;
const ids = (o: { id: string }[]) => o.map((x) => x.id);

describe("skillChoices", () => {
  it("nursing: writing and speaking first; Python, SQL and Tableau only under more", () => {
    const { first, rest } = skillChoices(skills, "nursing", "nursing-clinical")!;
    expect(ids(first)).toEqual(expect.arrayContaining(["writing", "speaking"]));
    for (const s of ["python", "sql", "viz"]) { expect(ids(first)).not.toContain(s); expect(ids(rest)).toContain(s); }
  });

  it("data analytics: the data tools first, and writing too", () => {
    const { first } = skillChoices(skills, "psychology", "data-analytics")!;
    expect(ids(first)).toEqual(expect.arrayContaining(["python", "sql", "viz", "r", "writing"]));
  });

  it("the path's skills come before the major's", () => {
    const { first } = skillChoices(skills, "computer-science", "nursing-clinical")!;
    expect(ids(first).slice(0, 2)).toEqual(["speaking", "writing"]);
    expect(ids(first)).toContain("python");
    expect(ids(first).indexOf("python")).toBeGreaterThan(ids(first).indexOf("writing"));
  });

  it("a path with no single occupation (research, still exploring) follows the major", () => {
    expect(ids(skillChoices(skills, "statistics", "exploring")!.first)).toEqual(expect.arrayContaining(["python", "sql", "r"]));
    expect(ids(skillChoices(skills, "nursing", "research-phd")!.first)).not.toContain("python");
  });

  // M04 review: the three stand-in skills (O*NET has no exact measure for them) show first only at importance 3.5 or
  // more, Financial modeling only on business and finance paths, algorithms practice only on coding paths.
  it("stand-ins stay off paths they don't belong to", () => {
    expect(ids(skillChoices(skills, "biological-sciences", "medicine")!.first)).not.toContain("modeling");
    expect(ids(skillChoices(skills, "psychology", "ux-design")!.first)).not.toContain("dsa");
    expect(ids(skillChoices(skills, "computer-science", "ai-ml-engineering")!.first)).not.toContain("lab");
  });

  it("stand-ins stay where they belong", () => {
    expect(ids(skillChoices(skills, "finance", "investment-banking")!.first)).toContain("modeling");
    expect(ids(skillChoices(skills, "computer-science", "software-engineering")!.first)).toContain("dsa");
    expect(ids(skillChoices(skills, "biological-sciences", "clinical-lab-science")!.first)).toContain("lab");
  });

  it("a major adds a stand-in only at 3.5 in half its occupations (owner decision 2026-12-10)", () => {
    expect(ids(skillChoices(skills, "nursing", "nursing-clinical")!.first)).not.toContain("lab");
  });

  it("a major also adds a stand-in when its main occupation reaches 3.5 (owner decision 2026-12-10)", () => {
    expect(ids(skillChoices(skills, "chemistry", "nursing-clinical")!.first)).toContain("lab");
    expect(ids(skillChoices(skills, "biological-sciences", "nursing-clinical")!.first)).toContain("lab");
    expect(ids(skillChoices(skills, "computer-science", "nursing-clinical")!.first)).toContain("dsa");
    expect(ids(skillChoices(skills, "data-science", "nursing-clinical")!.first)).toContain("dsa");
    expect(ids(skillChoices(skills, "nursing", "nursing-clinical")!.first)).not.toContain("lab");
  });

  it("majors that meet the stricter rule still add their stand-in", () => {
    expect(ids(skillChoices(skills, "biochemistry", "nursing-clinical")!.first)).toContain("lab");
    expect(ids(skillChoices(skills, "genetics", "nursing-clinical")!.first)).toContain("lab");
    expect(ids(skillChoices(skills, "finance", "nursing-clinical")!.first)).toContain("modeling");
  });

  it("with no path and no major there is nothing to rank by", () => {
    expect(skillChoices(skills, undefined, undefined)).toBeNull();
  });

  it("every path and major pair: every skill once, writing first wherever O*NET rates it Important for the path", () => {
    for (const t of tracks) for (const m of [undefined, ...majors.map((x) => x.id)]) {
      const c = skillChoices(skills, m, t.id);
      if (!c) continue;
      expect([...ids(c.first), ...ids(c.rest)].sort()).toEqual(ids(skills).sort());
      expect(c.first.length).toBeLessThanOrEqual(SKILLS_FIRST_MAX);
      if (skillRelevance.paths[t.id].first.includes("writing")) expect(ids(c.first), `${t.id} × ${m}`).toContain("writing");
    }
  });
});
