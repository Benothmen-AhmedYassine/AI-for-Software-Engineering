import "dotenv/config";
import { createApp } from "./app.js";
import { aiMode } from "./services/planner.js";

const PORT = Number(process.env.PORT) || 3001;

createApp().listen(PORT, () => {
  console.log(`API AI Task Planner sur http://localhost:${PORT} (mode IA : ${aiMode()})`);
});
