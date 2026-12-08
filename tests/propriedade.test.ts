// Testes de propriedade (fast-check) do núcleo do Sankey Vivo.
//
// Enquanto tests/flow.test.ts fixa valores concretos (o mês típico = R$ 160
// mil), aqui as propriedades têm que valer para QUALQUER combinação válida
// de período × categoria × cenário — e para qualquer entrada hostil. O
// Scorecard detecta o fast-check como fuzzer (FuzzingID), então estes
// testes também alimentam o check de fuzzing do OSSF Scorecard.

import { describe, expect, it } from "vitest";
import fc from "fast-check";
import {
  CATEGORIAS,
  CENARIOS,
  PERIODOS,
  buscarCategoria,
  buscarCenario,
  buscarPeriodo,
  construirFluxo,
  fluxoParaCSV,
  fluxoParaJSON,
  formatarBRL,
  formatarPercentual,
  linhasFluxo,
  validarSelecao,
} from "../src/lib/flow";

const periodoIdArb = fc.constantFrom(...PERIODOS.map((p) => p.id));
const categoriaIdArb = fc.constantFrom(...CATEGORIAS.map((c) => c.id));
const cenarioIdArb = fc.constantFrom(...CENARIOS.map((c) => c.id));

describe("propriedades do modelo (qualquer período × categoria × cenário)", () => {
  it("totais finitos, lucro nunca negativo, margem = lucro/receita", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const f = construirFluxo(p, cat, cen);
        for (const v of [
          f.totais.receita,
          f.totais.custos,
          f.totais.impostos,
          f.totais.investimentos,
          f.totais.lucro,
          f.totais.margemLucro,
        ]) {
          expect(Number.isFinite(v)).toBe(true);
        }
        expect(f.totais.lucro).toBeGreaterThanOrEqual(0);
        expect(f.totais.receita).toBeGreaterThan(0);
        expect(f.totais.margemLucro).toBeCloseTo(
          (f.totais.lucro / f.totais.receita) * 100,
          6,
        );
        // O lucro é residual: receita − resto, travado em zero.
        expect(f.totais.lucro).toBeCloseTo(
          Math.max(0, f.totais.receita - f.totais.custos - f.totais.impostos - f.totais.investimentos),
          6,
        );
      }),
      { numRuns: 100 },
    );
  });

  it("as participações somam 100% e o layout fica dentro da extensão", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const f = construirFluxo(p, cat, cen);
        const soma =
          f.totais.participacao.custos +
          f.totais.participacao.impostos +
          f.totais.participacao.investimentos +
          f.totais.participacao.lucro;
        expect(soma).toBeCloseTo(100, 6);
        for (const no of f.nos) {
          expect(no.x0).toBeGreaterThanOrEqual(0);
          expect(no.x1).toBeLessThanOrEqual(960);
          expect(no.y0).toBeGreaterThanOrEqual(0);
          expect(no.y1).toBeLessThanOrEqual(560);
        }
        for (const l of f.ligacoes) {
          expect(Number.isFinite(l.value)).toBe(true);
          expect(l.value).toBeGreaterThanOrEqual(0);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("a conservação vale em todo nó intermediário, em qualquer combinação", () => {
    fc.assert(
      fc.property(periodoIdArb, cenarioIdArb, (p, cen) => {
        const f = construirFluxo(p, "todas", cen);
        const entrada = new Map<string, number>();
        const saida = new Map<string, number>();
        for (const l of f.ligacoes) {
          const origem = typeof l.source === "object" ? l.source.id : String(l.source);
          const destino = typeof l.target === "object" ? l.target.id : String(l.target);
          saida.set(origem, (saida.get(origem) ?? 0) + l.value);
          entrada.set(destino, (entrada.get(destino) ?? 0) + l.value);
        }
        for (const id of ["custos", "impostos", "investimentos"]) {
          expect(entrada.get(id) ?? 0).toBeCloseTo(saida.get(id) ?? 0, 6);
        }
        expect(saida.get("receita") ?? 0).toBeCloseTo(f.totais.receita, 6);
        expect(entrada.get("lucro") ?? 0).toBeCloseTo(f.totais.lucro, 6);
      }),
      { numRuns: 100 },
    );
  });

  it("o filtro por categoria só mostra o ramo filtrado e nunca muda os totais", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const completo = construirFluxo(p, "todas", cen);
        const filtrado = construirFluxo(p, cat, cen);
        expect(filtrado.totais).toEqual(completo.totais);
        if (cat !== "todas") {
          expect(filtrado.ligacoes.length).toBeGreaterThan(0);
          for (const l of filtrado.ligacoes) {
            expect(l.categoria).toBe(cat);
          }
          expect(filtrado.nos.some((n) => n.id === "lucro")).toBe(false);
        }
      }),
      { numRuns: 100 },
    );
  });

  it("as linhas da tabela são ordenadas por valor decrescente e somam a receita", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const f = construirFluxo(p, cat, cen);
        const linhas = linhasFluxo(f);
        expect(linhas).toHaveLength(f.ligacoes.length);
        for (let i = 1; i < linhas.length; i++) {
          expect(linhas[i].valor).toBeLessThanOrEqual(linhas[i - 1].valor);
        }
        for (const l of linhas) {
          expect(l.percentualReceita).toBeCloseTo((l.valor / f.totais.receita) * 100, 6);
        }
      }),
      { numRuns: 100 },
    );
  });
});

