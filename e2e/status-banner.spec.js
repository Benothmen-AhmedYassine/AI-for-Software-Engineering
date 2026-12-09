// Composant : StatusBanner (chargement, erreurs, source du résultat)
import { test, expect } from "@playwright/test";
import { generateStories, FEATURE, MOCK_AI_STORIES } from "./helpers.js";

test.describe("StatusBanner", () => {
  test("indique le mode local (fallback) et l'avertissement", async ({ page }) => {
    await page.goto("/");
    await generateStories(page);
    await expect(page.getByTestId("source-badge")).toHaveText("Mode local (fallback)");
    await expect(page.getByTestId("status-warning")).toContainText("AI_MODE=fallback");
    await expect(page.getByTestId("status-source")).toContainText("Relisez toujours le résultat");
  });

  test("indique une réponse générée par l'IA Claude", async ({ page }) => {
    await page.route("**/api/user-stories", (route) => route.fulfill({ json: MOCK_AI_STORIES }));
    await page.goto("/");
    await generateStories(page);
    await expect(page.getByTestId("source-badge")).toHaveText("Généré par l'IA (Claude)");
  });

  test("affiche le nom du modèle utilisé (ex. modèle gratuit OpenRouter)", async ({ page }) => {
    const json = { ...MOCK_AI_STORIES, model: "meta/muse-ember-1.1:free" };
    await page.route("**/api/user-stories", (route) => route.fulfill({ json }));
    await page.goto("/");
    await generateStories(page);
    await expect(page.getByTestId("source-badge")).toHaveText("Généré par l'IA (meta/muse-ember-1.1:free)");
  });

  test("affiche le chargement et désactive les boutons pendant l'appel", async ({ page }) => {
    let release;
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/api/user-stories", async (route) => {
      await gate;
      await route.fulfill({ json: MOCK_AI_STORIES });
    });
    await page.goto("/");
    await page.getByTestId("feature-input").fill(FEATURE);
    await page.getByTestId("generate-button").click();

    await expect(page.getByTestId("status-loading")).toHaveText("L'IA réfléchit…");
    await expect(page.getByTestId("generate-button")).toBeDisabled();

    release();
    await expect(page.getByTestId("status-loading")).toHaveCount(0);
    await expect(page.getByTestId("generate-button")).toBeEnabled();
  });

  test("affiche l'erreur de validation renvoyée par le serveur (400)", async ({ page }) => {
    await page.route("**/api/user-stories", (route) =>
      route.fulfill({ status: 400, json: { error: "Le champ « fonctionnalité » est obligatoire." } }),
    );
    await page.goto("/");
    await page.getByTestId("feature-input").fill(FEATURE);
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("status-error")).toHaveText("Le champ « fonctionnalité » est obligatoire.");
  });

  test("affiche un message clair si le serveur est injoignable", async ({ page }) => {
    await page.route("**/api/user-stories", (route) => route.abort("connectionrefused"));
    await page.goto("/");
    await page.getByTestId("feature-input").fill(FEATURE);
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("status-error")).toContainText("Serveur injoignable");
    await expect(page.getByTestId("story-list")).toHaveCount(0);
  });

  test("affiche une erreur générique si le serveur répond 500", async ({ page }) => {
    await page.route("**/api/user-stories", (route) => route.fulfill({ status: 500, body: "boom" }));
    await page.goto("/");
    await page.getByTestId("feature-input").fill(FEATURE);
    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("status-error")).toHaveText("Erreur du serveur (500).");
  });
});
