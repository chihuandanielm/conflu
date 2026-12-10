import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { shareHash } from "./state/share.ts";
import { emptyAnswers, type Answers } from "./intake/model.ts";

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
