import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 950,
    ...(mode === "offline"
      ? {
          outDir: "offline-build",
          assetsInlineLimit: 100000,
          modulePreload: false,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {}),
  },
}));
