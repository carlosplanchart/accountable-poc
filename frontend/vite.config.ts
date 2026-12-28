import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const apiPort = process.env.API_PORT ?? "8000";
const webPort = Number(process.env.WEB_PORT ?? "5173");

export default defineConfig({
  plugins: [react()],
  // Vite allows one dev server to a cache folder. With one for each port, the
  // end-to-end tests can run beside the app.
  cacheDir: `node_modules/.vite-${webPort}`,
  server: {
    port: webPort,
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      // Every source file counts, including those that no test loads.
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/api/schema.ts"],
      reporter: ["text"],
      thresholds: { statements: 65, branches: 65, functions: 65, lines: 65 },
    },
  },
});
