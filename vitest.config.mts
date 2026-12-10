import { defineConfig } from "vitest/config";

// Tests für das Analysemodul (src/analysis) – laufen in Node, ohne Word/Office.js.
export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
  },
});
