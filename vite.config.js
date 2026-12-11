import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const pkg = id.match(/node_modules[\\/]((?:@[^\\/]+[\\/])?[^\\/]+)/)?.[1];
          if (!pkg) return;
          if (/^@?firebase/.test(pkg)) return "firebase-vendor";
          if (/^(react|react-dom|react-router|react-router-dom|scheduler)$/.test(pkg)) {
            return "react-vendor";
          }
          // Charts are left out: they load only with the Statistics page.
        }
      }
    }
  }
});