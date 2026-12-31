// Passada ESP-08 a ESP-14 de 31/12/2026 (baseline A200).
// ESP-14 (MC/DC, NPR 7150.2D): decisão crítica validarSelecao, em que
// valido = período conhecido E categoria conhecida E cenário
// conhecido. Tabela: caso base (2026, todas, base) válido; cada par
// abaixo muda uma única condição e o resultado vira inválido, o que
// prova a independência das três condições. Cobertura: 3 de 3
// condições provadas nesta decisão.
// ESP-12 (SSDF PW.5.1): o padrão versionado e as ferramentas que o
// cobram continuam presentes no repositório.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validarSelecao } from "../src/lib/flow";

describe("ESP-14 MC/DC da seleção de filtros do Sankey", () => {
  it("caso base com os três identificadores conhecidos é válido", () => {
    expect(validarSelecao("2026", "todas", "base")).toEqual({
      valido: true,
      erros: [],
    });
  });

  it("período desconhecido sozinho invalida a seleção", () => {
    const r = validarSelecao("2099", "todas", "base");
    expect(r.valido).toBe(false);
    expect(r.erros).toHaveLength(1);
    expect(r.erros[0]).toContain("Período desconhecido");
  });

  it("categoria desconhecida sozinha invalida a seleção", () => {
    const r = validarSelecao("2026", "folha", "base");
    expect(r.valido).toBe(false);
    expect(r.erros).toHaveLength(1);
    expect(r.erros[0]).toContain("Categoria desconhecida");
  });

  it("cenário desconhecido sozinho invalida a seleção", () => {
    const r = validarSelecao("2026", "todas", "milagre");
    expect(r.valido).toBe(false);
    expect(r.erros).toHaveLength(1);
    expect(r.erros[0]).toContain("Cenário desconhecido");
  });
});

describe("ESP-12 padrão de codificação segura cobrado por ferramenta", () => {
  it("padrão versionado, ESLint e format-check presentes", () => {
    const padrao = readFileSync("docs/CODIFICACAO-SEGURA.md", "utf8");
    expect(padrao).toContain("PW.5.1");
    expect(padrao).toContain("validarSelecao");
    const eslint = readFileSync("eslint.config.js", "utf8");
    expect(eslint).toContain("typescript-eslint");
    const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
      scripts: Record<string, string>;
      overrides?: Record<string, string>;
    };
    expect(pkg.scripts["format-check"]).toContain("format-check.mjs");
    // A203: minimatch no mínimo 11.0.31 em toda cópia instalada.
    expect(pkg.overrides?.["minimatch"]).toBe("^11.0.31");
    const lock = readFileSync("package-lock.json", "utf8");
    expect(lock).not.toContain('"node_modules/minimatch": {
      "version": "3.');
  });
});
