import express from "express";
import cors from "cors";
import { plannerRouter } from "./routes/planner.js";

/** Crée l'application Express (exportée séparément de server.js pour les tests). */
export function createApp() {
  const app = express();
  app.use(cors({ origin: ["http://localhost:5173"] }));
  app.use(express.json({ limit: "20kb" }));

  app.use("/api", plannerRouter);

  app.use((_req, res) => res.status(404).json({ error: "Route introuvable." }));

  // JSON mal formé ou erreur inattendue : jamais de stack trace renvoyée au client.
  app.use((err, _req, res, _next) => {
    if (err.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Corps de requête JSON invalide." });
    }
    console.error(err);
    res.status(500).json({ error: "Erreur interne du serveur." });
  });

  return app;
}
