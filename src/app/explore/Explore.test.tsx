import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { sitesIn } from "./model.ts";

const settle = async () => { for (let i = 0; i < 6; i++) { act(() => { vi.advanceTimersByTime(500); }); await act(async () => {}); } };
const heading = () => screen.getByRole("heading", { level: 1, name: /Not sure yet\? Find a direction/ });

describe("the Not sure yet? page", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); history.replaceState(null, "", "/"); vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); history.replaceState(null, "", "/"); });

  it("the hero's \"Not sure yet?\" is its own sage-green button with the arrow at the far end, like the other buttons", () => {
    render(<App />);
    const b = screen.getByRole("button", { name: /^Not sure yet\? Find a direction/ });
    expect(b.className).toMatch(/\bbg-sand\b/); // the sage "look here first" fill (tokens: sand = #B5CBB6)
    expect(b.className).toMatch(/\bjustify-between\b/);
    expect(b.className).not.toMatch(/btn--text/);
    expect(b.lastElementChild?.textContent).toBe("->");
  });

  it("opens from the landing's hero link and its own section, and gets the #explore address", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /^Not sure yet\? Find a direction/ }));
    await settle();
    expect(heading()).toBeInTheDocument();
    expect(window.location.hash).toBe("#explore");
    fireEvent.click(screen.getByRole("button", { name: /Back to the start/ }));
    await settle();
    expect(window.location.hash).toBe("");
    fireEvent.click(screen.getByRole("button", { name: /^Find a direction/ }));
    await settle();
    expect(heading()).toBeInTheDocument();
  });

  it("says the owner's words (2026-12-10): green \"direction.\" with no band, the new intro, no 'Optional' line, Career Quizzes", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    const word = within(heading()).getByText("direction.");
    expect(word).toHaveClass("text-green");
    expect(word.className).not.toMatch(/\bbg-sand\b/);
    expect(screen.getByText(/^It's not simple to decide what career pathway suits you most, but this guide serves to pinpoint what direction best fits you based on online tests, reflection, and guided research\.$/)).toBeInTheDocument();
    expect(screen.queryByText(/Optional\. It changes where you start/)).toBeNull();
    expect(screen.queryByText(/A direction is where you look next/)).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Career Quizzes" })).toBeInTheDocument();
    expect(screen.getByText("These sites show what a regular workday is like in dedicated fields with videos, duties, and simulations.")).toBeInTheDocument();
  });

  it("'Back to the start' is one underlined run, arrow included, so the line doesn't break after the arrow", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    const back = screen.getByRole("button", { name: /Back to the start/ });
    expect(back.children).toHaveLength(1);
    expect(back.firstElementChild!.textContent).toBe("<-\u00a0Back to the start");
  });

  it("each stage's Start here names a site you can click straight to, with no hours line in the box", async () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    for (const [stage, name, url] of [
      ["In high school", "BigFuture Career Quiz", "https://bigfuture.collegeboard.org/career-search/career-quiz"],
      ["Year 1 or 2 of college", "O*NET Interest Profiler", "https://onetinterestprofiler.org/"],
      ["Later in college, or changing course", "My Next Move", "https://www.mynextmove.org"],
    ]) {
      fireEvent.click(screen.getByRole("button", { name: stage })); await settle();
      const box = screen.getByText("Start here").closest(".win") as HTMLElement;
      const a = within(box).getByRole("link", { name: new RegExp(`^${name.replace(/[*]/g, "\\*")}`) });
      expect(a).toHaveAttribute("href", url);
      expect(a).toHaveAttribute("target", "_blank");
      expect(box.textContent).not.toMatch(/hours? a week|about \d+ weeks/);
    }
  });

  it("opens straight from a shared #explore link", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    expect(heading()).toBeInTheDocument();
  });

  it("shows the three quizzes and five workday sites, each with a focus and a link that opens in a new tab", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    for (const s of [...sitesIn("quiz"), ...sitesIn("workday")]) {
      const card = screen.getByRole("article", { name: s.name });
      expect(within(card).getByText(s.focus)).toBeInTheDocument();
      const a = within(card).getByRole("link");
      expect(a).toHaveAttribute("href", s.url);
      expect(a).toHaveAttribute("target", "_blank");
      expect(a.getAttribute("rel")).toMatch(/noopener/);
    }
  });

  it("a high-school student's featured \"See the workday\" cards are only ones open to them (expectation audit H3-08)", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    const workday = () => screen.getByRole("region", { name: "See the workday" });
    expect(within(workday()).getAllByText(/Forage/).length).toBeGreaterThan(0); // no stage picked: everything
    fireEvent.click(screen.getByRole("button", { name: "In high school" }));
    // Forage and Parker Dewey are for college students (data/explore.json stages: early, later).
    expect(within(workday()).queryByText(/Forage/)).toBeNull();
    expect(within(workday()).queryByText(/Parker Dewey/)).toBeNull();
  });

  it("picking a stage shows where to start and only the links for that stage; nothing is saved", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    expect(screen.queryByText("Start here")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "In high school" }));
    expect(screen.getByRole("button", { name: "In high school" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Start here")).toBeInTheDocument();
    expect(screen.getByText("Start here").closest(".win")!.textContent).toMatch(/Take the BigFuture Career Quiz/);
    const plan = screen.getByRole("region", { name: "Six steps to a direction" });
    expect(within(plan).queryByText(/Rutgers/)).toBeNull();
    expect(within(plan).getByRole("link", { name: /CyberStart America/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Later in college, or changing course" }));
    expect(within(plan).getByRole("heading", { name: "Start from what you already like" })).toBeInTheDocument();
    expect(within(plan).getAllByText(/Not at Rutgers\?/).length).toBeGreaterThan(0);
    expect(localStorage.length).toBe(0);
  });

  it("rows in the longer list open to show what they focus on", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    const row = screen.getByRole("button", { name: /My Next Move/ });
    expect(row).toHaveAttribute("aria-expanded", "false");
    const li = row.closest("li")!;
    expect(within(li).queryByText(/Plain-language profiles of 900\+ careers/)).toBeNull();
    fireEvent.click(row);
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(within(li).getByText(/Plain-language profiles of 900\+ careers/)).toBeInTheDocument();
  });

  it("ticking a step counts it as done", () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    expect(screen.getByText("0 of 6 steps done")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByText("1 of 6 steps done")).toBeInTheDocument();
  });

  it("'Build my plan' goes to the first question", async () => {
    history.replaceState(null, "", "/#explore");
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /^Build my plan/ }));
    await settle();
    expect(window.location.hash).toBe("");
    expect(screen.queryByRole("heading", { level: 1, name: /Not sure yet/ })).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Intake progress" })).toBeInTheDocument();
  });
});
