// Appel à l'API Claude avec sortie structurée (JSON garanti conforme au schéma Zod).
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AIUnavailableError } from "./errors.js";

export const MODEL = "claude-opus-5-5";

let client = null;

function getClient() {
  // Le client lit ANTHROPIC_API_KEY (ou un profil `ant auth login`) automatiquement.
  // timeout + retries : exigence « gestion des erreurs (timeout, quota) ».
  if (!client) client = new Anthropic({ timeout: 30_000, maxRetries: 1 });
  return client;
}


/**
 * Envoie un prompt système + un message utilisateur et renvoie l'objet JSON validé.
 * Toute erreur est traduite en AIUnavailableError avec une raison lisible.
 */
export async function askClaude({ system, userMessage, schema }) {
  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      system,
      messages: [{ role: "user", content: userMessage }],
      output_config: { effort: "low", format: betaZodOutputFormat(schema) },
      // Si le modèle refuse une requête, l'API réessaie automatiquement sur un modèle de secours.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } catch (error) {
    throw new AIUnavailableError(describeApiError(error), error);
  }

  if (response.stop_reason === "refusal") {
    throw new AIUnavailableError("Le modèle a refusé la requête.");
  }
  if (response.stop_reason === "max_tokens") {
    throw new AIUnavailableError("Réponse de l'IA tronquée (max_tokens atteint).");
  }
  if (!response.parsed_output) {
    throw new AIUnavailableError("Réponse de l'IA non conforme au format JSON attendu.");
  }
  return response.parsed_output;
}

/** Traduit les erreurs typées du SDK en messages compréhensibles (du plus précis au plus général). */
function describeApiError(error) {
  if (error instanceof Anthropic.AuthenticationError) return "Clé API absente ou invalide.";
  if (error instanceof Anthropic.RateLimitError) return "Quota de l'API atteint (429).";
  if (error instanceof Anthropic.APIConnectionTimeoutError) return "Délai d'attente de l'API dépassé.";
  if (error instanceof Anthropic.APIConnectionError) return "API Claude injoignable (réseau).";
  if (error instanceof Anthropic.APIError) return `Erreur de l'API Claude (${error.status}).`;
  // Le constructeur du SDK lève une erreur simple quand aucune clé n'est configurée.
  if (/api.?key|auth/i.test(String(error?.message))) return "Clé API absente ou invalide.";
  return "Erreur inattendue lors de l'appel à l'IA.";
}
