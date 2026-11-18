import { expect, type Page } from "@playwright/test";

export const PASSWORD = "Semester2026";

/** Signs up a brand-new student (optionally picking a mood on the landing page first). */
export async function signUp(page: Page, options: { mood?: number; name?: string } = {}): Promise<string> {
  const email = `e2e.${Date.now()}.${Math.floor(Math.random() * 1e6)}@example.com`;
  if (options.mood) {
    await page.goto("/");
    await page.locator(`[role="radio"][data-value="${options.mood}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`/register\\?mood=${options.mood}`));
  } else {
    await page.goto("/register");
  }
  await page.getByLabel("Name").fill(options.name ?? "Test Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("I'm 18 or older.").check();
  await page.locator("#acceptTerms").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: "Latest check-ins" })).toBeVisible();
  return email;
}
