// Accès au backend. Toute erreur (réseau, 4xx, 5xx) devient une Error avec un message lisible.

async function postJson(url, body) {
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Serveur injoignable. Vérifiez que le backend est démarré.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? `Erreur du serveur (${response.status}).`);
  }
  return data;
}

export const generateUserStories = (feature) => postJson("/api/user-stories", { feature });

export const breakDownTasks = (userStory) => postJson("/api/tasks", { userStory });

/** Transforme une story structurée en texte pour le module 2. */
export function storyToText(story) {
  return `En tant que ${story.asA}, je veux ${story.iWant}, afin de ${story.soThat}.`;
}
