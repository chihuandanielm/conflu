import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { resourceById } from "../data/resources.ts";
import { ResourceCard } from "./ResourceCard.tsx";
import { groupOf, type Tailored } from "./tailor.ts";

const card = (id: string, identity: string[] = [], forYou = false, state?: "broken") => {
  const found = resourceById.get(id)!;
  const r = state ? { ...found, verification: { ...found.verification, state } } : found;
  const t: Tailored = { resource: r, group: groupOf(r), forYou, goalIds: [], goals: [], score: 0 };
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
    const { unmount } = card("aamn", ["women"]);
    expect(screen.getByText(/Check eligibility\./)).toBeInTheDocument();
    unmount();
    card("aamn", ["men"], true);
    expect(screen.queryByText(/Check eligibility\./)).toBeNull();
    expect(screen.getByText("For students like you")).toBeInTheDocument();
  });
});

describe("a broken Apply link (audit DM4)", () => {
  it("is not shown as a working button; the card says so and keeps Visit site", () => {
    const found = [...resourceById.values()].find((r) => r.applyUrl && r.applyUrl !== r.url)!;
    const r = { ...found, verification: { ...found.verification, state: "link-checked" as const, applyBroken: true as const } };
    render(<ResourceCard t={{ resource: r, group: groupOf(r), forYou: false, goalIds: [], goals: [], score: 0 }} identity={[]} />);
    expect(screen.queryByRole("link", { name: /^Apply/ })).toBeNull();
    expect(screen.getByRole("link", { name: /^Visit site/ })).toBeInTheDocument();
    expect(screen.getByText(/The Apply link failed when last checked/)).toBeInTheDocument();
  });
});
