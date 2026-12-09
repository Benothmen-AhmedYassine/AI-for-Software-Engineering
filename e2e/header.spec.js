// Composant : Header
import { test, expect } from "@playwright/test";

test.describe("Header", () => {
  test("affiche le titre et décrit les deux modules IA", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("AI Task Planner");
    const header = page.getByTestId("header");
    await expect(header.getByRole("heading", { level: 1 })).toHaveText("AI Task Planner");
    await expect(header).toContainText("user stories");
    await expect(header).toContainText("tâches estimées");
  });
});
