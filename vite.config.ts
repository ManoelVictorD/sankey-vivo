import react from "@vitejs/plugin-react";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

// Preload das fontes latinas em uso (CLS, auditoria 29/12/2026): sem ele
// o navegador só descobre os woff2 depois de baixar e ler o CSS, e a
// troca da fonte de reserva pela Montserrat/Inter deslocava a página
// sob rede lenta. Só o subconjunto latino dos pesos usados, na ordem
// em que aparecem na tela; os demais subconjuntos seguem sob demanda
// pelo unicode-range do Fontsource.
const FONTES_PRELOAD = [
  "montserrat-latin-800-normal",
  "inter-latin-400-normal",
  "inter-latin-600-normal",
  "montserrat-latin-700-normal",
  "inter-latin-700-normal",
];

function preloadFontes(): Plugin {
  return {
    name: "preload-fontes-latinas",
    transformIndexHtml(_html, ctx) {
      if (!ctx.bundle) return [];
      const arquivos = Object.keys(ctx.bundle);
      return FONTES_PRELOAD.flatMap((prefixo) => {
        const arquivo = arquivos.find(
          (nome) => nome.includes(prefixo) && nome.endsWith(".woff2"),
        );
        if (!arquivo) return [];
        return [
          {
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              crossorigin: true,
              href: `./${arquivo}`,
            },
            injectTo: "head" as const,
          },
        ];
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadFontes()],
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
