// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LOGO, parseLogo } from "./logo.ts";

const svg = readFileSync(join(__dirname, "../brand/conflu-logo.svg"), "utf8");

describe("the PDFs' logo (owner, 2026-12-10: the new logo on both PDFs)", () => {
  it("is the site's logo file, shape for shape: the wordmark, the swash, the stream and the fish", () => {
    const shapes = (svg.match(/<(path|circle)\b/g) ?? []).length;
    expect(LOGO.shapes).toHaveLength(shapes);
    expect(LOGO.viewBox).toBe("-20 0 1940 1110");
    expect(LOGO.shapes.map((s) => s.fill ?? s.stroke)).toEqual(["#34302C", "#356B61", "#34302C", "#34302C", "#545684", "#545684", "#E8E3D7"]);
    expect(LOGO.shapes.filter((s) => s.transform).map((s) => s.transform)).toEqual(Array(3).fill("translate(871.3 903.7) rotate(-16.36)"));
    expect(LOGO.shapes[0]).toMatchObject({ kind: "path", fillRule: "evenodd" });
    expect(LOGO.shapes[6]).toMatchObject({ kind: "circle", cx: 156, cy: -31.2, r: 18.2 });
  });

  it("reads every path's outline exactly as written", () => {
    const ds = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
    expect(LOGO.shapes.filter((s) => s.kind === "path").map((s) => s.d)).toEqual(ds);
  });

  it("refuses a logo it can't draw, instead of drawing part of it", () => {
    expect(() => parseLogo('<svg viewBox="0 0 1 1"><rect x="0"/></svg>')).toThrow(/rect/);
  });
});
