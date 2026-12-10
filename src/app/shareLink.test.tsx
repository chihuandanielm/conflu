import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { shareHash } from "./state/share.ts";
import { emptyAnswers, type Answers } from "./intake/model.ts";
import { createSaved, persist, PLAN_KEY } from "./state/plan.ts";

const full: Answers = { ...emptyAnswers(), status: "college-student", school: "rutgers-nb", majorId: "computer-science", year: 2, semester: 1, yearTerm: "2F",
  enrollment: "full-time", trackId: "software-engineering", horizon: "graduation", summer: "full" };
const open = (hash: string) => { window.history.replaceState(null, "", "/" + hash); return render(<App />); };

// Audit jkno-09: a share link cut off in a message used to open the home page with no word that it failed.
describe("opening a share link", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });
  afterEach(() => { window.history.replaceState(null, "", "/"); });

  it("says so when a plan link can't be read, and clears it from the address bar", () => {
    open(shareHash(full).slice(0, -12));
    expect(screen.getByRole("status")).toHaveTextContent("This plan link didn't open");
    expect(window.location.hash).toBe("");
  });

  it("says nothing on a plain visit or when the link works", () => {
    const { unmount } = open("");
    expect(screen.queryByText(/This plan link didn't open/)).toBeNull();
    unmount();
    open(shareHash(full));
    expect(screen.queryByText(/This plan link didn't open/)).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Check your answers");
  });
});

// Fix-checker on jkno-02: another tab's Start over used to leave this tab's results blank.
describe("another tab starts over", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia; });

  it("takes this tab back to the landing instead of a blank page", async () => {
    persist(createSaved(full, "2026-10-21"));
    open("");
    fireEvent.click(screen.getAllByRole("button", { name: /^Continue your plan/ })[0]);
    await screen.findByRole("tab", { name: /Plan/ });
    act(() => { localStorage.removeItem(PLAN_KEY); window.dispatchEvent(new StorageEvent("storage", { key: PLAN_KEY })); });
    // Screens fade, so wait for the landing.
    expect(await screen.findByRole("heading", { level: 1, name: "You know your goal, see how to get there." }, { timeout: 3000 })).toBeInTheDocument();
  });
});

// Audit jkno-08: the questions keep one history entry so browser Back steps back through them. Once the plan is built,
// that entry is still on top, so Back from the plan goes to the landing (which offers "Continue your plan") rather
// than doing nothing.
describe("browser Back after the questions", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia; });
  afterEach(() => { window.history.replaceState(null, "", "/"); });

  it("goes from the plan to the landing", async () => {
    open(shareHash(full));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Check your answers");
    expect(window.history.state).toMatchObject({ conflu: "questions" });
    fireEvent.click(screen.getByRole("button", { name: "Build my plan" }));
    await screen.findByRole("tab", { name: /Plan/ }, { timeout: 3000 });
    act(() => { window.history.replaceState(null, "", "/"); window.dispatchEvent(new PopStateEvent("popstate", { state: null })); });
    expect(await screen.findByRole("heading", { level: 1, name: "You know your goal, see how to get there." }, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Continue your plan/ }).length).toBeGreaterThan(0);
  });
});
