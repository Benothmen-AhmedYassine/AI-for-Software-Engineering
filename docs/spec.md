# spec.md — Ce qu'on construit

## 1. Le besoin
Un développeur ou un étudiant qui démarre une fonctionnalité perd du temps à :
1. **reformuler une idée floue** en exigences claires (user stories + critères d'acceptation) ;
2. **découper** chaque exigence en tâches techniques estimées pour planifier son travail.

Ces deux activités sont répétitives, mais demandent de la rigueur (Génie Logiciel : phase de
spécification puis de planification). L'IA générative peut produire un premier jet en quelques
secondes, que l'humain relit et ajuste.

**AI Task Planner** est une application web, pour **une seule personne**, qui automatise ces deux étapes.

## 2. Utilisateur cible
Un développeur / étudiant seul, qui prépare un sprint ou un mini-projet.

## 3. Les deux modules IA

### Module 1 — Générateur de User Stories
- **Entrée** : description libre d'une fonctionnalité (10 à 2000 caractères).
- **Sortie** : 2 à 5 user stories au format « En tant que… je veux… afin de… », chacune avec
  2 à 4 critères d'acceptation.
- **User story** : *En tant que développeur, je veux décrire une fonctionnalité en une phrase
  afin d'obtenir des user stories structurées sans les rédiger moi-même.*

### Module 2 — Découpage en tâches avec estimation
- **Entrée** : une user story (sélectionnée dans le module 1).
- **Sortie** : 3 à 8 tâches techniques, chacune avec un titre, une catégorie
  (frontend / backend / test / doc / devops), une estimation en heures (0.5 à 16) et une
  priorité (haute / moyenne / basse), plus le total d'heures.
- **User story** : *En tant que développeur, je veux découper une user story en tâches estimées
  afin de planifier mon travail.*

## 4. Exigences non fonctionnelles (issues du cahier des charges du module)
| ID | Exigence |
|----|----------|
| NF1 | Aucune donnée personnelle brute (e-mail, téléphone) n'est envoyée au LLM : elle est masquée. |
| NF2 | La sortie de l'IA est validée (schéma) avant d'être affichée. |
| NF3 | Erreurs d'API gérées : clé absente, timeout, quota, refus → fallback local, message clair. |
| NF4 | Entrée utilisateur validée (vide, trop courte, trop longue → erreur 400 explicite). |
| NF5 | Protection contre le prompt injection : le texte utilisateur est traité comme une donnée. |
| NF6 | L'interface indique la source du résultat : « IA Claude » ou « Mode local (fallback) ». |
| NF7 | Chaque composant de l'interface est couvert par un test E2E. |

## 5. Critères d'acceptation globaux
- Je saisis une fonctionnalité → je vois des user stories en moins de 30 s.
- Je clique « Découper en tâches » sur une story → je vois un tableau de tâches + total d'heures.
- Sans clé API, l'application fonctionne quand même (mode fallback) et le signale.
- Si le serveur est injoignable, un message d'erreur clair s'affiche, sans plantage.

## 6. Hors périmètre
Comptes utilisateurs, base de données, multi-utilisateurs, export Jira. (Projet volontairement
petit, pour une personne.)
