// Testes adversários (A21, versão local): entradas hostis contra a interface
// e o modelo. O app não tem back-end nem entrada de texto livre — a superfície
// é a seleção de filtros — então os vetores miram nela e na renderização.

import { describe, expect, it } from "vitest";
import { construirFluxo, fluxoParaCSV, fluxoParaJSON, validarSelecao } from "../src/lib/flow";

describe("vetores adversários contra os filtros", () => {
  const hostis = [
    "2026'; DROP TABLE fluxos; --",
    "<script>alert(1)</script>",
    "../../etc/passwd",
    "2026\nContent-Type: text/html",
    "base\u0000",
    "todas OR 1=1",
    "2026-T1\x00",
    "999999999999999999999999",
    " 2026 ",
    "BASE",
  ];

  it("nenhuma entrada hostil é aceita como seleção válida", () => {
    for (const h of hostis) {
      expect(validarSelecao(h, "todas", "base").valido).toBe(false);
      expect(validarSelecao("2026", h, "base").valido).toBe(false);
      expect(validarSelecao("2026", "todas", h).valido).toBe(false);
    }
  });

  it("nenhuma entrada hostil constrói fluxo — sempre lança erro, nunca usa o valor", () => {
    for (const h of hostis) {
      expect(() => construirFluxo(h, "todas", "base")).toThrow();
      expect(() => construirFluxo("2026", h, "base")).toThrow();
      expect(() => construirFluxo("2026", "todas", h)).toThrow();
    }
  });

  it("o CSV/JSON nunca ecoa a entrada hostil (nada do que o usuário digitou vaza para o arquivo)", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    const csv = fluxoParaCSV(fluxo);
    const json = fluxoParaJSON(fluxo);
    for (const h of hostis) {
      expect(csv).not.toContain(h);
      expect(json).not.toContain(h);
    }
  });

  it("o CSV não permite injeção de fórmula: nenhuma célula começa com =, +, - ou @", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    for (const linha of fluxoParaCSV(fluxo).split("\n")) {
      for (const celula of linha.split(";")) {
        if (celula === "") continue; // linha em branco separadora do rodapé
        expect(celula[0]).not.toMatch(/^[=+\-@]/);
      }
    }
  });

  it("valores extremos não quebram o modelo: período de 1 mês no pessimista continua consistente", () => {
    const fluxo = construirFluxo("2026-02", "todas", "pessimista");
    expect(Number.isFinite(fluxo.totais.receita)).toBe(true);
    expect(Number.isFinite(fluxo.totais.lucro)).toBe(true);
    expect(fluxo.totais.lucro).toBeGreaterThan(0);
    for (const l of fluxo.ligacoes) {
      expect(Number.isFinite(l.value)).toBe(true);
      expect(l.value).toBeGreaterThan(0);
    }
  });
});
