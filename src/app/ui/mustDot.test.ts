import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Audit UA5, owner's call: a must-do dot is charcoal everywhere (the map and PDF draw it in the structure colour,
// --blue, which is the same warm charcoal as ink). The list rows drew it violet.
const css = readFileSync(join(__dirname, "..", "styles.css"), "utf8");

describe("the must-do dot", () => {
  it("is charcoal in the lists, as on the map and in the PDF", () => {
    const rule = css.match(/\.dot--must\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toMatch(/background:\s*var\(--blue\)/);
    expect(rule).toMatch(/border-color:\s*var\(--blue\)/);
    expect(rule).not.toMatch(/violet/);
  });
});
