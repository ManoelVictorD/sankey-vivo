import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  base: "./",
  server: {
    port: 5173,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      reporter: ['text-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', '**/*.test.*', '**/__tests__/**'],
      // Elevação onda 7 (16/12/2026): thresholds ratchet no piso medido
      // (statements/branches/functions/lines); meta >=90/85/90/90.
      thresholds: { statements: 43, branches: 32, functions: 78, lines: 42 },
    },
  },
});
