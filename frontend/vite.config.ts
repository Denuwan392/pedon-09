import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const AZURE_API_ORIGIN =
  process.env.VITE_AZURE_API_ORIGIN ??
  "https://pedon-09-api.victorioussand-63374a30.eastasia.azurecontainerapps.io";

const ALLOWED_PROXY_ROUTES = [
  "/api/health",
  "/api/ready",
  "/api/model/info",
  "/api/model/metrics",
  "/api/model/importance",
  "/api/predict",
  "/api/explain",
];

const proxy = Object.fromEntries(
  ALLOWED_PROXY_ROUTES.map((route) => [
    route,
    {
      target: AZURE_API_ORIGIN,
      changeOrigin: true,
      rewrite: (p: string) => p.replace(/^\/api/, ""),
    },
  ]),
);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(path.dirname(fileURLToPath(import.meta.url)), "./src"),
    },
  },
  server: {
    proxy,
  },
  preview: {
    proxy,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
