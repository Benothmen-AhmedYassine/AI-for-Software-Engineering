# plan.md — Comment on le construit

## 1. Architecture

```
┌──────────────────────── Navigateur ────────────────────────┐
│  React (Vite) — http://localhost:5173                       │
│  Header · FeatureForm · UserStoryList · TaskBreakdown ·     │
│  StatusBanner                                                │
└───────────────┬─────────────────────────────────────────────┘
                │ fetch JSON  (/api/* via proxy Vite)
┌───────────────▼─────────────────────────────────────────────┐
│  Backend Node.js / Express — http://localhost:3001          │
│  routes/planner.js   → validation entrée (400)               │
│  services/planner.js → orchestre IA ou fallback              │
│  utils/sanitize.js   → masquage données personnelles         │
│  ai/prompts.js       → prompts système (rôle/contexte/format)│
│  ai/claude.js        → appel SDK + sortie structurée (Zod)   │
│  ai/fallback.js      → générateur local à règles             │
└───────────────┬─────────────────────────────────────────────┘
                │ HTTPS (SDK @anthropic-ai/sdk)
┌───────────────▼──────────────┐
│ API Claude (claude-opus-5-5) │
└──────────────────────────────┘
```

## 2. API REST

| Méthode | Route | Corps | Réponse |
|---|---|---|---|
| GET | `/api/health` | — | `{ status, aiMode }` |
| POST | `/api/user-stories` | `{ feature }` | `{ source, stories[], warning? }` |
| POST | `/api/tasks` | `{ userStory }` | `{ source, tasks[], totalHours, warning? }` |

`source` vaut `"ai"` ou `"fallback"`. Erreur de validation → `400 { error }`.

## 3. Choix techniques
| Besoin | Choix | Raison |
|---|---|---|
| Frontend | React + Vite | imposé par le sujet ; Vite = démarrage rapide, proxy intégré |
| Backend | Express 5 | imposé ; minimal, connu |
| LLM | Claude `claude-opus-5-5` via SDK officiel | bon en génération structurée ; SDK = types d'erreurs, retries, timeout |
| Sortie fiable | `client.messages.parse` + `zodOutputFormat` | JSON garanti conforme au schéma, puis re-validé |
| Robustesse | fallback local à règles | exigence « gestion des erreurs » + démo sans Internet |
| Tests E2E | Playwright | démarre front + back, teste dans un vrai navigateur |
| Tests API | `node:test` + supertest | intégré à Node, aucune config |

## 4. Paramètres d'inférence
- `output_config.effort: "low"` : tâche simple, réponse rapide.
- Pas de `temperature` (non accepté par ce modèle ; la sortie structurée assure la stabilité).
- `max_tokens: 4000` : largement suffisant pour 5 stories ou 8 tâches.
- `timeout: 30 s`, `maxRetries: 1` côté SDK.

## 5. Stratégie de test
- **API** : validation des entrées, masquage PII, fallback, format des réponses.
- **E2E (un fichier par composant)** : Header, FeatureForm, UserStoryList, TaskBreakdown,
  StatusBanner + un parcours complet. Lancés en `AI_MODE=fallback` (déterministe, gratuit).
  Le mode IA est simulé avec `page.route()` pour vérifier l'affichage du badge « IA Claude ».
