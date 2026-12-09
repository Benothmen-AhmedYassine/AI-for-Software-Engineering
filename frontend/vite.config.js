import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Le proxy redirige /api vers le backend Express : pas de problème CORS en développement.
// API_PORT permet aux tests E2E d'utiliser un autre port que le serveur de développement.
const apiPort = process.env.API_PORT || 3001;

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.WEB_PORT) || 5173,
    strictPort: true,
    proxy: { "/api": `http://localhost:${apiPort}` },
  },
});
