// Playwright démarre le backend (en mode fallback : déterministe, sans clé API) et le frontend,
// puis exécute les tests E2E dans Chromium.
// Ports dédiés (3101 / 5273) : les tests tournent même si `npm run dev` est lancé (3001 / 5173).
import { defineConfig, devices } from "@playwright/test";

const API_PORT = "3101";
const WEB_PORT = "5273";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npm --prefix backend start",
      url: `http://localhost:${API_PORT}/api/health`,
      env: { AI_MODE: "fallback", PORT: API_PORT },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm --prefix frontend run dev -- --bypass-lock", // 2e serveur Vite autorisé (autre port)
      url: `http://localhost:${WEB_PORT}`,
      env: { API_PORT, WEB_PORT },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
