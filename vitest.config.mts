import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      // The engine and the API: everything that decides what a plan contains.
      include: ["lib/**/*.ts", "prompts/**/*.ts", "app/api/**/*.ts"],
      // Browser-only helpers (animation setup, landing copy) are exercised by the UI, not unit tests.
      exclude: ["lib/gsap.ts", "lib/landing.ts", "lib/site.ts"],
      reporter: ["text-summary", "text"],
    },
  },
});
