import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { resourceById } from "../data/resources.ts";
import { ResourceCard } from "./ResourceCard.tsx";
import { groupOf, type Tailored } from "./tailor.ts";

const card = (id: string, identity: string[] = [], forYou = false, state?: "broken") => {
  const found = resourceById.get(id)!;
  const r = state ? { ...found, verification: { ...found.verification, state } } : found;
  const t: Tailored = { resource: r, group: groupOf(r), forYou, goalIds: [], goals: [], fit: "plan", now: true, score: 0 };
  return render(<ResourceCard t={t} identity={identity} />);
};
const BROKEN = "This link failed when last checked. Search for the name to find the current page.";

describe("resource card", () => {
  it("says so when a link is marked broken, instead of showing it as if it works", () => {
    // The data may have no broken link at a given moment, so the test marks one itself.
    card("rutgers-ai-club", [], false, "broken");
    expect(screen.getByText(BROKEN)).toBeInTheDocument();
  });

  it("shows no such note for a working link", () => {
    const ok = [...resourceById.values()].find((r) => r.verification.state === "link-checked")!;
    card(ok.id);
    expect(screen.queryByText(BROKEN)).toBeNull();
  });

  it("labels another group's program 'check eligibility' for a student who answered, and not her own (engine 0.19.0)", () => {
    // AWIS for a first-generation student who didn't answer gender (a stated "Man" hides it: engine 0.23.0).
    const { unmount } = card("awis", ["first-generation"]);
    expect(screen.getByText(/Check eligibility\./)).toBeInTheDocument();
    unmount();
    card("awis", ["women"], true);
    expect(screen.queryByText(/Check eligibility\./)).toBeNull();
    expect(screen.getByText("For students like you")).toBeInTheDocument();
  });
});

describe("a broken Apply link (audit DM4)", () => {
  it("is not shown as a working button; the card says so and keeps Visit site", () => {
    const found = [...resourceById.values()].find((r) => r.applyUrl && r.applyUrl !== r.url)!;
    const r = { ...found, verification: { ...found.verification, state: "link-checked" as const, applyBroken: true as const } };
    render(<ResourceCard t={{ resource: r, group: groupOf(r), forYou: false, goalIds: [], goals: [], fit: "plan", now: true, score: 0 }} identity={[]} />);
    expect(screen.queryByRole("link", { name: /^Apply/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Visit site/ })).toBeInTheDocument();
    expect(screen.getByText(/The Apply link failed when last checked/)).toBeInTheDocument();
  });
});

describe("a status note on an active resource (audit DM1/DM3)", () => {
  it("is shown, so a student sees 'applications closed' before applying", () => {
    card("jpmorganchase-fellowship");
    expect(resourceById.get("jpmorganchase-fellowship")!.status).toBe("active");
    expect(screen.getByText(/applications are closed right now/)).toBeInTheDocument();
  });

  it("is shown for every active resource that has one, and nothing is shown for one without", () => {
    const withNote = [...resourceById.values()].filter((r) => r.status === "active" && r.statusNote);
    expect(withNote.length).toBeGreaterThan(0);
    for (const r of withNote) {
      const { unmount } = card(r.id);
      expect(screen.getByText(r.statusNote!)).toBeInTheDocument();
      unmount();
    }
    const plain = [...resourceById.values()].find((r) => r.status === "active" && !r.statusNote)!;
    const { container } = card(plain.id);
    expect(container.querySelectorAll(".notice")).toHaveLength(0);
  });
});
