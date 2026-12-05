import { describe, expect, it } from "vitest";
import { COPY } from "./copy.ts";

// Audit P01: a gender or identity answer that matches a goal's programs gives that goal the eligibility bonus
// (ALGORITHM.md §6, eligibilityBoost), so it can be planned sooner. The intake must say so, not "only used to show programs".
describe("gender and identity wording", () => {
  it("says the answer can move goals with matching programs earlier", () => {
    for (const id of ["gender", "identity"] as const) {
      const text = `${COPY[id].help ?? ""} ${COPY[id].why ?? ""}`;
      expect(text).not.toMatch(/\bonly (used to show|add)\b/i);
      expect(text).toMatch(/sooner/);
    }
  });
});
