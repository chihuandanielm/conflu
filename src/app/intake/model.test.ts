import { describe, expect, it } from "vitest";
import { buildPlan } from "../../engine/engine.ts";
import { dataset } from "../data/dataset.ts";
import { emptyAnswers, firstIncomplete, isSummerBreak, questionSteps, experienceProfile, relevance, screenOf, screensFor, searchExperience, withFollowUps, stepsFor, toPlanInput, tracksForMajor, pathChoices, type Answers } from "./model.ts";
import { reducer, type IntakeState } from "./IntakeFlow.tsx";
import { answerText } from "./Review.tsx";
import { SCREEN_COPY } from "./copy.ts";

const cs: Answers = { ...emptyAnswers(), status: "college-student", majorId: "computer-science", year: 2, semester: 1, yearTerm: "2F", trackId: "software-engineering",
  horizon: "graduation", summer: "full", school: "rutgers-nb", enrollment: "full-time", location: "nj", experience: ["resume"], skills: ["python"] };

describe("steps", () => {
  it("asks about co-ops only for majors that have them, on the time screen", () => {
    expect(questionSteps(cs)).not.toContain("coop");
    expect(screensFor({ ...cs, majorId: "mechanical-engineering" }).find((s) => s.id === "time")!.parts).toEqual(["hours", "summer", "coop"]);
    expect(questionSteps({ ...cs, majorId: "pharmacy" })).toContain("coop");
  });
  it("groups the questions into 8 screens: study, then the goal, then the details, personal questions last", () => {
    expect(stepsFor(cs)).toEqual(["intro", "study", "track", "horizon", "year", "experience", "skills", "time", "about", "review"]);
    expect(screensFor(cs).map((s) => s.parts)).toEqual([
      ["school", "major"], ["track"], ["horizon"], ["year", "enrollment", "graduation"], ["experience"], ["skills", "credentials"],
      ["hours", "summer"], ["location", "citizenship", "gender", "identity"],
    ]);
    // The "where are you right now" question is folded into the intro, so it isn't a question any more.
    expect(questionSteps(cs)).not.toContain("status");
    expect(questionSteps(cs)).toHaveLength(16);
  });
  it("asks grad-school applicants when they'll apply, on the time-frame screen, and passes it to the plan (engine 0.11.0)", () => {
    const phd: Answers = { ...cs, trackId: "research-phd" };
    expect(screensFor(phd).find((s) => s.id === "horizon")!.parts).toEqual(["horizon", "gradApps"]);
    expect(questionSteps(cs)).not.toContain("gradApps");
    expect(firstIncomplete(phd)).toBe("gradApps");
    expect(toPlanInput({ ...phd, gradApps: "after-gap" }, "2026-11-15").gradApps).toBe("after-gap");
    // A screen with more than one question needs its own title (the time-frame screen had none before).
    for (const sc of [...screensFor(phd), ...screensFor({ ...cs, majorId: "mechanical-engineering" })]) if (sc.parts.length > 1) expect(SCREEN_COPY[sc.id], sc.id).toBeDefined();
    // Switching to a job path drops the answer from the plan.
    expect(toPlanInput({ ...cs, gradApps: "after-gap" }, "2026-11-15").gradApps).toBeUndefined();
  });
  it("asks from the second year on when the student expects to graduate, defaulting to on time (engine 0.13.0)", () => {
    expect(screensFor(cs).find((s) => s.id === "year")!.parts).toEqual(["year", "enrollment", "graduation"]);
    expect(screensFor({ ...cs, year: 1, yearTerm: "1F" }).find((s) => s.id === "year")!.parts).toEqual(["year", "enrollment"]);
    expect(screensFor({ ...cs, year: 4, yearTerm: "5+" }).find((s) => s.id === "year")!.parts).toEqual(["year", "enrollment"]);
    expect(emptyAnswers().graduation).toBe("on-time");
    expect(toPlanInput(cs, "2026-11-15").graduation).toBeUndefined();
    expect(toPlanInput({ ...cs, graduation: "year-later" }, "2026-11-15").graduation).toBe("year-later");
    expect(toPlanInput({ ...cs, year: 1, yearTerm: "1F", graduation: "year-later" }, "2026-11-15").graduation).toBeUndefined();
  });
  it("maps every question, and steps saved by older versions, to the screen that asks it", () => {
    expect(screenOf("enrollment", cs)).toBe("year");
    expect(screenOf("major", cs)).toBe("study");
    expect(screenOf("credentials", cs)).toBe("skills");
    expect(screenOf("summer", cs)).toBe("time");
    expect(screenOf("gender", cs)).toBe("about");
    expect(screenOf("status", cs)).toBe("study");
    expect(screenOf("review", cs)).toBe("review");
    expect(screenOf("intro", cs)).toBe("intro");
  });
  it("knows which required answers are missing", () => {
    expect(firstIncomplete(emptyAnswers())).toBe("school");
    expect(firstIncomplete({ ...cs, horizon: undefined })).toBe("horizon");
    expect(firstIncomplete({ ...cs, enrollment: undefined })).toBe("enrollment");
    expect(firstIncomplete({ ...cs, semester: undefined })).toBe("year"); // year and semester are one answer
    expect(firstIncomplete(cs)).toBeNull();
  });
  it("detects summer break with the engine's calendar", () => {
    expect(isSummerBreak("2026-06-15")).toBe(true);
    expect(isSummerBreak("2026-11-15")).toBe(false);
    expect(isSummerBreak("2026-08-20")).toBe(false);
  });
});

