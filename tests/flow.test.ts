// Testes do núcleo do Sankey Vivo: layout, agregações, filtros, cenários,
// formatação em R$ e exportação. Nenhum valor aqui é "esperado por acaso":
// cada número vem do modelo em src/lib/flow.ts (mês típico = R$ 160 mil).

import { describe, expect, it } from "vitest";
import {
  ETAPAS,
  buscarPeriodo,
  construirFluxo,
  fluxoParaCSV,
  fluxoParaJSON,
  formatarBRL,
  formatarPercentual,
  linhasFluxo,
  validarSelecao,
} from "../src/lib/flow";

describe("layout do Sankey (d3-sankey)", () => {
  it("o fluxo completo tem 16 nós e 15 ligações", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    expect(fluxo.nos).toHaveLength(16);
    expect(fluxo.ligacoes).toHaveLength(15);
  });

  it("todo nó tem coordenadas dentro da extensão do layout", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    for (const no of fluxo.nos) {
      expect(no.x0).toBeGreaterThanOrEqual(0);
      expect(no.x1).toBeLessThanOrEqual(960);
      expect(no.y0).toBeGreaterThanOrEqual(0);
      expect(no.y1).toBeLessThanOrEqual(560);
      expect(no.x1 ?? 0).toBeGreaterThan(no.x0 ?? 0);
      expect(no.y1 ?? 0).toBeGreaterThan(no.y0 ?? 0);
    }
  });

  it("a conservação vale em cada nó: entra = sai (a menos do lucro, terminal)", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    const entrada = new Map<string, number>();
    const saida = new Map<string, number>();
    for (const l of fluxo.ligacoes) {
      const origem = typeof l.source === "object" ? l.source.id : String(l.source);
      const destino = typeof l.target === "object" ? l.target.id : String(l.target);
      saida.set(origem, (saida.get(origem) ?? 0) + l.value);
      entrada.set(destino, (entrada.get(destino) ?? 0) + l.value);
    }
    // Nós intermediários conservam: o que entra é o que sai.
    for (const id of ["custos", "impostos", "investimentos"]) {
      expect(entrada.get(id) ?? 0).toBeCloseTo(saida.get(id) ?? 0, 6);
    }
    // A receita distribui tudo; o lucro recebe e não repassa.
    expect(saida.get("receita") ?? 0).toBeCloseTo(fluxo.totais.receita, 6);
    expect(entrada.get("lucro") ?? 0).toBeCloseTo(fluxo.totais.lucro, 6);
    expect(saida.get("lucro") ?? 0).toBe(0);
  });

  it("a largura da ligação é proporcional ao valor", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    const porValor = [...fluxo.ligacoes].sort((a, b) => b.value - a.value);
    const porLargura = [...fluxo.ligacoes].sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
    expect(porLargura.map((l) => l.value)).toEqual(porValor.map((l) => l.value));
  });
});

describe("agregações por período", () => {
  it("o ano soma os 12 meses com o fator sazonal (receita = 160.000 × 12,61)", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    expect(fluxo.totais.receita).toBeCloseTo(160000 * 12.61, 6);
    expect(fluxo.totais.custos).toBeCloseTo(96000 * 12.61, 6);
    expect(fluxo.totais.impostos).toBeCloseTo(28000 * 12.61, 6);
    expect(fluxo.totais.investimentos).toBeCloseTo(14000 * 12.61, 6);
    expect(fluxo.totais.lucro).toBeCloseTo(22000 * 12.61, 6);
  });

  it("o trimestre soma só os seus 3 meses", () => {
    const t1 = construirFluxo("2026-T1", "todas", "base");
    // jan 0,92 + fev 0,88 + mar 1,00 = 2,80
    expect(t1.totais.receita).toBeCloseTo(160000 * 2.8, 6);
    const dez = construirFluxo("2026-12", "todas", "base");
    expect(dez.totais.receita).toBeCloseTo(160000 * 1.25, 6);
  });

  it("dezembro é maior que fevereiro (sazonalidade)", () => {
    const dez = construirFluxo("2026-12", "todas", "base");
    const fev = construirFluxo("2026-02", "todas", "base");
    expect(dez.totais.receita).toBeGreaterThan(fev.totais.receita);
  });

  it("a margem de lucro do cenário base é 13,75%", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    expect(fluxo.totais.margemLucro).toBeCloseTo(13.75, 6);
    const soma =
      fluxo.totais.participacao.custos +
      fluxo.totais.participacao.impostos +
      fluxo.totais.participacao.investimentos +
      fluxo.totais.participacao.lucro;
    expect(soma).toBeCloseTo(100, 6);
  });
});

