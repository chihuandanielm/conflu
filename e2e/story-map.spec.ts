import { expect, test, type Page } from "@playwright/test";

// The landing story's map step (src/app/landing/story/Story.tsx, MapScene): the drafting corners frame the goal's name
// with the name centred between them, and no corner sits on the streams where they meet. Checked once the web fonts
// have loaded, since a frame measured with the fallback font lands off-centre on a phone.
async function frame(page: Page) {
  await page.goto("/conflu/");
  const map = page.locator(".story-map");
  await map.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const corners = map.locator("[data-goal-corners]");
  await expect(corners).toBeAttached();
  await page.waitForTimeout(400); // a re-measure after the fonts settle
  return map.evaluate((root) => {
    const c = root.querySelector<HTMLElement>("[data-goal-corners] > [aria-hidden]")!.getBoundingClientRect();
    const svg = root.querySelector("svg")!;
    const words = [...svg.querySelectorAll<SVGTextElement>(':scope > text[font-weight="700"]')].map((t) => t.getBoundingClientRect());
    const text = { l: Math.min(...words.map((r) => r.left)), r: Math.max(...words.map((r) => r.right)), t: Math.min(...words.map((r) => r.top)), b: Math.max(...words.map((r) => r.bottom)) };
    // Every point of the map's strokes at the frame's height, left of the name: the streams (sampled along their length,
    // in page pixels), the river's mouth and the goal's dot.
    const m = svg.getScreenCTM()!;
    let edge = -Infinity;
    for (const e of svg.querySelectorAll<SVGGraphicsElement>(":scope > path, :scope > line, :scope > circle")) {
      if (e instanceof SVGPathElement) {
        const n = e.getTotalLength();
        for (let i = 0; i <= 200; i++) {
          const p = e.getPointAtLength((n * i) / 200).matrixTransform(m);
          if (p.y >= c.top && p.y <= c.bottom && p.x < text.l) edge = Math.max(edge, p.x);
        }
      } else {
        const r = e.getBoundingClientRect();
        if (r.bottom > c.top && r.top < c.bottom && r.left < text.l) edge = Math.max(edge, r.right);
      }
    }
    return { gaps: { l: text.l - c.left, r: c.right - text.r, t: text.t - c.top, b: c.bottom - text.b }, clear: c.left - edge };
  });
}

for (const [name, size] of [["small phone", { width: 360, height: 780 }], ["iPhone Pro", { width: 402, height: 874 }], ["large phone", { width: 430, height: 932 }], ["tablet", { width: 768, height: 1024 }], ["desktop", { width: 1280, height: 900 }]] as const) {
  test(`the map step's corners frame the goal, centred and clear of the streams (${name})`, async ({ browser }) => {
    const page = await browser.newPage({ viewport: size, reducedMotion: "reduce" });
    const { gaps, clear } = await frame(page);
    expect(Math.abs(gaps.l - gaps.r), JSON.stringify(gaps)).toBeLessThanOrEqual(3);
    expect(Math.abs(gaps.t - gaps.b), JSON.stringify(gaps)).toBeLessThanOrEqual(3);
    expect(Math.min(gaps.l, gaps.r, gaps.t, gaps.b), JSON.stringify(gaps)).toBeGreaterThanOrEqual(6);
    expect(clear, "space between the left corner and the streams").toBeGreaterThanOrEqual(8);
    await page.close();
  });
}
