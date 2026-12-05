import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// design/DESIGN.md §9: "Targets are at least 48px tall (42px for the secondary buttons in the results header)", and §7.4b
// lets a resource box's links be 42px outline buttons. This scan keeps every other button, select, input and summary at
// 48px (min-h-12) and the drawer's progress fill off `width` (motion moves transform and opacity only).
const root = join(__dirname, "..");
const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.tsx$/.test(f) && !/\.test\./.test(f) ? [p] : [];
});
const lines = files(root).flatMap((f) => readFileSync(f, "utf8").split("\n").map((text, i) => ({ at: `${relative(root, f)}:${i + 1}`, text })));

// The places allowed a 42px button: the results header's PDF / Share / Edit answers row, and a resource box's links.
const ALLOWED_42 = [/^results\/ResultsPage\.tsx:.*(downloadPdf|share\(\)|>Edit answers<)/, /^resources\/ResourceCard\.tsx:.*<a key=\{l\.label\}/];

describe("tap targets (design/DESIGN.md §9)", () => {
  it("uses the 42px small button only in the results header and in a resource box", () => {
    const small = lines.filter((l) => /btn--small|<Button[^>]*\bsmall\b/.test(l.text) && !/^ui\/Button\.tsx/.test(l.at));
    expect(small.filter((l) => !ALLOWED_42.some((r) => r.test(`${l.at}:${l.text}`))).map((l) => l.at)).toEqual([]);
  });

  it("has no control set under 48px tall", () => {
    const under = lines.filter((l) => /\bmin-h-(8|9|10|11)\b|min-h-\[(3\d|4[0-7])px\]/.test(l.text));
    expect(under.map((l) => l.at)).toEqual([]);
  });

  it("gives the edit list's goal names a hit area at least 48px tall", () => {
    const edit = lines.find((l) => l.at.startsWith("results/EditMap.tsx") && /onClick=\{onOpen\}/.test(l.text));
    expect(edit?.text).toMatch(/after:-inset-y-3\.5/);
  });

  it("gives the map's goal names a hit area at least 48px tall (they draw about 41px)", () => {
    const map = lines.find((l) => l.at.startsWith("map/ConfluenceMap.tsx") && /<button type="button" onClick=\{\(\) => onOpen\(l\.id\)\}/.test(l.text));
    expect(map?.text).toMatch(/after:-inset-y-1\b/);
  });

  it("fills the drawer's progress bar with transform, not width", () => {
    expect(lines.filter((l) => /transition-\[width\]/.test(l.text)).map((l) => l.at)).toEqual([]);
  });
});
