import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { createSaved, finalize, persist } from "../state/plan.ts";
import { SAMPLE_ANSWERS } from "../state/sample.ts";

/** Leaving the landing: the words fade, then the next screen fades in. */
const leave = async () => { for (let i = 0; i < 6; i++) { act(() => { vi.advanceTimersByTime(500); }); await act(async () => {}); } };
const TODAY = "2026-11-26";

describe("the landing's words and buttons", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it("has no 'no account needed' in the masthead; the numbers are a stacked list ending on the no-sign-up fact", () => {
    render(<App />);
    expect(within(screen.getByRole("navigation")).queryByText(/no account needed/i)).toBeNull();
    const numbers = screen.getByRole("region", { name: "The numbers behind it" });
    const rows = within(numbers).getAllByRole("listitem").map((li) => li.textContent);
    expect(rows).toEqual([expect.stringMatching(/^\d+Resources$/), "74Majors", expect.stringMatching(/^\d+Career Paths$/),
      "No sign-up or account needed - Your data is saved locally"]);
    expect(within(numbers).queryByText(/checked resources|major course lists/)).toBeNull();
  });

  it("says the owner's words (2026-12-10): the headline, the kicker, the caption, and the No goal yet block", () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Map your plan around your career goal.");
    expect(screen.getByText("career goal.")).toHaveClass("text-green");
    expect(screen.getByText("For college students")).toBeInTheDocument();
    expect(screen.getByText("A confluence of streams will flow towards your goal.")).toBeInTheDocument();
    expect(screen.queryByText(/one semester at a time|for students still deciding|Start one step earlier/)).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "No goal yet?" })).toBeInTheDocument();
    expect(screen.getByText("A guide for high school and college students.")).toBeInTheDocument();
  });

  it("the masthead's 'The site's purpose' opens a pop-up on this page with the purpose, and Close shuts it", () => {
    render(<App />);
    const open = within(screen.getByRole("navigation")).getByRole("button", { name: "The site's purpose" });
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(false);
    fireEvent.click(open);
    expect(dialog.open).toBe(true);
    expect(within(dialog).getByRole("heading", { name: "The site's purpose" })).toBeInTheDocument();
    expect(within(dialog).getByText(/^Knowing where to go when you're at the end of high school/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(dialog.open).toBe(false);
  });

  it("'Not sure yet? Find a direction' uses the same type as Build my plan", () => {
    render(<App />);
    const build = screen.getAllByRole("button", { name: /^Build my plan/ })[0];
    const find = screen.getByRole("button", { name: /^Not sure yet\? Find a direction/ });
    for (const c of ["font-display", "font-bold", "text-[1.125rem]"]) { expect(build).toHaveClass(c); expect(find).toHaveClass(c); }
  });

  it("closes on 'Visualize your goal' with the one button after the story", () => {
    render(<App />);
    const panel = screen.getByRole("heading", { level: 2, name: "Visualize your goal" }).closest("section")!;
    expect(within(panel).getByRole("button", { name: /^Build my plan/ })).toBeInTheDocument();
    expect(screen.queryByText("Start your plan.")).toBeNull();
  });
});

describe("coming back with a plan", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("a finalized map: 'See my map', in the hero and the closing panel, opens the plan on its Map tab", async () => {
    persist(finalize(createSaved(SAMPLE_ANSWERS, TODAY), TODAY));
    render(<App />);
    expect(screen.getAllByRole("button", { name: /^See my map/ })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /^Continue your plan/ })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /^See my map/ })[0]); await leave();
    expect(screen.getByRole("tab", { name: /^Map/ })).toHaveAttribute("aria-selected", "true");
  });

  it("a plan whose map isn't finalized yet: 'Continue your plan', which opens on the Plan tab as before", async () => {
    persist(createSaved(SAMPLE_ANSWERS, TODAY));
    render(<App />);
    expect(screen.queryByRole("button", { name: /^See my map/ })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /^Continue your plan/ })[0]); await leave();
    expect(screen.getByRole("tab", { name: /^Plan/ })).toHaveAttribute("aria-selected", "true");
  });

  it("'Start over' also clears ticked steps and courses, so the next student on a shared computer starts clean", async () => {
    persist(createSaved(SAMPLE_ANSWERS, TODAY));
    localStorage.setItem("cpm.steps.v1", JSON.stringify({ "f-resume-v1": [0, 1] }));
    localStorage.setItem("cpm.courses.v1", JSON.stringify({ "computer-science": ["01:198:111"] }));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Start over" })); await leave();
    expect(localStorage.getItem("cpm.plan.v1")).toBeNull();
    expect(localStorage.getItem("cpm.steps.v1")).toBeNull();
    expect(localStorage.getItem("cpm.courses.v1")).toBeNull();
  });

  it("no plan yet: 'Build my plan'", () => {
    render(<App />);
    expect(screen.getAllByRole("button", { name: /^Build my plan/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /^(See my map|Continue your plan)/ })).toBeNull();
  });
});

describe("Privacy and data", () => {
  it("states the facts plainly: what's saved where, the outside services, and the security settings", () => {
    render(<App />);
    const privacy = screen.getByText("Privacy and data").closest("details")!;
    for (const s of ["On your device", "Outside services", "Security"]) expect(within(privacy).getByText(s)).toBeInTheDocument();
    for (const term of ["Your plan", "Also saved", "Deleting it", "Share links", "PDF", "GitHub Pages", "Formspree", "Code", "Links", "Fonts"])
      expect(within(privacy).getByText(term, { selector: "dt" })).toBeInTheDocument();
    expect(within(privacy).getByText(/Only used if you send feedback\. Gets your email, your message and your IP address\./)).toBeInTheDocument();
    expect(privacy.textContent).not.toMatch(/Under the hood|only hears from you|touch your visit/);
    // Its last line opens the feedback form (owner, 2026-12-10), not a pointer to the bottom of a plan.
    expect(privacy.textContent).not.toMatch(/bottom of your plan/);
    expect(within(privacy).getByText("Send feedback").closest("summary")!.textContent).toBe("Questions or problems? Send feedback");
    expect(within(privacy).getByRole("textbox", { name: "Your email" })).toBeInTheDocument();
    expect(within(privacy).getByText("PDF", { selector: "dt" }).nextElementSibling!.textContent)
      .toBe("Made in your browser. It marks programs matched to your optional “About you” answers, and marks none if you skip those questions.");
  });
});