describe("plan input", () => {
  it("maps answers to a PlanInput the engine accepts", () => {
    const input = toPlanInput(cs, "2026-11-15");
    expect(input).toMatchObject({ majorId: "computer-science", year: 2, trackId: "software-engineering", weeklyHours: 5, school: "rutgers-nb", location: "nj" });
    expect(input).not.toHaveProperty("citizenship");
    expect(input).not.toHaveProperty("openToCoop");
    expect(buildPlan(input, dataset).terms[0].code).toBe("2F");
  });
  it("sends the semester, and gender only as identity tags", () => {
    const input = toPlanInput({ ...cs, semester: 2, gender: "woman", identity: ["first-generation"] }, "2026-11-15");
    expect(input.semester).toBe(2);
    expect(input.identity).toEqual(["first-generation", "women"]);
    expect(toPlanInput({ ...cs, gender: "skip" }, "2026-11-15").identity).toEqual([]);
  });
  it("sends the co-op answer only for co-op majors", () => {
    expect(toPlanInput({ ...cs, majorId: "pharmacy", openToCoop: false }, "2026-11-15").openToCoop).toBe(false);
  });
});

describe("relevance", () => {
  it("puts track-relevant tracks and experiences first", () => {
    expect(tracksForMajor("computer-science").suggested.map((t) => t.id)).toContain("software-engineering");
    expect(tracksForMajor("computer-science").others.map((t) => t.id)).not.toContain("exploring");
  });
  it("scores options outside the major as zero", () => {
    const externship = dataset.intake.experience.find((o) => o.id === "externship")!;
    expect(relevance(externship, "computer-science", "software-engineering")).toBe(0);
  });
});

describe("experience step", () => {
  it("suggests what students in the major commonly have done, not what their track values most", () => {
    const psych = experienceProfile("psychology").suggested;
    expect(psych).toHaveLength(8);
    expect(psych).toContain("research");
    expect(psych).not.toContain("hackathon");
    expect(psych).not.toContain("github");
    expect(experienceProfile("nursing").suggested.slice(0, 2)).toEqual(["externship", "clinical"]);
    expect(experienceProfile("computer-science").suggested).toEqual(expect.arrayContaining(["project", "github", "hackathon", "resume"]));
    expect(experienceProfile("packaging-engineering").suggested).toEqual(expect.arrayContaining(["coop", "pack-competition"]));
  });
  it("marks options tied only to other majors as less common, and every major gets the basics", () => {
    expect(experienceProfile("psychology").lessCommon.has("hackathon")).toBe(true);
    expect(experienceProfile("computer-science").lessCommon.has("hackathon")).toBe(false);
    expect(experienceProfile("nursing").lessCommon.has("resume")).toBe(false);
    for (const m of ["finance", "communication", "criminal-justice"]) {
      expect(experienceProfile(m).suggested).toContain("resume");
    }
  });
  it("never suggests follow-ups; they appear right after the option they build on, once it's picked", () => {
    for (const m of ["computer-science", "nursing", "finance"]) {
      expect(experienceProfile(m).suggested.some((id) => ["github-active", "open-source", "linkedin-strong", "leader"].includes(id))).toBe(false);
    }
    expect(withFollowUps(["github", "club"], [])).toEqual(["github", "club"]);
    expect(withFollowUps(["github", "club"], ["github"])).toEqual(["github", "github-active", "open-source", "club"]);
    expect(withFollowUps(["leader", "club"], ["leader"])).toEqual(["leader", "club"]); // picked follow-ups never vanish
    // In a group that lists the follow-ups itself, they still wait for their starting option.
    const online = ["linkedin", "linkedin-strong", "github", "github-active", "open-source", "portfolio"];
    expect(withFollowUps(online, [])).toEqual(["linkedin", "github", "portfolio"]);
    expect(withFollowUps(online, ["github"])).toEqual(["linkedin", "github", "github-active", "open-source", "portfolio"]);
  });
  it("searches labels and everyday words", () => {
    const ids = (q: string) => searchExperience(q).map((o) => o.id);
    expect(ids("intern")).toEqual(expect.arrayContaining(["internship-any", "internship-target", "coop", "government", "externship", "pharm-intern"]));
    expect(ids("EMT")).toEqual(["clinical"]);
    expect(ids("coffee chat")).toEqual(["info-interviews"]);
    expect(ids("  ")).toEqual([]);
    expect(ids("zzzz")).toEqual([]);
  });
});

