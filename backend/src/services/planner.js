// Orchestration : masquage des données → appel IA (chaîne de fournisseurs) → validation → sinon fallback local.
import { askClaude, MODEL as CLAUDE_MODEL } from "../ai/claude.js";
import { askOpenAICompatible, hasKey, PROVIDERS } from "../ai/openaiCompatible.js";
import { AIUnavailableError } from "../ai/errors.js";
import { fallbackUserStories, fallbackTasks } from "../ai/fallback.js";
import {
  USER_STORIES_SYSTEM_PROMPT,
  TASKS_SYSTEM_PROMPT,
  buildUserStoriesMessage,
  buildTasksMessage,
} from "../ai/prompts.js";
import {
  UserStoriesOutputSchema,
  TasksOutputSchema,
  checkStoriesRules,
  checkTasksRules,
} from "../ai/schemas.js";
import { maskPersonalData } from "../utils/sanitize.js";

/**
 * Mode IA : "fallback" (local), sinon le fournisseur principal choisi par AI_PROVIDER :
 * "openrouter", "groq" ou "claude" (par défaut).
 */
export function aiMode() {
  if (process.env.AI_MODE === "fallback") return "fallback";
  const provider = process.env.AI_PROVIDER;
  return provider === "openrouter" || provider === "groq" ? provider : "claude";
}

/**
 * Ordre d'essai des fournisseurs. Exemple avec AI_PROVIDER=openrouter : OpenRouter, puis Groq
 * (seulement si GROQ_API_KEY est renseignée), puis le fallback local.
 */
export function providerChain() {
  const primary = aiMode();
  if (primary === "fallback") return [];
  if (primary === "claude") return ["claude"];
  const backup = primary === "openrouter" ? "groq" : "openrouter";
  return hasKey(backup) ? [primary, backup] : [primary];
}

function modelOf(provider) {
  return provider === "claude" ? CLAUDE_MODEL : PROVIDERS[provider].model();
}

function ask(provider, request) {
  return provider === "claude" ? askClaude(request) : askOpenAICompatible(provider, request);
}

/** Essaie chaque fournisseur dans l'ordre ; si tous échouent, utilise le générateur local. */
async function runWithFallback(request, checkRules, callFallback) {
  if (aiMode() === "fallback") {
    return { source: "fallback", data: callFallback(), warning: "Mode local activé (AI_MODE=fallback)." };
  }

  const failures = [];
  for (const provider of providerChain()) {
    try {
      const data = checkRules(await ask(provider, request));
      const warning = failures.length ? `${failures.join(" ")} → Réponse fournie par ${provider}.` : undefined;
      return { source: "ai", model: modelOf(provider), data, warning };
    } catch (error) {
      const reason = error instanceof AIUnavailableError ? error.message : "Réponse de l'IA invalide.";
      console.warn(`[IA] ${provider} a échoué : ${reason}`);
      failures.push(reason);
    }
  }
  return {
    source: "fallback",
    data: callFallback(),
    warning: `IA indisponible — ${failures.join(" ")} Résultat généré localement.`,
  };
}

/** Module 1 : description de fonctionnalité → user stories. */
export async function generateUserStories(feature) {
  const masked = maskPersonalData(feature);
  const result = await runWithFallback(
    {
      system: USER_STORIES_SYSTEM_PROMPT,
      userMessage: buildUserStoriesMessage(masked),
      schema: UserStoriesOutputSchema,
      schemaName: "user_stories",
    },
    checkStoriesRules,
    () => fallbackUserStories(masked),
  );
  return { source: result.source, ...meta(result), stories: result.data };
}

/** Module 2 : user story → tâches estimées. */
export async function breakDownTasks(userStory) {
  const masked = maskPersonalData(userStory);
  const result = await runWithFallback(
    {
      system: TASKS_SYSTEM_PROMPT,
      userMessage: buildTasksMessage(masked),
      schema: TasksOutputSchema,
      schemaName: "tasks",
    },
    checkTasksRules,
    () => fallbackTasks(masked),
  );
  const totalHours = result.data.reduce((sum, task) => sum + task.estimateHours, 0);
  return { source: result.source, ...meta(result), tasks: result.data, totalHours };
}

/** Champs facultatifs de la réponse : modèle utilisé et avertissement. */
function meta(result) {
  return { ...(result.model && { model: result.model }), ...(result.warning && { warning: result.warning }) };
}
