# tasks.md — Étapes d'implémentation

Chaque tâche = un prompt à l'assistant IA + relecture humaine + tests.

## Phase 0 — Contexte & spécification
- [x] T0.1 Écrire `CLAUDE.md` (rôle, contexte, règles)
- [x] T0.2 Écrire `docs/spec.md` (besoin, 2 modules, exigences)
- [x] T0.3 Écrire `docs/plan.md` (architecture, API, choix)

## Phase 1 — Backend
- [x] T1.1 Initialiser Express (`app.js`, `server.js`, `/api/health`)
- [x] T1.2 Validation des entrées + masquage des données personnelles (`utils/sanitize.js`)
- [x] T1.3 Prompts système + schémas Zod (`ai/prompts.js`, `ai/schemas.js`)
- [x] T1.4 Appel Claude avec sortie structurée (`ai/claude.js`)
- [x] T1.5 Fallback local à règles (`ai/fallback.js`)
- [x] T1.6 Service d'orchestration IA → fallback (`services/planner.js`)
- [x] T1.7 Routes `/api/user-stories` et `/api/tasks`
- [x] T1.8 Tests API (`backend/test/`)

## Phase 2 — Frontend
- [x] T2.1 Initialiser Vite + React + proxy `/api`
- [x] T2.2 Composant `Header`
- [x] T2.3 Composant `FeatureForm` (validation côté client)
- [x] T2.4 Composant `UserStoryList`
- [x] T2.5 Composant `TaskBreakdown`
- [x] T2.6 Composant `StatusBanner` (chargement / erreur / source)
- [x] T2.7 Styles

## Phase 3 — Tests E2E
- [x] T3.1 Config Playwright (démarre backend + frontend)
- [x] T3.2 Un test E2E par composant
- [x] T3.3 Parcours complet + captures d'écran pour le rapport

## Phase 4 — Livrables
- [x] T4.1 `docs/PROMPTS.md` (journal des interactions IA)
- [x] T4.2 `README.md`
- [x] T4.3 Rapport Word (architecture + prompts + méthode)
- [ ] T4.4 Pousser sur GitHub et ajouter le lien dans le rapport (action humaine)
