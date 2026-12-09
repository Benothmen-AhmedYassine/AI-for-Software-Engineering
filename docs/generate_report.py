"""Génère le rapport Word du projet AI Task Planner (docs/Rapport_AI_Task_Planner.docx).

Usage : python docs/generate_report.py   (depuis la racine du projet)
Les prompts sont relus directement dans backend/src/ai/prompts.js : le rapport reste fidèle au code.
"""
import re
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
IMAGES = DOCS / "images"
SHOTS = DOCS / "screenshots"
OUTPUT = DOCS / "Rapport_AI_Task_Planner.docx"

BLUE = RGBColor(0x1E, 0x3A, 0x8A)
GREY = RGBColor(0x4B, 0x55, 0x63)


# ---------------------------------------------------------------- diagramme d'architecture
def draw_architecture(path):
    fig, ax = plt.subplots(figsize=(10, 7.2))
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)
    ax.axis("off")

    def box(x, y, w, h, title, lines, color):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.02,rounding_size=0.15",
                                    linewidth=1.5, edgecolor="#1e3a8a", facecolor=color))
        ax.text(x + w / 2, y + h - 0.35, title, ha="center", va="top", fontsize=12, weight="bold", color="#1e3a8a")
        for i, line in enumerate(lines):
            ax.text(x + 0.25, y + h - 0.95 - i * 0.38, line, ha="left", va="top", fontsize=9.5, color="#1f2937")

    def arrow(y_from, y_to, label):
        ax.annotate("", xy=(5, y_to), xytext=(5, y_from),
                    arrowprops=dict(arrowstyle="<->", color="#16a34a", lw=2))
        ax.text(5.15, (y_from + y_to) / 2, label, va="center", fontsize=9, color="#166534")

    box(0.5, 7.4, 9, 2.4, "Frontend — React 19 + Vite (navigateur, :5173)",
        ["Header · FeatureForm (module 1) · UserStoryList · TaskBreakdown (module 2) · StatusBanner",
         "api.js : appels fetch JSON, messages d'erreur lisibles",
         "Validation côté client (10 à 2000 caractères)"], "#dbeafe")
    arrow(7.4, 6.55, "HTTP JSON  /api/user-stories  ·  /api/tasks  (proxy Vite)")
    box(0.5, 2.6, 9, 3.95, "Backend — Node.js 22 + Express 5 (:3001)",
        ["routes/planner.js     → validation des entrées (400)",
         "utils/sanitize.js     → masquage e-mails / téléphones (données personnelles)",
         "services/planner.js   → chaîne : OpenRouter → Groq → fallback local",
         "ai/prompts.js         → prompts système (rôle, contexte, tâche, format, contraintes)",
         "ai/schemas.js         → schémas Zod + règles métier (validation de la sortie)",
         "ai/openaiCompatible.js (OpenRouter, Groq) · ai/claude.js → appel LLM, JSON validé",
         "ai/fallback.js        → générateur local à règles (clé absente, timeout, quota)"], "#dcfce7")
    arrow(2.6, 1.75, "HTTPS — SDK officiel (timeout 30 s, 1 retry)")
    box(1.0, 0.2, 8, 1.55, "LLM — OpenRouter, puis Groq en secours (ou Claude)", ["meta/muse-ember-1.1:free  →  llama-3.3-70b-versatile (Groq)", "Sortie JSON validée par schéma"], "#fef3c7")

    fig.savefig(path, dpi=160, bbox_inches="tight")
    plt.close(fig)


# ---------------------------------------------------------------- aides de mise en forme
def set_cell_background(cell, hex_color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tc_pr.append(shd)


def add_table(doc, headers, rows, widths_cm):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ""
        run = cell.paragraphs[0].add_run(header)
        run.bold = True
        run.font.size = Pt(10)
        set_cell_background(cell, "DBEAFE")
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = ""
            add_inline(cells[i].paragraphs[0], str(value), size=9.5)
    for row in table.rows:
        for i, width in enumerate(widths_cm):
            row.cells[i].width = Cm(width)
    doc.add_paragraph()
    return table


def add_inline(paragraph, text, size=None):
    """Ajoute du texte en interprétant **gras** et `code`."""
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text):
        if not part:
            continue
        if part.startswith("**"):
            run = paragraph.add_run(part[2:-2])
            run.bold = True
        elif part.startswith("`"):
            run = paragraph.add_run(part[1:-1])
            run.font.name = "Consolas"
        else:
            run = paragraph.add_run(part)
        if size:
            run.font.size = Pt(size)
    return paragraph


