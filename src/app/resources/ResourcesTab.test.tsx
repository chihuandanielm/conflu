import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildPlan } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import { dataset } from "../data/dataset.ts";
import { ResourcesTab } from "./ResourcesTab.tsx";

const base: PlanInput = { status: "college-student", majorId: "computer-science", year: 2, trackId: "software-engineering",
  horizon: "graduation", today: "2026-11-15", weeklyHours: 10, location: "nj", school: "rutgers-nb" };
const count = (b: HTMLElement) => Number(/(\d+)$/.exec(b.textContent!)![1]);

// Audit 2026-12-07: no filter button, "For students like me" included, leads to an empty list.
describe("Resources tab filters", () => {
  it("counts 'For students like me' and can't be pressed when it would show nothing", () => {
    for (const identity of [["veteran"], ["first-generation"], ["women"]]) {
      const input = { ...base, identity };
      render(<ResourcesTab plan={buildPlan(input, dataset)} input={input} />);
      const b = within(screen.getByRole("group", { name: "You" })).getByRole("button", { name: /^For students like me \d+$/ });
      if (count(b) === 0) expect(b).toBeDisabled();
      else { expect(b).toBeEnabled(); fireEvent.click(b); expect(screen.queryByText(/^Nothing matches/)).toBeNull(); }
      document.body.innerHTML = "";
    }
  });

  it("every enabled button in every row shows a non-empty list when pressed", () => {
    render(<ResourcesTab plan={buildPlan(base, dataset)} input={base} />);
    for (const row of ["When", "Type", "Where", "Pay"]) {
      for (const b of within(screen.getByRole("group", { name: row })).getAllByRole("button")) {
        if (b.hasAttribute("disabled")) { expect(count(b)).toBe(0); continue; }
        fireEvent.click(b);
        expect(screen.queryByText(/^Nothing matches/), `${row}: ${b.textContent}`).toBeNull();
      }
    }
  });
});
