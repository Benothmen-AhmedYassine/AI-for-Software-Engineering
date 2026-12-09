// Données et actions partagées par les tests E2E.
export const FEATURE =
  "Les utilisateurs peuvent créer une liste de tâches, ajouter une date limite à chaque tâche et recevoir un rappel la veille";

/** Saisit une fonctionnalité et génère les user stories (module 1). */
export async function generateStories(page, feature = FEATURE) {
  await page.getByTestId("feature-input").fill(feature);
  await page.getByTestId("generate-button").click();
  await page.getByTestId("story-list").waitFor();
}

/** Réponse simulée « IA Claude » pour tester l'affichage du mode IA sans appeler l'API. */
export const MOCK_AI_STORIES = {
  source: "ai",
  stories: [
    {
      title: "Créer une tâche avec échéance",
      asA: "utilisateur connecté",
      iWant: "créer une tâche avec une date limite",
      soThat: "ne rien oublier",
      acceptanceCriteria: [
        "Étant donné le formulaire rempli, quand je valide, alors la tâche apparaît dans la liste",
        "Étant donné une date passée, quand je valide, alors un message d'erreur s'affiche",
      ],
    },
  ],
};

export const MOCK_AI_TASKS = {
  source: "ai",
  totalHours: 5.5,
  tasks: [
    { title: "Créer le formulaire React", category: "frontend", estimateHours: 2, priority: "haute" },
    { title: "Créer l'endpoint POST /api/tasks", category: "backend", estimateHours: 2, priority: "haute" },
    { title: "Écrire les tests E2E", category: "test", estimateHours: 1.5, priority: "moyenne" },
  ],
};
