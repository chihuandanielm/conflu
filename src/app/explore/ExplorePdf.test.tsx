// @vitest-environment node
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { registerFonts } from "../pdf/RoadmapPdf.tsx";
import { ExplorePdf } from "./ExplorePdf.tsx";
import { explorePdfName } from "./download.ts";

const fonts = { regular: "public/fonts/quantico-400.ttf", bold: "public/fonts/quantico-700.ttf", mono: "public/fonts/ibm-plex-mono-400.ttf",
  display: "public/fonts/barlow-semi-condensed-600.ttf", displayBold: "public/fonts/barlow-semi-condensed-700.ttf" };
const pdftotext = (() => { try { execFileSync("pdftotext", ["-v"], { stdio: "ignore" }); return true; } catch { return false; } })();

describe("My direction plan (PDF)", () => {
  it("names the file by stage and date", () => {
    expect(explorePdfName("hs", "2026-12-05")).toBe("direction-plan-hs-2026-12-05.pdf");
    expect(explorePdfName(null, "2026-12-05")).toBe("direction-plan-2026-12-05.pdf");
  });

  for (const stage of [null, "hs", "early", "later"] as const) {
    it.skipIf(!pdftotext)(`fits on one or two pages, with the steps and the shortlist (${stage ?? "no stage"})`, async () => {
      registerFonts(fonts);
      const buf = await renderToBuffer(<ExplorePdf stage={stage} date="2026-12-05" version="test" />);
      const pages = Number(execFileSync("pdfinfo", ["-"], { input: buf }).toString().match(/Pages:\s+(\d+)/)![1]);
      expect(pages).toBeGreaterThanOrEqual(1);
      expect(pages).toBeLessThanOrEqual(2);
      const text = execFileSync("pdftotext", ["-layout", "-", "-"], { input: buf }).toString();
      for (const t of ["My direction plan", "Start here", "Done when", "My shortlist", "heading toward"]) expect(text).toContain(t);
      if (stage === "hs") { expect(text).not.toMatch(/Rutgers/); expect(text).toContain("CyberStart America"); }
      if (stage === "early") expect(text).toMatch(/CPT or OPT/);
    }, 30_000);
  }
});
