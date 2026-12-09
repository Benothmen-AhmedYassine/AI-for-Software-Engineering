// Parcours complet utilisateur (module 1 → module 2), avec captures d'écran pour le rapport.
import { test, expect } from "@playwright/test";
import { FEATURE } from "./helpers.js";

const SHOTS = "docs/screenshots";

test("parcours complet : fonctionnalité → user stories → tâches", async ({ page }) => {
  await page.goto("/");

  await page.getByTestId("feature-input").fill(FEATURE);
  await page.getByTestId("generate-button").click();
  await expect(page.getByTestId("story-card")).toHaveCount(3);
  await page.screenshot({ path: `${SHOTS}/2-user-stories.png`, fullPage: true });

  await page.getByTestId("breakdown-button").first().click();
  await expect(page.getByTestId("task-breakdown")).toBeVisible();
  await page.getByTestId("task-breakdown").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/3-taches.png`, fullPage: true });

  await page.getByTestId("feature-input").fill("Login");
  await page.getByTestId("generate-button").click();
  await expect(page.getByTestId("feature-error")).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/4-validation.png` });
});
