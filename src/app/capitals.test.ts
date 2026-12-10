// Names keep their capitals (owner, 2026-12-10; design/DESIGN.md "Capitals"): nothing a student reads is lowercased for
// style. Before, campus names read "rutgers–new brunswick" on the results page, the cards and the PDF.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(tsx?|css)$/.test(f) && !/\.test\./.test(f) ? [p] : [];
});
const source = files(__dirname).map((p) => ({ p, s: readFileSync(p, "utf8") }));

describe("capitals", () => {
  it("scans the app", () => { expect(source.length).toBeGreaterThan(50); });

  it("no CSS or class lowercases text", () => {
    const bad = source.filter(({ s }) => /text-transform:\s*lowercase|(?<![\w-])lowercase(?![\w-])/.test(s.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")));
    expect(bad.map((b) => b.p)).toEqual([]);
  });

  it("toLowerCase() is used only to compare or search, or inside midSentence()", () => {
    const allowed = /intake\/model\.ts|MajorPicker\.tsx|GoalDrawer\.tsx|resources\/format\.ts/;
    const bad = source.filter(({ p, s }) => /\.toLowerCase\(\)/.test(s) && !allowed.test(p));
    expect(bad.map((b) => b.p)).toEqual([]);
  });
});