describe("cenários", () => {
  it("o cenário otimista aumenta a receita e o lucro", () => {
    const base = construirFluxo("2026", "todas", "base");
    const otimo = construirFluxo("2026", "todas", "otimista");
    expect(otimo.totais.receita).toBeCloseTo(base.totais.receita * 1.15, 6);
    expect(otimo.totais.lucro).toBeGreaterThan(base.totais.lucro);
    expect(otimo.totais.margemLucro).toBeGreaterThan(base.totais.margemLucro);
  });

  it("o cenário pessimista encolhe o lucro mais que a receita (ele absorve o choque)", () => {
    const base = construirFluxo("2026", "todas", "base");
    const pessimo = construirFluxo("2026", "todas", "pessimista");
    expect(pessimo.totais.receita).toBeCloseTo(base.totais.receita * 0.85, 6);
    expect(pessimo.totais.lucro).toBeGreaterThan(0);
    expect(pessimo.totais.margemLucro).toBeLessThan(base.totais.margemLucro);
    expect(pessimo.lucroTravadoEmZero).toBe(false);
  });

  it("o lucro nunca fica negativo em nenhum período × cenário", () => {
    for (const periodo of ["2026", "2026-T1", "2026-02", "2026-12"]) {
      for (const cenario of ["base", "otimista", "pessimista"]) {
        const fluxo = construirFluxo(periodo, "todas", cenario);
        expect(fluxo.totais.lucro).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("filtro por categoria redesenha o fluxo", () => {
  it("filtrar custos mostra só o ramo de custos (receita → custos → subcustos)", () => {
    const fluxo = construirFluxo("2026", "custos", "base");
    expect(fluxo.ligacoes).toHaveLength(6);
    expect(fluxo.nos.map((n) => n.id).sort()).toEqual(
      ["aluguel", "custos", "fornecedores", "logistica", "marketing", "pessoal", "receita"].sort(),
    );
    expect(fluxo.nos.some((n) => n.id === "lucro")).toBe(false);
    expect(fluxo.nos.some((n) => n.id === "impostos")).toBe(false);
  });

  it("filtrar impostos mostra só o ramo de impostos", () => {
    const fluxo = construirFluxo("2026", "impostos", "base");
    expect(fluxo.ligacoes).toHaveLength(4);
    expect(fluxo.nos.some((n) => n.id === "simples")).toBe(true);
    expect(fluxo.nos.some((n) => n.id === "custos")).toBe(false);
  });

  it("filtrar investimentos mostra só o ramo de investimentos", () => {
    const fluxo = construirFluxo("2026", "investimentos", "base");
    expect(fluxo.ligacoes).toHaveLength(4);
    expect(fluxo.nos.some((n) => n.id === "tecnologia")).toBe(true);
  });

  it("o filtro não muda os totais — só o ramo exibido", () => {
    const completo = construirFluxo("2026", "todas", "base");
    const filtrado = construirFluxo("2026", "custos", "base");
    expect(filtrado.totais).toEqual(completo.totais);
  });
});

describe("validação fail-closed (A9/A10)", () => {
  it("rejeita período, categoria e cenário desconhecidos", () => {
    expect(validarSelecao("2099", "todas", "base").valido).toBe(false);
    expect(validarSelecao("2026", "juros", "base").valido).toBe(false);
    expect(validarSelecao("2026", "todas", "apocalipse").valido).toBe(false);
    expect(validarSelecao("2026", "todas", "base").valido).toBe(true);
    expect(validarSelecao("", "", "").erros).toHaveLength(3);
  });

  it("construirFluxo lança erro em vez de desenhar seleção inválida", () => {
    expect(() => construirFluxo("2099", "todas", "base")).toThrow();
    expect(() => construirFluxo("2026", "todas", "")).toThrow();
  });

  it("buscarPeriodo retorna undefined para id inexistente", () => {
    expect(buscarPeriodo("nunca")).toBeUndefined();
  });
});

describe("formatação em R$ (pt-BR)", () => {
  it("formata com símbolo, separador de milhar e sem centavos", () => {
    expect(formatarBRL(2017600)).toBe("R$ 2.017.600");
    expect(formatarBRL(0)).toBe("R$ 0");
  });

  it("formata percentual com vírgula decimal", () => {
    expect(formatarPercentual(13.75)).toBe("13,8%");
    expect(formatarPercentual(100)).toBe("100,0%");
  });
});

describe("exportação CSV/JSON", () => {
  it("o CSV tem cabeçalho, uma linha por fluxo e marca os dados como simulados", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    const csv = fluxoParaCSV(fluxo);
    const linhas = csv.split("\n");
    expect(linhas[0]).toBe("origem;destino;valor_brl;percentual_da_receita");
    expect(linhas).toHaveLength(15 + 1 + 7);
    expect(csv).toContain("DADOS SIMULADOS");
    expect(csv).toContain("Receita total;Custo");
    expect(csv).toContain("lucro_liquido");
  });

  it("o JSON é válido, traz os totais e o aviso de simulação", () => {
    const fluxo = construirFluxo("2026-T1", "todas", "otimista");
    const dados = JSON.parse(fluxoParaJSON(fluxo)) as {
      aviso: string;
      totais: { receita: number; lucro: number };
      fluxos: unknown[];
    };
    expect(dados.aviso).toContain("SIMULADOS");
    expect(dados.totais.receita).toBeCloseTo(160000 * 2.8 * 1.15, 6);
    expect(dados.totais.lucro).toBeGreaterThan(0);
    expect(dados.fluxos).toHaveLength(15);
  });

  it("as linhas da tabela somam a receita (exceto o lucro, que é o resto)", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    const linhas = linhasFluxo(fluxo);
    const saidaDaReceita = linhas
      .filter((l) => l.origem === "Receita total")
      .reduce((s, l) => s + l.valor, 0);
    expect(saidaDaReceita).toBeCloseTo(fluxo.totais.receita, 6);
  });
});

describe("a história (scrollytelling)", () => {
  it("tem 6 etapas, da receita ao lucro, cada uma com foco válido", () => {
    expect(ETAPAS).toHaveLength(6);
    expect(ETAPAS[0].foco).toBeNull();
    expect(ETAPAS[ETAPAS.length - 1].foco).toBe("lucro");
    const ids = construirFluxo("2026", "todas", "base").nos.map((n) => n.id);
    for (const etapa of ETAPAS) {
      if (etapa.foco !== null) expect(ids).toContain(etapa.foco);
    }
  });

  it("nenhuma etapa promete número que o modelo não sustenta", () => {
    const fluxo = construirFluxo("2026", "todas", "base");
    expect(fluxo.totais.receita).toBeGreaterThan(2000000);
    expect(fluxo.totais.participacao.custos).toBeCloseTo(60, 6);
    expect(fluxo.totais.participacao.impostos).toBeGreaterThan(15);
    expect(fluxo.totais.participacao.impostos).toBeLessThan(20);
  });
});
