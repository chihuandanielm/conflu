import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../App.tsx";
import { SAMPLE_ANSWERS } from "../../state/sample.ts";

const story = () => screen.getByRole("region", { name: "How it works" });
const STEPS: [string, string | null][] = [
  ["Tell it where you are", "A 3 minute intake, measuring where you're at in your journey, and how much time you have to dedicate towards your end goal."],
  ["Get what to do now", "This semester's goals, sized to your free hours, with one thing to do first and where to go for it."],
  ["See your whole path.", "Every goal joins the river in the semester it starts, all the way to your goal."],
  ["Mark your steps complete as you go.", null],
];

describe("How it works (the landing's story, docs/STORY_DESIGN.md)", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

  it("walks one student through four steps in plain words, then the finished plan and the button", () => {
    render(<App />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(within(story()).getByRole("heading", { level: 2, name: "How it works" })).toBeInTheDocument();
    // No intro line under the heading, and no button at the end: the landing's closing panel, just after, has it.
    expect(within(story()).queryByText(/One student/)).toBeNull();
    const h3 = within(story()).getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(h3).toEqual([...STEPS.map(([t]) => t), "Your plan"]);
    for (const [, text] of STEPS) if (text) expect(within(story()).getByText(text)).toBeInTheDocument();
    // Step 4's sentence was removed (owner, 2026-12-10).
    expect(within(story()).queryByText(/Every goal breaks into small steps/)).toBeNull();
    expect(within(story()).queryByText(/Your campus, major, year/)).toBeNull();
    expect(within(story()).getByText(/^Every semester to graduation, with the places to go, a map, resources and your major's courses\.$/)).toBeInTheDocument();
    expect(within(story()).queryByText(/This one is the sample student's/)).toBeNull();
    expect(within(story()).queryByRole("button", { name: /^Build my plan/ })).toBeNull();
    // The old in-place sample is gone.
    expect(screen.queryByRole("button", { name: /sample plan/ })).toBeNull();
    expect(screen.queryByRole("region", { name: "Sample plan" })).toBeNull();
  });

  it("shows the real screens frozen: hidden from assistive tech, inert, and each step's caption says what it shows", () => {
    const { container } = render(<App />);
    const frozen = story().querySelectorAll("[inert]");
    expect(frozen.length).toBe(5);
    for (const el of frozen) expect(el.closest("[aria-hidden=true]")).not.toBeNull();
    // The real components are inside: the campus question, Do this now, the map, a goal's steps, the whole results page.
    const all = [...frozen].map((el) => el.textContent).join(" ");
    for (const s of ["Rutgers–New Brunswick", "Do this now", "Land your first role in software engineering", "What to do", "Resources"]) expect(all).toContain(s);
    // Only the skip link can be reached: nothing in a frozen screen is a control for anyone.
    expect(within(story()).getAllByRole("button").map((b) => b.textContent)).toEqual([expect.stringMatching(/^Skip to the finished plan/)]);
    expect(within(story()).queryAllByRole("link")).toHaveLength(0);
    for (const n of [1, 2, 3, 4]) expect(container.querySelector(`[data-story-step="${n}"] .sr-only`)!.textContent).toMatch(/^Beside it is a picture of /);
  });

  it("pins nothing: each step is one short row whose scene plays once it is in view, and settles", async () => {
    const { container } = render(<App />);
    const steps = [...container.querySelectorAll<HTMLElement>("[data-story-step]")];
    expect(steps).toHaveLength(4);
    for (const step of steps) {
      expect(step.className).not.toMatch(/svh|sticky/);
      expect(step.querySelector(".sticky")).toBeNull();
    }
    // In this test browser everything is "in view" at once, so each scene plays on its clock and then settles.
    expect(steps.every((s) => s.hasAttribute("data-play"))).toBe(true);
    const step1 = steps[0].querySelector("[inert]") as HTMLElement;
    await act(async () => { await new Promise((r) => setTimeout(r, 10400)); });
    expect(within(step1).getAllByRole("radio", { checked: true, hidden: true }).map((r) => r.textContent)).toEqual(["Rutgers–New Brunswick", "Software engineering", "5 hours a week outside class"]);
    expect(steps.every((s) => s.hasAttribute("data-settled"))).toBe(true);
    expect(steps[3].textContent).toMatch(/(\d) of \1 done/);
  }, 25_000);

  it("draws the whole map in its window: the map isn't cropped or slid inside a fixed frame", () => {
    const { container } = render(<App />);
    const win = container.querySelector<HTMLElement>('[data-story-step="3"] [inert]')!;
    expect(win.className).not.toMatch(/\bh-\[/);
    expect(win.querySelector(".story-map svg")).not.toBeNull();
    // Only the must-do goals, so the step stays short.
    expect(win.querySelectorAll(".story-map li").length).toBeGreaterThan(1);
  });

  it("Skip to the finished plan moves focus to the end of the story", async () => {
    render(<App />);
    fireEvent.click(within(story()).getByRole("button", { name: /^Skip to the finished plan/ })); await act(async () => {});
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 3, name: "Your plan" }));
  });

  it("saves nothing: the sample lives in memory only", () => {
    render(<App />);
    for (const k of ["cpm.plan.v1", "cpm.intake.v1", "cpm.steps.v1", "cpm.courses.v1"]) expect(localStorage.getItem(k)).toBeNull();
  });

  it("ends the landing with Privacy and data, and links nowhere off the site", () => {
    render(<App />);
    const privacy = screen.getByText("Privacy and data").closest("details")!;
    for (const s of ["No cookies from this site", "No tracking or analytics", "No accounts"]) expect(within(privacy).getByText(s)).toBeInTheDocument();
    expect(privacy.querySelector('a[href*="github.com"]')).toBeNull();
  });

  it("is a real student's answers: every required question is answered", () => {
    for (const k of ["status", "majorId", "year", "semester", "trackId", "horizon", "school", "summer"] as const) expect(SAMPLE_ANSWERS[k]).toBeTruthy();
  });
});

describe("How it works leaves the keyboard alone", () => {
  it("doesn't take over number keys (the frozen question screens have their shortcuts off)", () => {
    render(<App />);
    for (const key of ["1", "2", "5"]) {
      const e = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
      window.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    }
  });
});

describe("Step 1's questions", () => {
  it("count up evenly (1, 2, 3 of 3), one showing at a time, each answered before the next", async () => {
    const { container } = render(<App />);
    const sheets = () => [...container.querySelectorAll<HTMLElement>('[data-story-step="1"] .story-sheet')];
    expect(sheets().map((s) => s.textContent!.match(/Question \d of 3/)![0])).toEqual(["Question 1 of 3", "Question 2 of 3", "Question 3 of 3"]);
    // Exactly one question is showing at any moment, and they take turns in order.
    const seen: number[] = [];
    for (let t = 0; t < 10800; t += 200) {
      const on = sheets().map((s) => s.dataset.state === "on");
      expect(on.filter(Boolean)).toHaveLength(1);
      const i = on.indexOf(true);
      if (seen.at(-1) !== i) seen.push(i);
      await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    }
    expect(seen).toEqual([0, 1, 2]);
  }, 25_000);
});
