import { expect, test } from "@playwright/test";

test("landing page, estimator SL-0001 live flow, and responsive screenshots", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sri Lankan paddy");
  await page.screenshot({ path: "e2e/screenshots/landing-desktop.png", fullPage: true });

  await page.getByRole("link", { name: /Start Estimating/i }).first().click();
  await expect(page).toHaveURL(/\/app\/estimate/);
  await page.getByRole("button", { name: /Estimate Topsoil Carbon/i }).click();
  await expect(page.getByText("3.187648%")).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: "e2e/screenshots/estimator-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({ path: "e2e/screenshots/landing-mobile.png", fullPage: true });
});
