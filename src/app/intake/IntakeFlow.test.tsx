import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IntakeFlow, INTAKE_KEY } from "./IntakeFlow.tsx";
import { emptyAnswers, type Answers } from "./model.ts";

const heading = () => screen.getByRole("heading", { level: 1 }).textContent;
const advance = () => act(() => { vi.advanceTimersByTime(300); });
/** The landing's exit: its words fade, then the next screen fades in. */
const leaveLanding = async () => { for (let i = 0; i < 4; i++) { act(() => { vi.advanceTimersByTime(500); }); await act(async () => {}); } };
const saved = () => JSON.parse(localStorage.getItem(INTAKE_KEY)!).answers as Answers;
const nb: Answers = { ...emptyAnswers(), status: "college-student", school: "rutgers-nb", majorId: "computer-science" };
const full: Answers = { ...nb, year: 2, semester: 1, yearTerm: "2F", enrollment: "full-time", trackId: "software-engineering", horizon: "graduation", summer: "full" };

describe("IntakeFlow", () => {
  beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("starts on the landing, and Build my plan fades it out, then records that the student is in college", async () => {
    render(<IntakeFlow onBuild={() => {}} />);
    expect(screen.getByRole("heading", { level: 1, name: "Map your plan around your career goal." })).toBeInTheDocument();
    // How it works (the story, tested in landing/story), then the numbers behind the site.
    expect(screen.getByRole("heading", { level: 2, name: "How it works" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "The whole path, as a map" })).toBeNull();
    expect(within(screen.getByRole("region", { name: "The numbers behind it" })).getByText("Resources")).toBeInTheDocument();
    // The button in the hero and in the closing panel; the nav has only "The site's purpose", none at the end of the story.
    expect(within(screen.getByRole("navigation")).getAllByRole("button").map((b) => b.textContent)).toEqual(["The site's purpose"]);
    expect(screen.getAllByRole("button", { name: /^Build my plan/ })).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: /^Build my plan/ })[0]); await act(async () => {});
    // The words fade, then the questions fade in.
    expect(heading()).toBe("Map your plan around your career goal.");
    await leaveLanding();
    expect(heading()).toBe("What do you study?");
    expect(saved().status).toBe("college-student");
  });

  it("asks campus and major on one screen, lists only that campus's majors, and moves on once the major is picked", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="study" />);
    expect(screen.getByText("Pick your campus first.")).toBeInTheDocument();
    expect(screen.queryByRole("searchbox", { name: "Search majors" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Rutgers–Camden" })); advance(); await act(async () => {});
    expect(heading()).toBe("What do you study?"); // the campus alone doesn't move on
    const majors = within(screen.getByRole("radiogroup", { name: "What's your major?" })).getAllByRole("radio").map((r) => r.textContent);
    expect(majors).toContain("Human Resource Management");
    expect(majors).not.toContain("Pharmacy");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search majors" }), { target: { value: "pharm" } });
    expect(screen.getByText("No majors match. This version covers 26 majors offered at Rutgers–Camden.")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search majors" }), { target: { value: "account" } });
    fireEvent.keyDown(screen.getByRole("searchbox", { name: "Search majors" }), { key: "Enter" }); advance(); await act(async () => {});
    expect(saved()).toMatchObject({ school: "rutgers-camden", majorId: "accounting" });
    expect(heading()).toBe("Where do you want to end up?"); // the goal comes right after the major
  });

  it("clears a major the new campus doesn't offer", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="study" initialAnswers={{ ...nb, majorId: "pharmacy", openToCoop: true }} />);
    fireEvent.click(screen.getByRole("radio", { name: "Rutgers–Newark" })); advance(); await act(async () => {});
    expect(saved().school).toBe("rutgers-newark");
    expect(saved().majorId).toBeUndefined();
    expect(saved().openToCoop).toBeUndefined();
    expect(heading()).toBe("What do you study?");
  });

  it("the path list has no number keys: the list is longer than nine, so numbers stopped at 9", () => {
    render(<IntakeFlow onBuild={() => {}} startAt="track" initialAnswers={nb} />);
    fireEvent.click(screen.getByRole("button", { name: /See all paths/ }));
    expect(document.querySelectorAll("[role=radiogroup] kbd, [role=radio] kbd")).toHaveLength(0);
    expect(screen.queryByText(/Number keys pick an option/)).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "1" });
    expect(screen.getAllByRole("radio").some((r) => r.getAttribute("aria-checked") === "true")).toBe(false);
  });

  it("lists every path by area behind See all, and finds one by search", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="track" initialAnswers={nb} />);
    expect(screen.queryByText("Health care")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /See all paths/ }));
    expect(screen.getByText("Health care")).toBeInTheDocument();
    expect(screen.getByText(/Any path works from any major/)).toBeInTheDocument();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search paths" }), { target: { value: "veterinary" } });
    expect(screen.getAllByRole("radio").map((r) => r.textContent)).toEqual([expect.stringMatching(/Veterinary medicine/), expect.stringMatching(/Still exploring/)]);
    fireEvent.click(screen.getByRole("radio", { name: /Veterinary medicine/ })); advance(); await act(async () => {});
    expect(saved().trackId).toBe("veterinary-medicine");
  });

  it("asks the time frame right after the goal; number keys pick nothing anywhere (owner, 2026-12-10)", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="track" initialAnswers={nb} />);
    fireEvent.click(screen.getByRole("radio", { name: /Software engineering/ })); advance(); await act(async () => {});
    expect(heading()).toBe("How soon do you want to get there?");
    expect(document.querySelectorAll("kbd")).toHaveLength(0);
    expect(screen.queryByText(/Number keys/)).not.toBeInTheDocument();
    expect(screen.getByText("Enter continues, Escape goes back.")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "4" }); advance(); await act(async () => {});
    expect(saved().horizon).toBeUndefined();
    expect(heading()).toBe("How soon do you want to get there?");
    fireEvent.click(screen.getByRole("radio", { name: /By graduation/ })); advance(); await act(async () => {});
    expect(saved().horizon).toBe("graduation");
    expect(heading()).toBe("Where are you in school?");
  });

  it("asks year, full-time/part-time, and graduation together, and moves on after the last one", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="year" initialAnswers={nb} />);
    expect(screen.getByText(/matches your credits so far/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Third year" })); fireEvent.click(screen.getByRole("radio", { name: "Spring semester" }));
    advance(); await act(async () => {});
    expect(heading()).toBe("Where are you in school?");
    fireEvent.click(screen.getByRole("radio", { name: /Part-time/ })); advance(); await act(async () => {});
    // Graduation (engine 0.13.0) follows, already set to the usual four years; picking "A year later" moves on.
    expect(heading()).toBe("Where are you in school?");
    expect(screen.getByRole("radio", { name: /At the end of my fourth year/ })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("radio", { name: /A year later/ })); advance(); await act(async () => {});
    expect(saved()).toMatchObject({ year: 3, semester: 2, yearTerm: "3S", enrollment: "part-time", graduation: "year-later" });
    expect(heading()).toBe("What have you already done?");
  });

  it("asks the year from 5 choices, then turns the pick into a fall-or-spring choice", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="year" initialAnswers={nb} />);
    const years = within(screen.getByRole("radiogroup", { name: "Which year are you in?" })).getAllByRole("radio").map((r) => r.textContent);
    expect(years).toEqual(["First year", "Second year", "Third year", "Fourth year", "Fifth year or later"]);
    expect(screen.queryByRole("radio", { name: "Fall semester" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Second year" })); await act(async () => {});
    // The year list collapses to the pick, and fall/spring takes its place.
    expect(screen.queryByRole("radiogroup", { name: "Which year are you in?" })).toBeNull();
    expect(screen.getByText("Second year")).toBeInTheDocument();
    expect(within(screen.getByRole("radiogroup", { name: "Which semester of your second year?" })).getAllByRole("radio")).toHaveLength(2);
    expect(saved().semester).toBeUndefined();
    fireEvent.click(screen.getByRole("radio", { name: "Spring semester" })); await act(async () => {});
    expect(saved()).toMatchObject({ year: 2, semester: 2, yearTerm: "2S" });
    // Change year brings the list back; a different year asks the semester again.
    fireEvent.click(screen.getByRole("button", { name: "Change year" })); await act(async () => {});
    fireEvent.click(screen.getByRole("radio", { name: "Fourth year" })); await act(async () => {});
    expect(saved().year).toBe(4);
    expect(saved().semester).toBeUndefined();
    // Fifth year or later needs no semester.
    fireEvent.click(screen.getByRole("button", { name: "Change year" })); await act(async () => {});
    fireEvent.click(screen.getByRole("radio", { name: "Fifth year or later" })); await act(async () => {});
    expect(saved()).toMatchObject({ yearTerm: "5+", year: 4, semester: 2 });
    expect(screen.queryByRole("radio", { name: "Fall semester" })).toBeNull();
  });

  it("never greys out Continue: it marks each missing question in color and says what to pick", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="year" initialAnswers={nb} />);
    expect(screen.queryByText(/to continue\./)).toBeNull(); // nothing is flagged before the student tries
    const go = screen.getByRole("button", { name: "Continue" });
    expect(go).toBeEnabled();
    fireEvent.click(go); await act(async () => {});
    expect(heading()).toBe("Where are you in school?");
    expect(screen.getByRole("alert")).toHaveTextContent("2 questions on this page still need an answer.");
    expect(screen.getByText("Pick your year and semester to continue.")).toBeInTheDocument();
    expect(screen.getByText("Pick full-time or part-time to continue.")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Are you a full-time or part-time student?" })).toHaveAttribute("aria-invalid", "true");
    // Answering one clears its mark and leaves the other.
    fireEvent.click(screen.getByRole("radio", { name: "Second year" })); await act(async () => {});
    expect(screen.getByText("Pick fall or spring to continue.")).toBeInTheDocument(); // the message follows what's left
    fireEvent.click(screen.getByRole("radio", { name: "Fall semester" })); await act(async () => {});
    expect(screen.queryByText("Pick fall or spring to continue.")).toBeNull();
    expect(screen.queryByText("Pick your year and semester to continue.")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("1 question on this page still needs an answer.");
  });

  it("marks a missing answer on a one-question screen too", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="horizon" initialAnswers={{ ...nb, trackId: "software-engineering" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" })); await act(async () => {});
    expect(screen.getByText("Pick a time frame to continue.")).toBeInTheDocument();
    expect(heading()).toBe("How soon do you want to get there?");
  });

  it("opens a missing question from the review with its mark already showing", async () => {
    render(<IntakeFlow onBuild={() => {}} initialAnswers={{ ...full, horizon: undefined }} />);
    expect(heading()).toBe("Check your answers");
    fireEvent.click(screen.getByRole("button", { name: "Answer: Time frame" })); await act(async () => {});
    expect(heading()).toBe("How soon do you want to get there?");
    expect(screen.getByText("Pick a time frame to continue.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Within a year" })); advance(); await act(async () => {});
    expect(heading()).toBe("Check your answers");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("edits a question from the review on the screen that asks it", async () => {
    render(<IntakeFlow onBuild={() => {}} initialAnswers={full} />);
    fireEvent.click(screen.getByRole("button", { name: /^Change enrollment/ })); await act(async () => {});
    expect(heading()).toBe("Where are you in school?");
    expect(screen.getByRole("button", { name: "Back to review" })).toBeInTheDocument();
  });

  it("asks skills and certifications together, certifications optional", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="skills" initialAnswers={full} />);
    expect(screen.getByRole("heading", { level: 2, name: "Which skills are you comfortable with?" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: /Do you have any of these certifications\?/ })).toBeInTheDocument();
    expect(screen.getByText("Optional")).toBeInTheDocument();
  });

  // M04: the skills step shows the skills the student's end goal and major call for first (O*NET 31.0, see
  // docs/research/skills-by-path.md), and every other skill one tap away under "Show N more".
  describe("skills step ranks by end goal and major (M04)", () => {
    const skillsShown = () => within(screen.getByRole("list", { name: "Skills" })).getAllByRole("button").map((b) => b.textContent);
    const at = (majorId: string, trackId: string) =>
      render(<IntakeFlow onBuild={() => {}} startAt="skills" initialAnswers={{ ...full, majorId, trackId }} />);

    it("a nursing student sees writing and speaking first, not Python, SQL or Tableau", () => {
      at("nursing", "nursing-clinical");
      const first = skillsShown();
      expect(first).toEqual(expect.arrayContaining(["Professional writing", "Public speaking"]));
      for (const s of ["Python", "SQL", "Tableau or Power BI"]) expect(first).not.toContain(s);
    });

    it("a data analytics student sees Python, SQL and Tableau first, with professional writing", () => {
      at("statistics", "data-analytics");
      expect(skillsShown()).toEqual(expect.arrayContaining(["Python", "SQL", "Tableau or Power BI", "R or SPSS", "Professional writing"]));
    });

    it("the end goal leads and the major adds: a computer science major aiming at nursing", () => {
      at("computer-science", "nursing-clinical");
      const first = skillsShown();
      expect(first.slice(0, 2)).toEqual(["Public speaking", "Professional writing"]);
      expect(first).toContain("Python"); // from the major, after the path's own
    });

    it("every other skill stays one tap away", () => {
      at("nursing", "nursing-clinical");
      const shown = skillsShown().length;
      fireEvent.click(screen.getByRole("button", { name: `Show ${18 - shown} more skills options` }));
      expect(skillsShown()).toHaveLength(18);
      expect(skillsShown()).toContain("Python");
    });
  });

  it("puts every optional, personal question on one last screen that can be skipped in one tap", async () => {
    render(<IntakeFlow onBuild={() => {}} startAt="about" initialAnswers={{ ...full, experience: ["resume"] }} />);
    expect(heading()).toBe("About you (optional)");
    expect(screen.getByText(/Only used to hide programs you legally can't apply to/)).toBeInTheDocument();
    expect(screen.getByText(/never part of a share link/)).toBeInTheDocument();
    expect(screen.getByText(/never remove anything, and they never leave your browser/)).toBeInTheDocument();
    // Engine 0.23.0: the answers that can rule a program out say so.
    expect(screen.getByText(/programs only for New Jersey residents are left out/)).toBeInTheDocument();
    expect(screen.getByText(/leave out programs only for another gender/)).toBeInTheDocument();
    // Skipping replaces "Prefer not to say" for citizenship (gender keeps it as a real answer).
    expect(within(screen.getByRole("radiogroup", { name: "What's your citizenship status?" })).queryByRole("radio", { name: "Prefer not to say" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "New Jersey" })); advance(); await act(async () => {});
    expect(heading()).toBe("About you (optional)"); // optional screens never move on by themselves
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "New Jersey" })); // tap again to clear
    fireEvent.click(screen.getByRole("button", { name: "Skip these" })); await act(async () => {});
    expect(heading()).toBe("Check your answers");
    expect(saved().location).toBeUndefined();
  });

  it("goes back with Escape and resumes old saved steps on the right screen", async () => {
    localStorage.setItem(INTAKE_KEY, JSON.stringify({ answers: { ...nb, seen: ["status", "school", "major", "year"] }, step: "enrollment", returnToReview: false }));
    render(<IntakeFlow onBuild={() => {}} />);
    fireEvent.click(screen.getAllByRole("button", { name: /^Continue where you left off/ })[0]); await act(async () => {});
    await leaveLanding();
    expect(heading()).toBe("Where are you in school?");
    fireEvent.keyDown(window, { key: "Escape" }); await act(async () => {});
    expect(heading()).toBe("How soon do you want to get there?");
  });

  it("browser Back steps back through the questions and reaches the landing, never leaving the site (audit jkno-08)", async () => {
    history.replaceState(null, "", location.pathname);
    const depth = history.length;
    localStorage.setItem(INTAKE_KEY, JSON.stringify({ answers: { ...nb, trackId: "software-engineering", seen: ["status", "school", "major", "track"] }, step: "horizon", returnToReview: false }));
    render(<IntakeFlow onBuild={() => {}} />);
    fireEvent.click(screen.getAllByRole("button", { name: /^Continue where you left off/ })[0]); await act(async () => {});
    await leaveLanding();
    expect(heading()).toBe("How soon do you want to get there?");
    // One entry stands for the questions, however many screens the student goes through.
    expect(history.length).toBe(depth + 1);
    expect(history.state).toMatchObject({ conflu: "questions" });
    // The browser's Back: the entry pops (popstate with the landing's state) and the flow goes back one screen.
    const pop = async () => { history.replaceState(null, "", location.pathname); window.dispatchEvent(new PopStateEvent("popstate", { state: null })); await act(async () => {}); };
    await pop();
    expect(heading()).toBe("Where do you want to end up?");
    expect(history.state).toMatchObject({ conflu: "questions" });
    await pop();
    expect(heading()).toBe("What do you study?");
    await pop();
    await leaveLanding();
    expect(screen.getByRole("heading", { level: 1, name: "Map your plan around your career goal." })).toBeInTheDocument();
    // On the landing there is no entry left to hold: the next Back leaves, as it should from a site's first page.
    expect(history.state).toBeNull();
  });
});