describe("propriedades da exportação (CSV/JSON)", () => {
  it("o CSV nunca permite injeção de fórmula, em nenhuma combinação", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const csv = fluxoParaCSV(construirFluxo(p, cat, cen));
        expect(csv.split("\n")[0]).toBe("origem;destino;valor_brl;percentual_da_receita");
        expect(csv).toContain("DADOS SIMULADOS");
        for (const linha of csv.split("\n")) {
          for (const celula of linha.split(";")) {
            if (celula === "") continue;
            expect(celula[0]).not.toMatch(/^[=+\-@]/);
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  it("o JSON é válido, determinístico e traz os mesmos totais do fluxo", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        const f = construirFluxo(p, cat, cen);
        const a = fluxoParaJSON(f);
        const b = fluxoParaJSON(f);
        expect(a).toBe(b); // puro: mesma entrada, mesma saída
        const dados = JSON.parse(a) as {
          totais: { receita: number; lucro: number; margem_lucro_pct: number };
          fluxos: { valor_brl: number }[];
          aviso: string;
        };
        expect(dados.aviso).toContain("SIMULADOS");
        expect(dados.totais.receita).toBeCloseTo(f.totais.receita, 2);
        expect(dados.totais.lucro).toBeCloseTo(f.totais.lucro, 2);
        expect(dados.totais.margem_lucro_pct).toBeCloseTo(f.totais.margemLucro, 1);
        expect(dados.fluxos).toHaveLength(f.ligacoes.length);
      }),
      { numRuns: 100 },
    );
  });
});

describe("propriedades da validação fail-closed (A9/A10)", () => {
  it("string arbitrária: ou é seleção válida (e constrói), ou é inválida (e lança)", () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 40 }), (hostil) => {
        const v = validarSelecao(hostil, "todas", "base");
        if (v.valido) {
          expect(() => construirFluxo(hostil, "todas", "base")).not.toThrow();
        } else {
          expect(() => construirFluxo(hostil, "todas", "base")).toThrow();
        }
        // buscar* e validarSelecao concordam: válido só com id conhecido.
        expect(buscarPeriodo(hostil) !== undefined).toBe(v.valido);
      }),
      { numRuns: 200 },
    );
  });

  it("buscar* devolve definido exatamente para os ids conhecidos", () => {
    fc.assert(
      fc.property(periodoIdArb, categoriaIdArb, cenarioIdArb, (p, cat, cen) => {
        expect(buscarPeriodo(p)).toBeDefined();
        expect(buscarCategoria(cat)).toBeDefined();
        expect(buscarCenario(cen)).toBeDefined();
        expect(validarSelecao(p, cat, cen).valido).toBe(true);
      }),
      { numRuns: 50 },
    );
  });
});

describe("propriedades da formatação pt-BR", () => {
  it("formatarBRL sempre produz R$ com separador de milhar, sem centavos", () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1e9, noNaN: true }), (valor) => {
        const texto = formatarBRL(valor);
        expect(texto.startsWith("R$")).toBe(true);
        // Só dígitos e separador de milhar depois do símbolo: sem centavos.
        expect(texto.replace(/^R\$\s*/, "")).toMatch(/^[\d.]+$/);
        expect(texto).not.toContain(",");
      }),
      { numRuns: 200 },
    );
  });

  it("formatarPercentual sempre termina em % com vírgula decimal", () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 100, noNaN: true }), (valor) => {
        const texto = formatarPercentual(valor);
        expect(texto.endsWith("%")).toBe(true);
        expect(texto).not.toContain(".");
      }),
      { numRuns: 200 },
    );
  });
});
