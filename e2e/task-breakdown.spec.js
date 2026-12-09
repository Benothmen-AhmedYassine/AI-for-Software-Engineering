// Composant : TaskBreakdown (module 2)
import { test, expect } from "@playwright/test";
import { generateStories, MOCK_AI_STORIES, MOCK_AI_TASKS } from "./helpers.js";

test.describe("TaskBreakdown", () => {
  test("découpe la story choisie en tâches et calcule le total", async ({ page }) => {
    await page.goto("/");
    await generateStories(page);

    const secondCard = page.getByTestId("story-card").nth(1);
    const requestPromise = page.waitForRequest("**/api/tasks");
    await secondCard.getByTestId("breakdown-button").click();
    const request = await requestPromise;
    expect(request.postDataJSON().userStory).toMatch(/^En tant que .+, je veux .+, afin de .+\.$/);

    const breakdown = page.getByTestId("task-breakdown");
    await expect(breakdown).toBeVisible();
    await expect(secondCard).toHaveClass(/selected/);

    const rows = breakdown.getByTestId("task-row");
    await expect(rows).not.toHaveCount(0);
    await expect(breakdown).toContainText("Test"); // au moins une tâche de test

    // Le total affiché = somme des estimations des lignes.
    const hours = await rows.locator("td:last-child").allTextContents();
    const sum = hours.reduce((s, h) => s + parseFloat(h), 0);
    await expect(breakdown.getByTestId("total-hours")).toHaveText(`${sum} h`);
  });

  test("affiche les tâches renvoyées par l'IA (réponse simulée)", async ({ page }) => {
    await page.route("**/api/user-stories", (route) => route.fulfill({ json: MOCK_AI_STORIES }));
    await page.route("**/api/tasks", (route) => route.fulfill({ json: MOCK_AI_TASKS }));
    await page.goto("/");
    await generateStories(page);
    await page.getByTestId("breakdown-button").click();

    const breakdown = page.getByTestId("task-breakdown");
    await expect(breakdown.getByTestId("task-row")).toHaveCount(3);
    await expect(breakdown).toContainText("Créer l'endpoint POST /api/tasks");
    await expect(breakdown.getByTestId("total-hours")).toHaveText("5.5 h");
  });

  test("disparaît quand on génère de nouvelles stories", async ({ page }) => {
    await page.goto("/");
    await generateStories(page);
    await page.getByTestId("breakdown-button").first().click();
    await expect(page.getByTestId("task-breakdown")).toBeVisible();

    await page.getByTestId("generate-button").click();
    await expect(page.getByTestId("task-breakdown")).toHaveCount(0);
  });
});
