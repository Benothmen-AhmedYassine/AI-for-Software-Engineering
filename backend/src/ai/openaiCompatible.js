// Client commun aux fournisseurs compatibles OpenAI : OpenRouter et Groq.
// Même contrat que claude.js : renvoie un objet JSON validé par le schéma Zod, sinon AIUnavailableError.
import { z } from "zod";
import { AIUnavailableError } from "./errors.js";

export const PROVIDERS = {
  openrouter: {
    label: "OpenRouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    model: () => process.env.OPENROUTER_MODEL || "meta/muse-ember-1.1:free",
    // Le modèle reçoit le schéma JSON et doit le respecter (sortie structurée).
    jsonMode: "json_schema",
  },
  groq: {
    label: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY",
    model: () => process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    // Mode JSON simple (accepté par tous les modèles Groq) : le schéma est ajouté au prompt système.
    jsonMode: "json_object",
  },
};

const TIMEOUT_MS = 60_000; // les modèles gratuits sont parfois lents

export function hasKey(providerName) {
  return Boolean(process.env[PROVIDERS[providerName].keyEnv]);
}

export async function askOpenAICompatible(providerName, { system, userMessage, schema, schemaName }) {
  const provider = PROVIDERS[providerName];
  const apiKey = process.env[provider.keyEnv];
  if (!apiKey) throw new AIUnavailableError(`Clé API ${provider.label} absente.`);

  const jsonSchema = z.toJSONSchema(schema);
  const responseFormat =
    provider.jsonMode === "json_schema"
      ? { type: "json_schema", json_schema: { name: schemaName, strict: true, schema: jsonSchema } }
      : { type: "json_object" };
  const systemPrompt =
    provider.jsonMode === "json_schema"
      ? system
      : `${system}\n\nRéponds UNIQUEMENT avec un objet JSON valide conforme à ce schéma :\n${JSON.stringify(jsonSchema)}`;

  let response;
  try {
    response = await fetch(provider.url, {
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "AI Task Planner",
      },
      body: JSON.stringify({
        model: provider.model(),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        response_format: responseFormat,
        max_tokens: 4000,
        temperature: 0.2, // basse : réponse plus stable (cours : 0.0 – 0.3 pour du code / du JSON)
      }),
    });
  } catch (error) {
    if (error.name === "TimeoutError") throw new AIUnavailableError(`Délai d'attente ${provider.label} dépassé.`, error);
    throw new AIUnavailableError(`${provider.label} injoignable (réseau).`, error);
  }

  if (!response.ok) throw new AIUnavailableError(describeHttpError(provider.label, response.status));

  const data = await response.json().catch(() => null);
  const choice = data?.choices?.[0];
  if (!choice) throw new AIUnavailableError(`Réponse ${provider.label} vide.`);
  if (choice.finish_reason === "length") throw new AIUnavailableError("Réponse de l'IA tronquée (max_tokens atteint).");

  // Double sécurité : on parse puis on valide avec Zod, même si le modèle a reçu le schéma.
  const result = schema.safeParse(parseJson(choice.message?.content));
  if (!result.success) throw new AIUnavailableError(`Réponse ${provider.label} non conforme au format JSON attendu.`);
  return result.data;
}

/** Certains modèles entourent le JSON de ```json … ``` : on l'extrait. */
export function parseJson(text) {
  if (typeof text !== "string") return null;
  const cleaned = text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) return null;
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

function describeHttpError(label, status) {
  if (status === 401) return `Clé API ${label} invalide.`;
  if (status === 402) return `Crédit ${label} insuffisant.`;
  if (status === 429) return `Quota ${label} atteint (429).`;
  if (status === 404) return `Modèle ${label} introuvable.`;
  return `Erreur de l'API ${label} (${status}).`;
}