def para(doc, text, style=None):
    return add_inline(doc.add_paragraph(style=style), text)


def bullets(doc, items):
    for item in items:
        para(doc, item, style="List Bullet")


def code_block(doc, text):
    table = doc.add_table(rows=1, cols=1)
    table.style = "Table Grid"
    cell = table.rows[0].cells[0]
    set_cell_background(cell, "F3F4F6")
    cell.text = ""
    lines = text.strip("\n").split("\n")
    p = cell.paragraphs[0]
    for i, line in enumerate(lines):
        run = p.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(8.5)
        if i < len(lines) - 1:
            run.add_break()
    doc.add_paragraph()


def figure(doc, path, caption, width_cm=16):
    doc.add_picture(str(path), width=Cm(width_cm))
    doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = cap.add_run(caption)
    run.italic = True
    run.font.size = Pt(9.5)
    run.font.color.rgb = GREY


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def read_prompt(name):
    source = (ROOT / "backend/src/ai/prompts.js").read_text(encoding="utf-8")
    match = re.search(rf"export const {name} = `(.*?)`;", source, re.S)
    return match.group(1)


def add_toc(doc):
    p = doc.add_paragraph()
    run = p.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = 'TOC \\o "1-2" \\h \\z \\u'
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    placeholder = OxmlElement("w:t")
    placeholder.text = "Clic droit → « Mettre à jour les champs » pour afficher la table des matières."
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    for element in (begin, instr, separate, placeholder, end):
        run._r.append(element)


