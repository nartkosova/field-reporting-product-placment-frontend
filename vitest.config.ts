import { defineConfig } from "vitest/config";

// Separate from vite.config.ts so tests skip the PWA and Tailwind plugins.
export default defineConfig({
  test: { include: ["src/**/*.test.ts"] },
});
