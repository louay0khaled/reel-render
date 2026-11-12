import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Static, self-contained build: the frame driver serves dist/ over a local
// loopback server and screenshots one deterministic frame per ?f= index.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { outDir: "dist", assetsInlineLimit: 100000000 },
});
