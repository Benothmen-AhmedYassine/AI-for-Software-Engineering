// Tests API (node:test + supertest), en mode fallback : déterministes et sans clé API.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { maskPersonalData, validateText } from "../src/utils/sanitize.js";
import { checkTasksRules } from "../src/ai/schemas.js";

let app;
before(() => {
  process.env.AI_MODE = "fallback";
  app = createApp();
});

test("GET /api/health indique le mode IA", async () => {
  const res = await request(app).get("/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: "ok", aiMode: "fallback" });
});

test("POST /api/user-stories refuse une description vide (400)", async () => {
  const res = await request(app).post("/api/user-stories").send({ feature: "" });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /obligatoire/);
});

test("POST /api/user-stories refuse une description trop longue (400)", async () => {
  const res = await request(app).post("/api/user-stories").send({ feature: "a".repeat(2001) });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /2000/);
});

test("POST /api/user-stories renvoie des stories valides en mode fallback", async () => {
  const res = await request(app)
    .post("/api/user-stories")
    .send({ feature: "Les utilisateurs peuvent créer une liste de courses et partager la liste avec un ami" });
  assert.equal(res.status, 200);
  assert.equal(res.body.source, "fallback");
  assert.ok(res.body.stories.length >= 1 && res.body.stories.length <= 5);
  for (const story of res.body.stories) {
    assert.ok(story.title && story.asA && story.iWant && story.soThat);
    assert.ok(story.acceptanceCriteria.length >= 2);
  }
});

test("POST /api/tasks renvoie des tâches et le total d'heures", async () => {
  const res = await request(app)
    .post("/api/tasks")
    .send({ userStory: "En tant qu'utilisateur, je veux créer une liste de courses afin de m'organiser" });
  assert.equal(res.status, 200);
  assert.ok(res.body.tasks.some((t) => t.category === "test"), "au moins une tâche de test");
  const sum = res.body.tasks.reduce((s, t) => s + t.estimateHours, 0);
  assert.equal(res.body.totalHours, sum);
});

test("JSON mal formé → 400 sans stack trace", async () => {
  const res = await request(app)
    .post("/api/tasks")
    .set("Content-Type", "application/json")
    .send("{mauvais json");
  assert.equal(res.status, 400);
  assert.equal(res.body.error, "Corps de requête JSON invalide.");
});

test("maskPersonalData masque e-mails et téléphones", () => {
  const masked = maskPersonalData("Contacter ali.ben@exemple.tn ou le +216 22 333 444 pour valider");
  assert.equal(masked, "Contacter [EMAIL] ou le [TELEPHONE] pour valider");
});

test("validateText accepte un texte correct", () => {
  assert.equal(validateText("Une fonctionnalité correcte", "x"), null);
});

test("checkTasksRules borne et arrondit les estimations de l'IA", () => {
  const tasks = checkTasksRules({
    tasks: [
      { title: "A", category: "test", estimateHours: 40, priority: "haute" },
      { title: "B", category: "doc", estimateHours: 0.2, priority: "basse" },
      { title: "C", category: "backend", estimateHours: 2.3, priority: "moyenne" },
    ],
  });
  assert.deepEqual(tasks.map((t) => t.estimateHours), [16, 0.5, 2.5]);
});

test("checkTasksRules rejette une sortie IA hors schéma", () => {
  assert.throws(() => checkTasksRules({ tasks: [{ title: "A", category: "cuisine", estimateHours: 1, priority: "haute" }] }));
});
