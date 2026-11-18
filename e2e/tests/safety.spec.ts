import { expect, test } from "@playwright/test";
import { signUp } from "./helpers";

test("helplines are one tap away without an account", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Get help now|Help/ }).first().click();
  await expect(page).toHaveURL(/\/resources#helplines/);
  await expect(page.locator('a[href="tel:14416"]').first()).toBeVisible();
  await expect(page.locator('a[href="tel:112"]').first()).toBeVisible();
});

test("private pages send signed-out visitors to the login page", async ({ page }) => {
  for (const path of ["/dashboard", "/mood", "/support-plan", "/coping"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
  }
});

test("a crisis message gets helplines immediately, without an AI reply", async ({ page }) => {
  await signUp(page);
  await page.goto("/coping");
  await page.getByLabel("Your message").fill("I don't want to live anymore");
  await page.getByRole("button", { name: "Send" }).click();
  const card = page.getByRole("alert");
  await expect(card.getByText("You don't have to carry this alone")).toBeVisible();
  await expect(card.locator('a[href="tel:14416"]')).toBeVisible();
  await expect(page.getByText("General guidance, not medical advice.")).toHaveCount(0);
});

test("offline, the service worker still shows the helplines", async ({ page, context }) => {
  await page.goto("/");
  const registered = await page.evaluate(async () => {
    if (!("serviceWorker" in navigator)) return false;
    const ready = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))]);
    return Boolean(ready);
  });
  test.skip(!registered, "Service worker only registers in production builds");
  await page.reload();
  await context.setOffline(true);
  await page.goto("/insights");
  await expect(page.getByRole("heading", { name: "You're offline, but help isn't" })).toBeVisible();
  await expect(page.locator('a[href="tel:14416"]')).toBeVisible();
  await context.setOffline(false);
});
