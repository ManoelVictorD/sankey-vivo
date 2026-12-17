// Testes antecipatórios (A109): metamórfico, golden e combinatorial.
import { describe, expect, it } from "vitest";
import { construirFluxo } from "../src/lib/flow";

describe("antecipatório metamórfico: otimista nunca lucra menos que pessimista", () => {
  it("lucro otimista >= base >= pessimista", () => {
    const base = construirFluxo("2026", "todas", "base").totais.lucro;
    const otimo = construirFluxo("2026", "todas", "otimista").totais.lucro;
    const pessimo = construirFluxo("2026", "todas", "pessimista").totais.lucro;
    expect(otimo).toBeGreaterThanOrEqual(base);
    expect(base).toBeGreaterThanOrEqual(pessimo);
  });
});

describe("antecipatório golden: participações somam 100%", () => {
  it("custos+impostos+investimentos+lucro = 100% da receita", () => {
    const { participacao } = construirFluxo("2026", "todas", "base").totais;
    const soma =
      participacao.custos + participacao.impostos + participacao.investimentos + participacao.lucro;
    expect(soma).toBeCloseTo(100, 6);
  });
});

describe("antecipatório combinatorial: períodos × categorias × cenários", () => {
  it("lucro nunca negativo e receita sempre positiva", () => {
    for (const periodo of ["2026", "2026-T1", "2026-02", "2026-12"]) {
      for (const categoria of ["todas", "custos", "impostos", "investimentos"] as const) {
        for (const cenario of ["base", "otimista", "pessimista"] as const) {
          const fluxo = construirFluxo(periodo, categoria, cenario);
          expect(fluxo.totais.lucro).toBeGreaterThanOrEqual(0);
          expect(fluxo.totais.receita).toBeGreaterThan(0);
        }
      }
    }
  });
});
