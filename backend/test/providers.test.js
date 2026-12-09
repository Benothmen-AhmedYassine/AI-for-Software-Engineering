// Tests de la chaîne de fournisseurs (OpenRouter → Groq → fallback local).
// fetch est simulé : aucun appel réseau, aucune clé réelle.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { generateUserStories, providerChain } from "../src/services/planner.js";

const STORIES_JSON = JSON.stringify({
  stories: [{ title: "T", asA: "utilisateur", iWant: "faire X", soThat: "gagner du temps", acceptanceCriteria: ["a", "b"] }],
});
const FEATURE = "Les utilisateurs peuvent exporter leurs tâches en PDF";

const realFetch = globalThis.fetch;
const savedEnv = { ...process.env };
let calls;

/** Simule les API : `replies` associe un domaine à un statut HTTP (200 = réponse JSON valide). */
function mockFetch(replies) {
  globalThis.fetch = async (url, init) => {
    const host = new URL(url).hostname;
    calls.push({ host, body: JSON.parse(init.body) });
    const status = replies[host];
    if (status !== 200) return new Response("{}", { status });
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: STORIES_JSON } }] });
  };
}

beforeEach(() => {
  calls = [];
  Object.assign(process.env, {
    AI_MODE: "",
    AI_PROVIDER: "openrouter",
    OPENROUTER_API_KEY: "test-openrouter",
    GROQ_API_KEY: "test-groq",
  });
});

afterEach(() => {
  globalThis.fetch = realFetch;
  process.env = { ...savedEnv };
});

test("OpenRouter répond : Groq n'est pas appelé", async () => {
  mockFetch({ "openrouter.ai": 200, "api.groq.com": 200 });
  const res = await generateUserStories(FEATURE);
  assert.equal(res.source, "ai");
  assert.equal(res.model, "meta/muse-ember-1.1:free");
  assert.deepEqual(calls.map((c) => c.host), ["openrouter.ai"]);
});

test("OpenRouter échoue (429) : Groq prend le relais", async () => {
  mockFetch({ "openrouter.ai": 429, "api.groq.com": 200 });
  const res = await generateUserStories(FEATURE);
  assert.equal(res.source, "ai");
  assert.equal(res.model, "llama-3.3-70b-versatile");
  assert.match(res.warning, /Quota OpenRouter atteint/);
  assert.deepEqual(calls.map((c) => c.host), ["openrouter.ai", "api.groq.com"]);
  // Groq reçoit le mode JSON simple + le schéma dans le prompt système.
  assert.equal(calls[1].body.response_format.type, "json_object");
  assert.match(calls[1].body.messages[0].content, /schéma/);
});

test("OpenRouter et Groq échouent : fallback local avec les deux raisons", async () => {
  mockFetch({ "openrouter.ai": 500, "api.groq.com": 401 });
  const res = await generateUserStories(FEATURE);
  assert.equal(res.source, "fallback");
  assert.match(res.warning, /OpenRouter \(500\)/);
  assert.match(res.warning, /Clé API Groq invalide/);
});

test("sans clé Groq, la chaîne ne contient qu'OpenRouter", () => {
  delete process.env.GROQ_API_KEY;
  assert.deepEqual(providerChain(), ["openrouter"]);
  process.env.GROQ_API_KEY = "k";
  assert.deepEqual(providerChain(), ["openrouter", "groq"]);
});

test("les données personnelles sont masquées avant l'envoi au fournisseur", async () => {
  mockFetch({ "openrouter.ai": 200 });
  await generateUserStories("Envoyer un rappel à ali@test.tn chaque soir");
  const sent = calls[0].body.messages[1].content;
  assert.match(sent, /\[EMAIL\]/);
  assert.doesNotMatch(sent, /ali@test\.tn/);
});