describe("reducer", () => {
  const at = (step: IntakeState["step"], returnToReview = false): IntakeState => ({ answers: cs, step, returnToReview });
  it("moves forward and back through the screens", () => {
    expect(reducer(at("study"), { type: "next" }).step).toBe("track");
    expect(reducer(at("year"), { type: "back" }).step).toBe("horizon");
    expect(reducer(at("study"), { type: "back" }).step).toBe("intro");
  });
  it("returns to review after editing from the review screen", () => {
    expect(reducer(at("time", true), { type: "next" }).step).toBe("review");
    expect(reducer(at("time", true), { type: "back" }).step).toBe("review");
  });
  it("records every question on a passed screen so the review can say Skipped", () => {
    const s = reducer(at("about"), { type: "next" });
    expect(s.answers.seen).toEqual(expect.arrayContaining(["location", "citizenship", "gender", "identity"]));
  });
  it("starting from the intro answers the student question", () => {
    const s = reducer({ answers: emptyAnswers(), step: "intro", returnToReview: false }, { type: "start" });
    expect(s.step).toBe("study");
    expect(s.answers.status).toBe("college-student");
  });
  it("toggles checklist answers", () => {
    const s = reducer(at("skills"), { type: "toggle", field: "skills", id: "sql" });
    expect(s.answers.skills).toEqual(["python", "sql"]);
    expect(reducer(s, { type: "toggle", field: "skills", id: "python" }).answers.skills).toEqual(["sql"]);
  });
});

describe("review text", () => {
  it("describes answers in plain words", () => {
    expect(answerText("major", cs)).toBe("Computer Science");
    expect(answerText("hours", cs)).toBe("5 hours a week outside class");
    expect(answerText("enrollment", { ...cs, enrollment: "part-time" })).toBe("Part-time");
    expect(answerText("citizenship", cs)).toBe("Skipped");
    expect(answerText("experience", { ...cs, experience: [] })).toBe("None yet");
  });
});

describe("path list (phase 4: grouped by area, with search)", () => {
  const sections = (r: ReturnType<typeof pathChoices>) => [...new Set(r.choices.map((c) => c.section))];
  it("shows the major's own paths first and the rest behind See all, grouped by area in a fixed order", () => {
    const closed = pathChoices("nursing", "", false);
    expect(sections(closed)).toEqual(["Common for your major", "Not sure yet"]);
    expect(closed.hidden).toBeGreaterThan(40);
    const open = pathChoices("nursing", "", true);
    expect(sections(open)).toEqual(["Common for your major", "Technology and data", "Engineering", "Health care", "Science, food, and environment",
      "Business and finance", "Law, government, and public service", "Education", "Arts, media, and writing", "Not sure yet"]);
    expect(open.hidden).toBe(0);
    const ids = open.choices.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(65);
  });
  it("search finds paths by name, description, or area, across every group, and keeps Still exploring", () => {
    const r = pathChoices("computer-science", "dent", false);
    expect(r.choices.map((c) => c.id)).toEqual(["dentistry", "exploring"]);
    expect(r.hidden).toBe(0);
    expect(pathChoices("english", "health care", false).choices.map((c) => c.id)).toContain("physician-assistant");
    expect(pathChoices("english", "zzzz", false).choices.map((c) => c.id)).toEqual(["exploring"]);
  });
});
