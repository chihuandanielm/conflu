// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { renderToBuffer } from "@react-pdf/renderer";
import { buildPlan } from "../../engine/engine.ts";
import type { PlanInput } from "../../engine/types.ts";
import { dataset } from "../data/dataset.ts";
import { tailoredResources } from "../resources/tailor.ts";
import { pdfFileName } from "./download.ts";
import { doNow } from "../results/order.ts";
import { howTo, type StepProgress } from "../state/steps.ts";
import { RoadmapPdf, registerFonts, urlBreaks } from "./RoadmapPdf.tsx";

const input: PlanInput = { status: "college-student", majorId: "computer-science", year: 2, trackId: "software-engineering",
  horizon: "graduation", today: "2026-11-15", weeklyHours: 10 };

/** Page 1 rasterized (pdftoppm, 96 dpi), counting pixels near the logo's violet and verdigris in its top sixth. */
function topColours(buf: Buffer): { violet: number; green: number } {
  const dir = mkdtempSync(join(tmpdir(), "pdf-top-")), pdf = join(dir, "p.pdf");
  writeFileSync(pdf, buf);
  const ppm = execFileSync("pdftoppm", ["-f", "1", "-l", "1", "-r", "96", pdf], { maxBuffer: 64 * 1024 * 1024 });
  const [, w, h] = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 40).toString("latin1"))!.map(Number) as number[];
  const start = ppm.length - w * h * 3;
  const near = (i: number, [r, g, b]: number[]) => Math.abs(ppm[i] - r) + Math.abs(ppm[i + 1] - g) + Math.abs(ppm[i + 2] - b) < 60;
  let violet = 0, green = 0;
  for (let y = 0; y < Math.floor(h / 6); y++) for (let x = 0; x < w; x++) {
    const i = start + (y * w + x) * 3;
    if (near(i, [0x54, 0x56, 0x84])) violet++;
    if (near(i, [0x35, 0x6b, 0x61])) green++;
  }
  return { violet, green };
}

const hasPdftotext = (() => { try { execFileSync("pdftotext", ["-v"], { stdio: "ignore" }); return true; } catch { return false; } })();

