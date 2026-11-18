import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signUp } from "./helpers";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} element(s), e.g. ${v.nodes[0]?.target.join(" ")}`);
  expect(summary, `${label} should have no WCAG 2.2 AA violations`).toEqual([]);
}

test("public pages meet WCAG 2.2 AA (axe) @mobile", async ({ page }) => {
  for (const path of ["/", "/login", "/register", "/insights", "/resources"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNoViolations(page, path);
  }
});

test("signed-in pages meet WCAG 2.2 AA (axe) @mobile", async ({ page }) => {
  await signUp(page);
  await page.waitForLoadState("networkidle");
  await expectNoViolations(page, "/dashboard");
  for (const path of ["/check-ins", "/mood", "/coping", "/support-plan", "/settings", "/feedback"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNoViolations(page, path);
  }
  await page.goto("/check-ins/pss10");
  await page.getByRole("button", { name: "Begin" }).click();
  await expectNoViolations(page, "check-in question");
});
