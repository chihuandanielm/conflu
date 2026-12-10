// WCAG 2.2 2.4.11 Focus Not Obscured (audit 2026-12-09 jkno-03): the results page's tabs stick to the top of the
// window (ResultsPage.tsx, min-h-12 plus a 1.5px rule). When focus moves backwards, the browser scrolls the focused
// control just into view at the top, under the bar, unless the page reserves that space with scroll-padding-top.
// Checked in a browser too: Shift+Tab through Courses at 390px left 10 tick boxes entirely under the bar.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(__dirname, "styles.css"), "utf8");

describe("a focused control never hides under the sticky tabs", () => {
  it("the page keeps room above it for the tab bar", () => {
    const html = [...css.matchAll(/(^|\n)html\s*\{([^}]*)\}/g)].map((m) => m[2]).join(";");
    const pad = html.match(/scroll-padding-top:\s*([\d.]+)(rem|px)/);
    expect(pad, "html sets scroll-padding-top").not.toBeNull();
    const px = Number(pad![1]) * (pad![2] === "rem" ? 16 : 1);
    expect(px).toBeGreaterThanOrEqual(48 + 1.5 + 8); // the bar, its rule, and a little air
  });
});
