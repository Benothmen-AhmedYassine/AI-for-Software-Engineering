import { Router } from "express";
import { validateText } from "../utils/sanitize.js";
import { generateUserStories, breakDownTasks, aiMode } from "../services/planner.js";

export const plannerRouter = Router();

plannerRouter.get("/health", (_req, res) => {
  res.json({ status: "ok", aiMode: aiMode() });
});

// Module 1 — Générateur de user stories
plannerRouter.post("/user-stories", async (req, res, next) => {
  const error = validateText(req.body?.feature, "fonctionnalité");
  if (error) return res.status(400).json({ error });
  try {
    res.json(await generateUserStories(req.body.feature));
  } catch (err) {
    next(err);
  }
});

// Module 2 — Découpage en tâches
plannerRouter.post("/tasks", async (req, res, next) => {
  const error = validateText(req.body?.userStory, "user story");
  if (error) return res.status(400).json({ error });
  try {
    res.json(await breakDownTasks(req.body.userStory));
  } catch (err) {
    next(err);
  }
});
