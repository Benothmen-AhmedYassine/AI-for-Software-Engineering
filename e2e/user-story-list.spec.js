// Composant : UserStoryList (module 1 — résultats)
import { test, expect } from "@playwright/test";
import { generateStories, MOCK_AI_STORIES } from "./helpers.js";

test.describe("UserStoryList", () => {
  test("n'est pas affichée avant la première génération", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("story-list")).toHaveCount(0);
  });

  test("affiche une carte par idée, au format « En tant que… je veux… afin de… »", async ({ page }) => {
    await page.goto("/");
    await generateStories(page);

    const cards = page.getByTestId("story-card");
    await expect(cards).toHaveCount(3); // 3 idées dans la description d'exemple (fallback)
    await expect(page.getByTestId("story-list").getByRole("heading", { level: 2 })).toHaveText("2. User stories (3)");

    for (const card of await cards.all()) {
      await expect(card).toContainText("En tant que");
      await expect(card).toContainText("je veux");
      await expect(card).toContainText("afin de");
      await expect(card.getByTestId("criterion")).not.toHaveCount(0);
      await expect(card.getByTestId("breakdown-button")).toBeEnabled();
    }
  });

  test("affiche fidèlement une réponse de l'IA (réponse simulée)", async ({ page }) => {
    await page.route("**/api/user-stories", (route) => route.fulfill({ json: MOCK_AI_STORIES }));
    await page.goto("/");
    await generateStories(page);

    const card = page.getByTestId("story-card");
    await expect(card).toHaveCount(1);
    await expect(card.getByRole("heading")).toHaveText("Créer une tâche avec échéance");
    await expect(card.getByTestId("criterion")).toHaveCount(2);
  });
});
