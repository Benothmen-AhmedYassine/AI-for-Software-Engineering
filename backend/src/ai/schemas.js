// Schémas Zod : ils définissent le format JSON exigé du LLM (sortie structurée)
// et servent aussi à re-valider la réponse avant de l'envoyer au frontend (exigence NF2).
import { z } from "zod";

export const UserStorySchema = z.object({
  title: z.string(),
  asA: z.string(),
  iWant: z.string(),
  soThat: z.string(),
  acceptanceCriteria: z.array(z.string()),
});

export const UserStoriesOutputSchema = z.object({
  stories: z.array(UserStorySchema),
});

export const TaskSchema = z.object({
  title: z.string(),
  category: z.enum(["frontend", "backend", "test", "doc", "devops"]),
  estimateHours: z.number(),
  priority: z.enum(["haute", "moyenne", "basse"]),
});

export const TasksOutputSchema = z.object({
  tasks: z.array(TaskSchema),
});

/**
 * Règles métier qu'un schéma JSON ne peut pas imposer au LLM :
 * nombre d'éléments et bornes des estimations. Lève une erreur si non respectées.
 */
export function checkStoriesRules(output) {
  const { stories } = UserStoriesOutputSchema.parse(output);
  if (stories.length < 1 || stories.length > 5) {
    throw new Error(`Nombre de user stories invalide : ${stories.length}`);
  }
  return stories.map((s) => ({ ...s, acceptanceCriteria: s.acceptanceCriteria.slice(0, 4) }));
}

export function checkTasksRules(output) {
  const { tasks } = TasksOutputSchema.parse(output);
  if (tasks.length < 1 || tasks.length > 8) {
    throw new Error(`Nombre de tâches invalide : ${tasks.length}`);
  }
  return tasks.map((t) => ({
    ...t,
    // Arrondi à la demi-heure, borné entre 0.5 h et 16 h.
    estimateHours: Math.min(16, Math.max(0.5, Math.round(t.estimateHours * 2) / 2)),
  }));
}