describe("PDF", () => {
  it("names the file career-roadmap-{track}-{date}.pdf", () => {
    expect(pdfFileName("software-engineering", "2026-11-15")).toBe("career-roadmap-software-engineering-2026-11-15.pdf");
  });

  it("lets long URLs wrap at slashes without changing them", () => {
    const url = "https://www.opm.gov/policy-data-oversight/hiring-information/students-recent-graduates/";
    expect(urlBreaks(url).join("")).toBe(url);
    expect(urlBreaks(url)).toContain("");
    expect(urlBreaks("internship")).toEqual(["internship"]);
  });

  const fonts = { regular: "public/fonts/quantico-400.ttf", bold: "public/fonts/quantico-700.ttf", mono: "public/fonts/ibm-plex-mono-400.ttf",
    display: "public/fonts/barlow-semi-condensed-600.ttf", displayBold: "public/fonts/barlow-semi-condensed-700.ttf" };
  const render = async (inp: PlanInput, campus = "Rutgers–Newark", brokenIds: string[] = [], progress?: StepProgress) => {
    registerFonts(fonts);
    const plan = buildPlan(inp, dataset);
    const resources = tailoredResources(plan, inp).map((t) => brokenIds.includes(t.resource.id)
      ? { ...t, resource: { ...t.resource, verification: { ...t.resource.verification, state: "broken" as const } } } : t);
    const buf = await renderToBuffer(<RoadmapPdf plan={plan} input={inp} date="2026-11-15" resources={resources} progress={progress}
      summary={{ track: "Software engineering", trackId: inp.trackId, campus, major: "Computer Science", year: inp.year, horizon: "By graduation", hours: inp.weeklyHours ?? 5, have: ["I have a resume"] }} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    return { plan, buf };
  };
  const text = (buf: Buffer, page?: number) => {
    const dir = mkdtempSync(join(tmpdir(), "pdf-")); const f = join(dir, "r.pdf"); writeFileSync(f, buf);
    return execFileSync("pdftotext", [...(page ? ["-f", String(page), "-l", String(page)] : []), "-layout", f, "-"]).toString();
  };

  it("renders the roadmap as real text: page 1 is the map, then every section, the semesters, and the resources", async () => {
    const { buf } = await render(input);
    if (!hasPdftotext) return; // text checks need poppler; CI images usually have it
    const all = text(buf);
    for (const str of ["Your plan", "What you have", "What you need", "Do this now", "This semester", "Done when:",
      "When you have more time", "Habits to keep", "Later semesters", "Where to start", "All resources", "Rutgers–Newark", "a general trajectory, not a blueprint", "page 1 of", "studentaid.gov"]) {
      expect(all, str).toContain(str);
    }
    expect(all).not.toMatch(/\/-\n/); // no hyphen inserted into wrapped URLs
    // Page 1 alone tells a student where they are going and in what order: the map, and nothing from page 2.
    const one = text(buf, 1);
    expect(one).toContain("You are here");
    expect(one).toContain("Land your first role in software engineering");
    expect(one).toMatch(/Year 2 · Fall/);
    expect(one).not.toContain("What you have");
  }, 60_000);

  it("notes a resource whose link is marked broken, instead of printing it as if it works", async () => {
    // The data may have no broken link at a given moment, so the test marks one the plan lists.
    const ai: PlanInput = { ...input, trackId: "ai-ml-engineering", school: "rutgers-nb" };
    const { plan, buf } = await render(ai, "New Brunswick", ["rutgers-ai-club"]);
    expect(tailoredResources(plan, ai).some((t) => t.resource.id === "rutgers-ai-club"), "this plan lists the club").toBe(true);
    if (!hasPdftotext) return;
    const all = text(buf).replace(/\s+/g, " ");
    // Every box for a broken link carries the note: the one the test marks, plus any the live link check marked.
    const brokenNow = tailoredResources(plan, ai).filter((t) => t.resource.id === "rutgers-ai-club" || t.resource.verification.state === "broken").length;
    expect(all.split("This link failed when last").length - 1).toBe(brokenNow);
    // Audit D3: the semesters' step lines name the same resource with a short mark, not as a working link.
    expect(plan.terms.slice(0, 2).some((t) => t.items.some((i) => i.resources.slice(0, 3).some((r) => r.id === "rutgers-ai-club"))), "a step line names the club").toBe(true);
    expect(all).toMatch(/Rutgers Artificial Intelligence Club \(RUAI\) \(link failed\)/);
  }, 60_000);

  it("puts the same step in \"Do this now\" as the results page: a must-do first, then the next step not yet checked", async () => {
    // Audit UI2: the PDF printed step 1 of the first goal in work order, even when the page showed a must-do or step 1 was checked.
    const plan = buildPlan(input, dataset);
    const first = doNow(plan.terms[0], {}, plan.edges)!;
    const progress: StepProgress = { [first.it.goalId]: [first.step.n - 1] };
    const after = doNow(plan.terms[0], progress, plan.edges)!;
    expect(after.step.text, "checking the step moves it on").not.toBe(first.step.text);
    const { buf } = await render(input, "Rutgers–Newark", [], progress);
    if (!hasPdftotext) return;
    const one = text(buf).replace(/\s+/g, " ");
    const box = one.slice(one.indexOf("Do this now"), one.indexOf("Do this now") + 400);
    expect(box).toContain(after.step.text.replace(/\s+/g, " ").slice(0, 40));
    expect(box).toContain(after.it.title.slice(0, 30));
    expect(howTo(after.it).steps.length).toBeGreaterThan(0);
  }, 60_000);

  it("keeps the core (map, where you stand, the semesters, and the resources to start with) within 10 pages", async () => {
    // Engine 0.9.0: the draft map (more options) too; its options are listed briefly, so the core still fits.
    for (const inp of [input, { ...input, year: 1 as const, semester: 1 as const, weeklyHours: 15 }, { ...input, draft: true }, { ...input, year: 1 as const, semester: 1 as const, weeklyHours: 15, draft: true }]) {
      const { buf } = await render(inp);
      if (!hasPdftotext) return;
      const pages = Number(execFileSync("pdfinfo", ["-"], { input: buf }).toString().match(/Pages:\s+(\d+)/)![1]);
      const pageOf = (str: string) => { for (let n = 1; n <= pages; n++) if (text(buf, n).includes(str)) return n; return -1; };
      const start = pageOf("Where to start"), appendix = pageOf("All resources");
      expect(start, "Where to start").toBeGreaterThan(1);
      expect(start, "Where to start").toBeLessThanOrEqual(10);
      // The appendix starts on a fresh page right after the core, so the core is everything before it.
      expect(appendix - 1, "core pages").toBeLessThanOrEqual(10);
      expect(text(buf, appendix - 1)).not.toContain("All resources");
      if (inp.draft) { const all = text(buf); expect(all).toContain("Your draft plan"); expect(all).toContain("more options on your draft map"); }
    }
  }, 480_000);

  it("fits the longest plan's map on page 1 (trimmed, with counts) and draws the shortest in full", async () => {
    const long = await render({ ...input, year: 1, semester: 1, weeklyHours: 15 });
    const short = await render({ ...input, majorId: "political-science", trackId: "law-school", year: 4, semester: 2, horizon: "6mo", weeklyHours: 5 });
    if (!hasPdftotext) return;
    const one = text(long.buf, 1);
    expect(one).toMatch(/more in the list/); // too many goals for one page: the fullest semesters say what they left out
    expect(one).not.toContain("What you have");
    const sOne = text(short.buf, 1);
    expect(sOne).not.toMatch(/more in the list/);
    for (const it of short.plan.terms.flatMap((t) => t.items)) expect(sOne.replace(/\s+/g, " ")).toContain(it.title.slice(0, 20));
  }, 120_000);

  it.skipIf(!hasPdftotext)("opens on a centered conflu masthead, not an ASCII banner", async () => {
    const { buf } = await render(input, "Rutgers–New Brunswick");
    if (process.env.PDF_PREVIEW) writeFileSync(process.env.PDF_PREVIEW, buf);
    const first = text(buf, 1);
    const head = first.split("\n").filter((l) => l.trim()).slice(0, 4).map((l) => l.trim());
    // The logo is drawn, not typed (owner, 2026-12-10: the new logo), so the first words are the line under it.
    expect(head[0]).toBe("career pathway mapper");
    expect(first).not.toMatch(/^\s*conflu\s*$/m);
    // The new logo's violet fish and verdigris swash are drawn at the top of page 1 (the old mark had neither violet nor a swash).
    const top = topColours(buf);
    expect(top.violet, "violet fish").toBeGreaterThan(20);
    expect(top.green, "verdigris swash and ring").toBeGreaterThan(5);
    expect(first).not.toMatch(/[\\/:#*+~]{6,}/); // no runs of river glyphs
  }, 60_000); // a full render, like the tests above; on a busy CI runner it can take over the 5 s default
});
