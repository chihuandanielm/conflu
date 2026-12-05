import { expect, test } from "@playwright/test";

// The "Not sure yet?" page (docs/EXPLORE_DESIGN.md): reachable from the landing and its own #explore address, tailored
// by stage, with nothing sent off the site, and a one-to-two page PDF that downloads.
test("a student with no goal finds a direction, and downloads the plan", async ({ page }) => {
  const violations: string[] = [], offsite: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
  page.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && u.host !== "localhost:4321") offsite.push(r.url()); });

  await page.goto("/conflu/");
  await page.getByRole("button", { name: /^Find a direction/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Not sure yet\? Find a direction/ })).toBeVisible();
  await expect(page).toHaveURL(/#explore$/);

  await page.getByRole("button", { name: "In high school" }).click();
  await expect(page.getByText("Start here")).toBeVisible();
  const plan = page.getByRole("region", { name: "Six steps to a direction" });
  await expect(plan.getByRole("link", { name: /CyberStart America/ })).toBeVisible();
  await expect(plan.getByText(/Rutgers/)).toHaveCount(0);

  const row = page.getByRole("button", { name: /Roadtrip Nation/ });
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download my direction plan/ }).click()]);
  expect(download.suggestedFilename()).toMatch(/^direction-plan-hs-\d{4}-\d{2}-\d{2}\.pdf$/);

  // A shared link opens the page directly.
  await page.goto("/conflu/#explore");
  await expect(page.getByRole("heading", { level: 1, name: /Not sure yet/ })).toBeVisible();
  expect(violations).toEqual([]);
  expect(offsite).toEqual([]);
});
