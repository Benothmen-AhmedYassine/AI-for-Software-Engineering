// Générateur local à règles : utilisé quand l'API Claude est indisponible
// (clé absente, timeout, quota, réseau) ou quand AI_MODE=fallback (tests, démo hors ligne).
// Il est volontairement simple et déterministe.

/** Découpe la description en idées : phrases, puis « , » / « et » / « ; ». */
function splitIntoIdeas(text) {
  return text
    .split(/[.;\n]|,|\bet\b|\band\b/i)
    .map((part) => part.trim().replace(/^(je veux|on veut|il faut|l'utilisateur peut|les utilisateurs peuvent|pouvoir)\s+/i, ""))
    .filter((part) => part.split(/\s+/).length >= 2);
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Module 1 (fallback) : une story par idée détectée, 4 au maximum. */
export function fallbackUserStories(feature) {
  const ideas = splitIntoIdeas(feature).slice(0, 4);
  if (ideas.length === 0) ideas.push(feature.trim());

  return ideas.map((idea) => {
    const action = idea.charAt(0).toLowerCase() + idea.slice(1);
    return {
      title: capitalize(idea.split(/\s+/).slice(0, 8).join(" ")),
      asA: "utilisateur de l'application",
      iWant: action,
      soThat: "atteindre mon objectif plus rapidement",
      acceptanceCriteria: [
        `Étant donné que je suis sur l'application, quand je demande à ${action}, alors l'action est réalisée et confirmée`,
        "Étant donné une saisie invalide, quand je valide, alors un message d'erreur clair s'affiche",
      ],
    };
  });
}

/** Module 2 (fallback) : modèle de découpage standard, estimé selon la longueur de la story. */
export function fallbackTasks(userStory) {
  const words = userStory.split(/\s+/).length;
  const factor = words > 40 ? 2 : words > 20 ? 1.5 : 1;
  const est = (hours) => Math.round(hours * factor * 2) / 2;

  return [
    { title: "Concevoir la maquette de l'écran", category: "frontend", estimateHours: est(1), priority: "moyenne" },
    { title: "Développer le composant React", category: "frontend", estimateHours: est(2), priority: "haute" },
    { title: "Créer l'endpoint Express et la validation", category: "backend", estimateHours: est(2), priority: "haute" },
    { title: "Écrire les tests API et E2E", category: "test", estimateHours: est(1.5), priority: "haute" },
    { title: "Mettre à jour la documentation (README)", category: "doc", estimateHours: est(0.5), priority: "basse" },
  ];
}
