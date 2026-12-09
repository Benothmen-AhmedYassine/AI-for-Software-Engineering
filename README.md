# AI Task Planner

Application web (React + Node.js/Express) avec **deux modules d'IA appliqués au Génie Logiciel** :

1. **Générateur de user stories** : description d'une fonctionnalité → user stories + critères d'acceptation.
2. **Découpage en tâches** : user story → tâches techniques estimées (catégorie, priorité, heures, total).

Projet individuel — module *AI for Software Engineering* (session de rattrapage).

## Démarrage rapide

Prérequis : Node.js 20 ou plus.

```bash
npm run setup          # installe backend, frontend, Playwright
npm run dev            # backend http://localhost:3001 + frontend http://localhost:5173
```

### Activer l'IA (facultatif)
Sans clé, l'application fonctionne en **mode local (fallback)**. Deux fournisseurs sont possibles :

```bash
cp backend/.env.example backend/.env
# OpenRouter (modèle gratuit) : AI_PROVIDER=openrouter + OPENROUTER_API_KEY=...
# Claude                      : AI_PROVIDER=claude     + ANTHROPIC_API_KEY=...
```

Modèle gratuit testé : `meta/muse-ember-1.1:free` (~5 s par requête, sortie JSON structurée).

**Chaîne de secours** : OpenRouter → **Groq** (si `GROQ_API_KEY` est renseignée) → générateur local.
L'interface affiche le modèle qui a répondu et la raison de chaque échec.

Pour forcer le mode local (démo hors ligne) : `AI_MODE=fallback` dans `backend/.env`.

## Tests

```bash
npm run test:api   # 15 tests API (node:test + supertest)
npm run test:e2e   # 20 tests E2E Playwright (un fichier par composant + parcours complet)
npm test           # les deux
```

> Les tests E2E démarrent leurs propres serveurs (ports 3101 et 5273, mode fallback) : ils fonctionnent même si `npm run dev` est lancé.

## Structure

```
CLAUDE.md                 contexte & règles pour l'assistant IA
docs/spec.md              ce qu'on construit (besoin, modules, exigences)
docs/plan.md              comment (architecture, API, choix techniques)
docs/tasks.md             étapes d'implémentation
docs/PROMPTS.md           journal des interactions IA (prompts + verdicts)
docs/Rapport_AI_Task_Planner.docx   rapport final
backend/src/              API Express (routes, services, ai/, utils/)
backend/test/             tests API
frontend/src/             application React (5 composants)
e2e/                      tests E2E Playwright
```

## Sécurité et robustesse
- Données personnelles (e-mail, téléphone) **masquées** avant l'envoi au LLM.
- Sortie IA **structurée (JSON Schema)** puis **re-validée** (Zod + règles métier).
- Erreurs API (clé absente, timeout, quota, réseau, refus) → **fallback local**, message clair.
- Texte utilisateur isolé dans des balises : protection contre le **prompt injection**.
- `.env` non versionné.