# ---------------------------------------------------------------- document
def build():
    IMAGES.mkdir(parents=True, exist_ok=True)
    architecture_png = IMAGES / "architecture.png"
    draw_architecture(architecture_png)

    doc = Document()
    section = doc.sections[0]
    section.page_height, section.page_width = Cm(29.7), Cm(21)
    for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(section, side, Cm(2.2))

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    for level, size in ((1, 16), (2, 13)):
        style = doc.styles[f"Heading {level}"]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.color.rgb = BLUE
        style.paragraph_format.space_before = Pt(14 if level == 1 else 10)
        style.paragraph_format.space_after = Pt(6)
        style.paragraph_format.keep_with_next = True

    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    footer.add_run("AI Task Planner — IA for Software Engineering — A.U. 2026-2027").font.size = Pt(8)

    # ----- page de garde
    for _ in range(4):
        doc.add_paragraph()
    for text, size, bold, color in (
        ("IA for Software Engineering", 14, False, GREY),
        ("Session de rattrapage — A.U. 2026-2027", 12, False, GREY),
        ("", 12, False, GREY),
        ("AI Task Planner", 30, True, BLUE),
        ("Application web avec deux modules d'IA générative :", 13, False, GREY),
        ("générateur de user stories et découpage en tâches estimées", 13, False, GREY),
        ("", 12, False, GREY),
        ("Rapport technique — architecture et prompts", 13, True, GREY),
    ):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(text)
        run.font.size = Pt(size)
        run.bold = bold
        run.font.color.rgb = color
    for _ in range(5):
        doc.add_paragraph()
    add_table(doc, ["Élément", "Valeur"], [
        ["Étudiant", "[Nom Prénom — à compléter]"],
        ["Classe / groupe", "[à compléter]"],
        ["Enseignant", "[à compléter]"],
        ["Lien Git", "[https://github.com/… — à compléter après le push]"],
        ["Stack", "React 19 + Vite · Node.js 22 + Express 5 · OpenRouter (modèle gratuit) ou API Claude · Playwright"],
    ], [4, 12])
    page_break(doc)

    # ----- sommaire
    doc.add_heading("Sommaire", level=1)
    add_toc(doc)
    page_break(doc)

    # ----- 1. introduction
    doc.add_heading("1. Introduction et consignes", level=1)
    para(doc, "Ce rapport présente le travail individuel de la session de rattrapage du module "
              "**IA for Software Engineering**. L'objectif fixé par l'enseignant est de **mettre en valeur "
              "l'usage concret et pertinent de l'IA tout au long du cycle de développement logiciel** "
              "(développement, tests, documentation, déploiement ou maintenance).")
    para(doc, "Les règles à respecter, et la façon dont ce projet y répond :")
    add_table(doc, ["Consigne", "Réponse dans ce projet"], [
        ["Travail individuel", "Projet volontairement petit, pensé pour **une seule personne**."],
        ["Deux modules", "**Module 1** : générateur de user stories. **Module 2** : découpage en tâches estimées."],
        ["Application web (front + back)", "Frontend **React**, backend **Node.js / Express**, API REST JSON."],
        ["Document : architecture", "Section 5 (diagramme, API, choix techniques)."],
        ["Document : prompts", "Sections 6 et 8 (prompts intégrés + journal des interactions avec l'IA)."],
        ["Lien Git", "Dépôt versionné, lien sur la page de garde."],
        ["Exigences du mini-projet", "Données personnelles masquées, sortie IA validée, erreurs API gérées (section 6.4)."],
    ], [5.5, 10.5])

    # ----- 2. besoin
    doc.add_heading("2. Le besoin", level=1)
    doc.add_heading("2.1 Problème", level=2)
    para(doc, "Quand un développeur démarre une fonctionnalité, il doit d'abord **transformer une idée floue "
              "en exigences claires** (user stories et critères d'acceptation), puis **découper chaque exigence "
              "en tâches techniques estimées** pour planifier son travail. Ces deux activités de Génie Logiciel "
              "(spécification et planification) sont répétitives, mais demandent de la rigueur : on oublie "
              "facilement un critère d'acceptation ou la tâche de test.")
    doc.add_heading("2.2 Solution proposée", level=2)
    para(doc, "**AI Task Planner** est une application web qui utilise l'IA générative pour produire en quelques "
              "secondes un **premier jet** de ces deux livrables. L'humain garde le contrôle : il relit, choisit "
              "la story à découper et ajuste le résultat (principe du *human in the loop* vu en cours).")
    doc.add_heading("2.3 Utilisateur cible", level=2)
    para(doc, "Un développeur ou un étudiant seul qui prépare un sprint ou un mini-projet.")

    # ----- 3. modules
    doc.add_heading("3. Les deux modules IA", level=1)
    add_table(doc, ["", "Module 1 — User stories", "Module 2 — Tâches"], [
        ["Entrée", "Description libre d'une fonctionnalité (10 à 2000 caractères)", "Une user story choisie dans le module 1"],
        ["Sortie", "2 à 5 user stories « En tant que… je veux… afin de… » + 2 à 4 critères d'acceptation",
         "3 à 8 tâches : titre, catégorie, priorité, estimation (h) + total"],
        ["Route API", "`POST /api/user-stories`", "`POST /api/tasks`"],
        ["Technique de prompt", "Rôle Product Owner + **few-shot**", "Rôle tech lead + **chain-of-thought**"],
        ["Phase du SDLC", "Spécification / analyse des besoins", "Planification / conception"],
    ], [3, 6.5, 6.5])
    para(doc, "**User story du module 1** : *En tant que développeur, je veux décrire une fonctionnalité en une "
              "phrase afin d'obtenir des user stories structurées sans les rédiger moi-même.*")
    para(doc, "**User story du module 2** : *En tant que développeur, je veux découper une user story en tâches "
              "estimées afin de planifier mon travail.*")
    doc.add_heading("3.1 Exigences non fonctionnelles", level=2)
    add_table(doc, ["ID", "Exigence", "Mise en œuvre"], [
        ["NF1", "Aucune donnée personnelle brute envoyée au LLM", "`maskPersonalData()` : e-mails et téléphones → [EMAIL], [TELEPHONE]"],
        ["NF2", "Sortie IA validée avant affichage", "Sortie structurée (JSON Schema) + validation Zod + règles métier"],
        ["NF3", "Erreurs d'API gérées", "Clé absente, timeout, quota 429, réseau, refus → fallback local"],
        ["NF4", "Entrée validée", "Côté client et côté serveur (400 avec message clair)"],
        ["NF5", "Protection contre le prompt injection", "Texte utilisateur isolé dans des balises, traité comme donnée"],
        ["NF6", "Transparence", "Badge « Généré par l'IA Claude » ou « Mode local (fallback) »"],
        ["NF7", "Qualité", "Un test E2E par composant (20 tests) + 15 tests API"],
    ], [1.5, 6, 8.5])

    # ----- 4. méthode
    page_break(doc)
    doc.add_heading("4. Méthodologie : Markdown-Driven Development", level=1)
    para(doc, "Le projet suit la démarche **Markdown-Driven Development** : le développeur exprime son intention, "
              "ses exigences et ses décisions dans des fichiers Markdown versionnés, que l'assistant de code IA "
              "lit avant de construire, tester et itérer.")
    figure(doc, IMAGES / "markdown-driven-development.png",
           "Figure 1 — Fichiers Markdown pour le développement assisté par IA (méthode suivie)", 14.5)
    para(doc, "Application concrète dans ce projet :")
    add_table(doc, ["Fichier", "Rôle", "Lien avec le cours (anatomie du prompt)"], [
        ["`CLAUDE.md`", "Contexte & règles lus par l'assistant IA à chaque session", "Rôle · Contexte · Contraintes"],
        ["`docs/spec.md`", "Ce qu'on construit : besoin, modules, exigences", "Tâche"],
        ["`docs/plan.md`", "Comment : architecture, API, choix techniques", "Contexte technique"],
        ["`docs/tasks.md`", "Étapes numérotées, cochées une par une", "Prompts courts et précis (itération)"],
        ["`docs/PROMPTS.md`", "Journal des interactions IA avec verdict", "Traçabilité, analyse critique"],
    ], [3.5, 7, 5.5])
    para(doc, "Le fichier `SKILL.md` de la figure n'a pas été retenu : il sert à partager des capacités "
              "réutilisables entre projets, ce qui est inutile pour un petit projet individuel.")
    doc.add_heading("4.1 Human in the loop", level=2)
    bullets(doc, [
        "**L'humain décide** : sujet, fournisseur d'IA, langue du rapport, validation de chaque étape.",
        "**L'IA propose et exécute** : rédaction des fichiers, code, tests.",
        "**L'humain vérifie** : exécution des tests, relecture du résultat, corrections (voir le journal, section 8).",
    ])

    # ----- 5. architecture
    page_break(doc)
    doc.add_heading("5. Architecture", level=1)
    figure(doc, architecture_png, "Figure 2 — Architecture de l'application (3 niveaux)", 16)
    doc.add_heading("5.1 API REST", level=2)
    add_table(doc, ["Méthode", "Route", "Corps", "Réponse"], [
        ["GET", "`/api/health`", "—", "`{ status, aiMode }`"],
        ["POST", "`/api/user-stories`", "`{ feature }`", "`{ source, stories[], warning? }`"],
        ["POST", "`/api/tasks`", "`{ userStory }`", "`{ source, tasks[], totalHours, warning? }`"],
    ], [2, 4, 3.5, 6.5])
    para(doc, "`source` vaut `ai` (réponse de Claude) ou `fallback` (générateur local). "
              "Une entrée invalide renvoie `400 { error }`, sans jamais exposer de trace d'erreur.")
    doc.add_heading("5.2 Choix techniques", level=2)
    add_table(doc, ["Besoin", "Choix", "Justification"], [
        ["Frontend", "React 19 + Vite", "Imposé par le sujet ; Vite : démarrage rapide et proxy /api intégré"],
        ["Backend", "Express 5", "Minimal et connu ; séparation routes / services / ai / utils"],
        ["LLM", "OpenRouter `meta/muse-ember-1.1:free` (défaut) ou Claude `claude-opus-5-5`", "Modèle gratuit pour les tests ; fournisseur interchangeable via `AI_PROVIDER`, même contrat"],
        ["Sortie fiable", "`messages.parse` + schéma Zod", "Le JSON renvoyé respecte le schéma ; re-validé côté serveur"],
        ["Robustesse", "Fallback local à règles", "L'application fonctionne sans clé, sans réseau ou si le quota est atteint"],
        ["Tests E2E", "Playwright", "Démarre front + back et teste dans un vrai navigateur"],
        ["Tests API", "`node:test` + supertest", "Intégrés à Node.js, aucune configuration"],
    ], [3, 5, 8])
    doc.add_heading("5.3 Organisation du code", level=2)
    code_block(doc, """ai-task-planner/
├── CLAUDE.md                 contexte & règles pour l'assistant IA
├── docs/                     spec.md · plan.md · tasks.md · PROMPTS.md · rapport
├── backend/
│   ├── src/routes/planner.js       routes REST + validation
│   ├── src/services/planner.js     orchestration IA → fallback
│   ├── src/ai/prompts.js           prompts système des 2 modules
│   ├── src/ai/schemas.js           schémas Zod + règles métier
│   ├── src/ai/claude.js            appel API Claude (sortie structurée)
│   ├── src/ai/fallback.js          générateur local
│   ├── src/utils/sanitize.js       validation + masquage PII
│   └── test/api.test.js            15 tests API
├── frontend/src/
│   ├── App.jsx · api.js
│   └── components/  Header · FeatureForm · UserStoryList · TaskBreakdown · StatusBanner
└── e2e/                      20 tests Playwright (un fichier par composant)""")

    # ----- 6. intégration IA
    page_break(doc)
    doc.add_heading("6. Intégration de l'IA et prompts de l'application", level=1)
    para(doc, "Les deux prompts système sont construits selon l'**anatomie du prompt** vue en cours : "
              "**Rôle · Contexte · Tâche · Format · Contraintes**. Le texte de l'utilisateur est envoyé "
              "séparément, encadré par des balises, après masquage des données personnelles.")
    doc.add_heading("6.1 Prompt système — Module 1 (user stories)", level=2)
    code_block(doc, read_prompt("USER_STORIES_SYSTEM_PROMPT"))
    para(doc, "Message utilisateur : `<feature>` description masquée `</feature>`. "
              "Technique : **few-shot** (un exemple complet de story guide le style et le niveau de détail).")
    doc.add_heading("6.2 Prompt système — Module 2 (tâches)", level=2)
    code_block(doc, read_prompt("TASKS_SYSTEM_PROMPT"))
    para(doc, "Message utilisateur : `<user_story>` story `</user_story>`. "
              "Technique : **chain-of-thought** (« réfléchis étape par étape »), en ne renvoyant que le JSON.")
    doc.add_heading("6.3 Paramètres d'inférence", level=2)
    add_table(doc, ["Paramètre", "Valeur", "Justification"], [
        ["Fournisseur", "`AI_PROVIDER` = openrouter / groq / claude", "Changement de fournisseur sans modifier le code"],
        ["Chaîne de secours", "OpenRouter → Groq → local", "Si OpenRouter échoue (quota, panne), Groq répond ; Groq n'est essayé que si sa clé est renseignée"],
        ["Modèle Groq", "`llama-3.3-70b-versatile`", "Mode JSON simple + schéma dans le prompt, puis validation Zod (configurable par `GROQ_MODEL`)"],
        ["Modèle OpenRouter", "`meta/muse-ember-1.1:free`", "Gratuit ; parmi 12 modèles gratuits, l'un des 2 qui gèrent la sortie JSON structurée ; mesuré à ~5 s (contre ~17 s pour nemotron-3.5-super-vl)"],
        ["temperature (OpenRouter)", "0.2", "Basse : réponse stable, comme recommandé en cours pour du code / du JSON"],
        ["Modèle Claude", "`claude-opus-5-5`", "Qualité en génération structurée"],
        ["effort", "`low`", "Tâche simple : réponse plus rapide et moins coûteuse"],
        ["format", "Schéma JSON (Zod)", "Sortie directement exploitable par le code (cours, partie 03)"],
        ["max_tokens", "4000", "Suffisant pour 5 stories ou 8 tâches, sans troncature"],
        ["timeout / retries", "30 s / 1", "Gestion du délai d'attente"],
        ["fallbacks", "`default`", "Si le modèle refuse, l'API réessaie sur un modèle de secours"],
    ], [3.5, 4, 8.5])
    para(doc, "Remarque : le cours recommande une **température basse** pour du code. Elle est appliquée avec "
              "OpenRouter (0.2). Le modèle Claude n'accepte plus `temperature` ; la stabilité y est obtenue par la "
              "**sortie structurée** et un `effort` bas.")
    doc.add_heading("6.4 Sécurité et robustesse", level=2)
    bullets(doc, [
        "**Données personnelles** : les e-mails et numéros de téléphone sont remplacés par [EMAIL] / [TELEPHONE] "
        "**avant** l'envoi (test automatique : « Contacter ali.ben@exemple.tn ou le +216 22 333 444 » → "
        "« Contacter [EMAIL] ou le [TELEPHONE] »).",
        "**Prompt injection** : le texte utilisateur est encadré par des balises et le prompt système précise que "
        "c'est une donnée, jamais une instruction.",
        "**Validation de la sortie** : schéma JSON imposé au modèle, puis validation Zod et règles métier "
        "(nombre d'éléments, estimations bornées entre 0,5 h et 16 h et arrondies à la demi-heure).",
        "**Erreurs d'API** : chaque erreur typée du SDK reçoit un message clair (clé absente ou invalide, quota 429, "
        "timeout, réseau, refus), puis le **fallback local** prend le relais. Vérifié en simulant une clé invalide, "
        "un serveur injoignable et l'absence de clé.",
        "**Secrets** : la clé est lue dans `backend/.env`, exclu du dépôt Git (`.gitignore`).",
    ])

    # ----- 7. IA dans le SDLC
    doc.add_heading("7. L'IA tout au long du cycle de développement", level=1)
    add_table(doc, ["Phase", "Usage de l'IA", "Preuve dans le dépôt"], [
        ["Analyse", "Lecture des 15 documents du cours ; synthèse des consignes", "Section 1, `PROMPTS.md` #1-2"],
        ["Spécification", "Rédaction du besoin, des modules et des exigences", "`docs/spec.md`"],
        ["Conception", "Architecture, API, choix techniques", "`docs/plan.md`, figure 2"],
        ["Développement", "Génération du backend et du frontend, tâche par tâche", "`docs/tasks.md`, code source"],
        ["Tests", "Génération de 15 tests API et 20 tests E2E", "`backend/test/`, `e2e/`"],
        ["Documentation", "README, journal des prompts, ce rapport", "`README.md`, `docs/`"],
        ["Dans le produit", "Deux modules IA au service du Génie Logiciel", "`backend/src/ai/`"],
    ], [3, 7.5, 5.5])

    # ----- 8. journal des prompts
    page_break(doc)
    doc.add_heading("8. Journal des interactions avec l'IA (prompts de développement)", level=1)
    para(doc, "Outil : **Claude Code** (assistant de développement, modèle Claude Opus 5.5). Chaque interaction "
              "reçoit un **verdict** (accepté / corrigé / rejeté), comme demandé dans l'atelier 3. "
              "Version complète : `docs/PROMPTS.md`.")
    add_table(doc, ["#", "Phase", "Prompt (humain → IA)", "Résultat", "Verdict"], [
        ["1", "Analyse", "« Lis tous les documents du dossier et explique la décision finale. »",
         "Synthèse des consignes ; ambiguïté « deux modules » signalée", "Accepté"],
        ["2", "Analyse", "« Faut-il seulement une app web, ou aussi un PPT ? »",
         "Livrable = document + Git ; PPT seulement si soutenance", "Accepté"],
        ["3", "Méthode", "« Cette image Markdown-Driven Development peut-elle m'aider ? »",
         "Adoption de CLAUDE.md, spec, plan, tasks ; SKILL.md écarté", "Accepté en partie"],
        ["4", "Spécification", "« Crée un petit projet React + Express avec tests E2E et rapport Word, en human in the loop. »",
         "L'IA pose 3 questions (sujet, fournisseur IA, langue) avant de coder", "Accepté"],
        ["5", "Conception", "(suite) Rédiger le contexte, la spec, le plan, les tâches",
         "CLAUDE.md, spec.md, plan.md, tasks.md", "Accepté"],
        ["6", "Développement", "« Implémente T1.1 à T1.7 en respectant CLAUDE.md. »",
         "Backend complet ; API du SDK vérifiée dans le paquet installé", "Accepté"],
        ["7", "Tests", "« Écris les tests API. »", "10 tests, 10/10 réussis", "Accepté"],
        ["8", "Robustesse", "« Vérifie la gestion des erreurs sans dépenser de crédit API. »",
         "3 pannes simulées → fallback + message clair", "Accepté"],
        ["9", "Développement", "« Implémente les composants avec un data-testid chacun. »",
         "5 composants React, build OK", "Accepté"],
        ["10", "Tests", "« Un test E2E par composant + un parcours complet avec captures. »",
         "19 tests Playwright, 19/19 réussis", "Accepté"],
        ["11", "Correction", "Relecture : le fallback gardait « Les utilisateurs peuvent » dans les titres",
         "Expression régulière complétée", "Corrigé"],
        ["12", "Documentation", "Relecture : la doc annonçait React 18, version installée 19",
         "Documentation mise à jour", "Corrigé"],
        ["14", "Intégration IA", "« J'utilise OpenRouter : ajoute ma clé dans le .env et utilise un modèle gratuit. »",
         "2 modèles gratuits testés en réel ; le plus rapide retenu", "Accepté"],
        ["15", "Robustesse", "« Si le serveur échoue, essaie Groq ; je mettrai la clé moi-même. »",
         "Chaîne OpenRouter → Groq → local ; 5 tests avec fetch simulé", "Accepté"],
    ], [0.8, 2.3, 5.6, 5.3, 2])
    doc.add_heading("8.1 Analyse critique", level=2)
    bullets(doc, [
        "**Gain** : le projet complet (spec, code, 35 tests, documentation) a été produit en une session ; "
        "le découpage en petites tâches (`tasks.md`) a donné des prompts courts et vérifiables.",
        "**Limites** : deux erreurs n'ont été vues qu'en **relisant** le résultat (titre des stories, version de "
        "React). Le code généré doit toujours être relu, exécuté et testé, jamais copié tel quel.",
        "**Bonne pratique** : avant d'utiliser une bibliothèque, vérifier son API réelle (ici dans le SDK installé) "
        "plutôt que de faire confiance à la mémoire du modèle, qui peut être obsolète.",
        "**Responsabilité** : les décisions (sujet, fournisseur, validation) restent celles de l'étudiant, qui doit "
        "comprendre chaque fichier pour le défendre.",
    ])

    # ----- 9. tests
    page_break(doc)
    doc.add_heading("9. Tests", level=1)
    para(doc, "Les tests E2E sont lancés en mode `AI_MODE=fallback` : ils sont **déterministes, gratuits et "
              "sans clé API**. Le comportement « réponse de l'IA » est simulé avec `page.route()` de Playwright, "
              "ce qui permet aussi de tester les erreurs (400, 500, serveur injoignable) et l'état de chargement.")
    doc.add_heading("9.1 Tests E2E — un fichier par composant (Playwright)", level=2)
    add_table(doc, ["Composant", "Fichier", "Ce qui est vérifié", "Tests"], [
        ["Header", "`header.spec.js`", "Titre de la page, présentation des deux modules", "1"],
        ["FeatureForm", "`feature-form.spec.js`", "Champ vide / trop court refusé sans appel API, compteur, bouton Exemple, envoi du JSON", "5"],
        ["UserStoryList", "`user-story-list.spec.js`", "Masquée au départ, format « En tant que… », critères, réponse IA simulée", "3"],
        ["TaskBreakdown", "`task-breakdown.spec.js`", "Découpage de la story choisie, total = somme des heures, réponse IA simulée, réinitialisation", "3"],
        ["StatusBanner", "`status-banner.spec.js`", "Badge IA / fallback, nom du modèle, chargement, erreurs 400 / 500 / réseau", "7"],
        ["Parcours complet", "`full-flow.spec.js`", "Fonctionnalité → stories → tâches → validation, avec captures", "1"],
    ], [3, 4, 7.5, 1.5])
    para(doc, "Résultat : **20 tests réussis sur 20** (Chromium).")
    doc.add_heading("9.2 Tests API (node:test + supertest)", level=2)
    para(doc, "**15 tests réussis sur 15** : santé de l'API, entrée vide ou trop longue (400), JSON mal formé (400 "
              "sans trace), format des stories et des tâches, cohérence du total d'heures, masquage des données "
              "personnelles, bornage des estimations de l'IA, rejet d'une sortie hors schéma, et la chaîne de fournisseurs (relais de Groq quand OpenRouter renvoie 429, fallback local quand les deux échouent) avec un `fetch` simulé.")
    code_block(doc, """npm run test:api    # 15 tests API
npm run test:e2e    # 20 tests E2E (démarre backend + frontend automatiquement)""")

    # ----- 10. captures
    page_break(doc)
    doc.add_heading("10. Captures d'écran", level=1)
    para(doc, "Captures générées automatiquement par le test `full-flow.spec.js` (mode local).")
    for name, caption in (
        ("2-user-stories.png", "Figure 3 — Module 1 : user stories générées à partir d'une description"),
        ("3-taches.png", "Figure 4 — Module 2 : découpage de la story choisie en tâches estimées"),
        ("4-validation.png", "Figure 5 — Validation : description trop courte refusée"),
    ):
        figure(doc, SHOTS / name, caption, 13.5)

    # ----- 11. conclusion
    page_break(doc)
    doc.add_heading("11. Conclusion et perspectives", level=1)
    para(doc, "AI Task Planner montre l'usage de l'IA générative à deux niveaux : **dans le produit** (deux modules "
              "qui automatisent la spécification et la planification) et **dans le processus** (spécification, "
              "conception, code, tests et documentation produits avec un assistant IA, sous contrôle humain). "
              "Les exigences du cahier des charges sont couvertes : données personnelles masquées, sortie validée, "
              "erreurs d'API gérées, et chaque composant testé de bout en bout.")
    para(doc, "Perspectives :")
    bullets(doc, [
        "Sauvegarder les projets dans une base de données (SQLite ou PostgreSQL).",
        "Exporter les tâches vers un outil de gestion (Trello, Jira) ou en CSV.",
        "Déployer l'application (Vercel pour le frontend, Render pour le backend) avec une intégration continue "
        "GitHub Actions qui lance les 35 tests à chaque push.",
        "Permettre de modifier une story avant de la découper.",
    ])
    doc.add_heading("Annexe — Lancer le projet", level=2)
    code_block(doc, """npm run setup                       # installation
cp backend/.env.example backend/.env  # puis ANTHROPIC_API_KEY=... (facultatif)
npm run dev                         # http://localhost:5173
npm test                            # tests API + E2E""")

    # Demande à Word de mettre à jour la table des matières à l'ouverture du fichier.
    update_fields = OxmlElement("w:updateFields")
    update_fields.set(qn("w:val"), "true")
    doc.settings.element.append(update_fields)

    doc.save(OUTPUT)
    print(f"Rapport généré : {OUTPUT}")


if __name__ == "__main__":
    build()
