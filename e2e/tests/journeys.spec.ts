import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test.describe.configure({ mode: "serial" });

test("a new student picks a mood on the landing page, signs up, and the mood is logged", async ({ page }) => {
  await signUp(page, { mood: 4, name: "Kabir" });
  await expect(page.getByText(/1 mood and 0 check-ins so far/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Today: good/ })).toBeVisible();
});

test("the header's one-tap mood log updates the dashboard", async ({ page }) => {
  await signUp(page);
  await page.getByRole("button", { name: /Log mood/ }).click();
  await page.getByRole("dialog").locator('[role="radio"][data-value="5"]').click();
  await expect(page.getByText("Logged as")).toBeVisible();
  await expect(page.getByText(/1 mood and 0 check-ins so far/)).toBeVisible();
});

test("a check-in answered with number keys is scored on the server", async ({ page }) => {
  await signUp(page);
  await page.goto("/check-ins/who5");
  await page.getByRole("button", { name: "Begin" }).click();
  for (let i = 0; i < 5; i += 1) {
    await page.keyboard.press("1"); // "All of the time" = 5 points
    await page.waitForTimeout(400);
  }
  await page.getByRole("button", { name: "See my results" }).click();
  await expect(page).toHaveURL(/\/check-ins\/results\//);
  await expect(page.getByRole("img", { name: /Score 100 out of 100/ })).toBeVisible();
  await expect(page.getByText("Your well-being looks good")).toBeVisible();
});

test("mood journal: add, edit and delete an entry", async ({ page }) => {
  await signUp(page);
  await page.goto("/mood");
  await page.locator('form [role="radio"][data-value="2"]').click();
  await page.getByRole("button", { name: "Exams", exact: true }).click();
  await page.getByLabel(/Note/).fill("Lab viva tomorrow");
  await page.getByRole("button", { name: "Log mood" }).last().click();
  await expect(page.getByText("Lab viva tomorrow")).toBeVisible();

  await page.getByRole("button", { name: /Edit entry/ }).first().click();
  await page.locator('[aria-label="Edit mood"] [role="radio"][data-value="4"]').click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Entry updated")).toBeVisible();

  await page.getByRole("button", { name: /Delete entry/ }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete entry", exact: true }).click();
  await expect(page.getByText("Lab viva tomorrow")).toHaveCount(0);
});

test("the support plan autosaves and survives a reload", async ({ page }) => {
  await signUp(page);
  await page.goto("/support-plan");
  await page.locator("#add-warningSigns").fill("Skipping meals");
  await page.locator("#add-warningSigns").press("Enter");
  await page.locator("#contact-name").fill("Riya");
  await page.locator("#contact-phone").fill("+91 98765 43210");
  await page.locator("form:has(#contact-name)").getByRole("button", { name: "Add" }).click();
  await expect(page.getByText(/Saved today/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Skipping meals")).toBeVisible();
  await expect(page.getByRole("link", { name: "+91 98765 43210" })).toBeVisible();
});
