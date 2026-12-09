// Composant : FeatureForm (module 1 — saisie)
import { test, expect } from "@playwright/test";
import { FEATURE } from "./helpers.js";

test.describe("FeatureForm", () => {
  test.beforeEach(async ({ page }) => page.goto("/"));

  test("refuse une description vide (validation côté client, aucun appel API)", async ({ page }) => {
    let apiCalled = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/user-stories")) apiCalled = true;
    });
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("feature-error")).toContainText("au moins 10 caractères");
    expect(apiCalled).toBe(false);
  });

  test("refuse une description trop courte", async ({ page }) => {
    await page.getByTestId("feature-input").fill("Login");
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("feature-error")).toBeVisible();
  });

  test("met à jour le compteur de caractères", async ({ page }) => {
    await page.getByTestId("feature-input").fill("Bonjour");
    await expect(page.getByTestId("char-counter")).toHaveText("7 / 2000");
  });

  test("le bouton Exemple remplit le champ", async ({ page }) => {
    await page.getByRole("button", { name: "Exemple" }).click();
    await expect(page.getByTestId("feature-input")).toHaveValue(FEATURE);
  });

  test("envoie la description au backend et efface l'erreur", async ({ page }) => {
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("feature-error")).toBeVisible();

    const requestPromise = page.waitForRequest("**/api/user-stories");
    await page.getByTestId("feature-input").fill(FEATURE);
    await page.getByTestId("generate-button").click();
    const request = await requestPromise;

    expect(request.postDataJSON()).toEqual({ feature: FEATURE });
    await expect(page.getByTestId("feature-error")).toHaveCount(0);
  });
});
