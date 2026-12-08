// sankey-vivo — modelo de dados do fluxo financeiro (SIMULADO).
//
// Todos os valores abaixo são SINTÉTICOS, criados para demonstração: uma PME
// brasileira fictícia ("Mercado São José", comércio varejista) com receita
// mensal de referência de R$ 160 mil. Nenhum número aqui é real, nenhum dado
// de empresa verdadeira foi usado. A tela e o README deixam isso explícito.

import { sankey, type SankeyLink, type SankeyNode } from "d3-sankey";

export type GrupoId = "receita" | "custos" | "impostos" | "investimentos" | "lucro";
export type CategoriaId = "todas" | "custos" | "impostos" | "investimentos";
export type CenarioId = "base" | "otimista" | "pessimista";

export interface Mes {
  id: string;
  rotulo: string;
  /** Fator sazonal do mês (1,00 = mês típico). */
  fator: number;
}

export const MESES: Mes[] = [
  { id: "2026-01", rotulo: "jan/2026", fator: 0.92 },
  { id: "2026-02", rotulo: "fev/2026", fator: 0.88 },
  { id: "2026-03", rotulo: "mar/2026", fator: 1.0 },
  { id: "2026-04", rotulo: "abr/2026", fator: 1.02 },
  { id: "2026-05", rotulo: "mai/2026", fator: 1.05 },
  { id: "2026-06", rotulo: "jun/2026", fator: 1.08 },
  { id: "2026-07", rotulo: "jul/2026", fator: 1.1 },
  { id: "2026-08", rotulo: "ago/2026", fator: 1.06 },
  { id: "2026-09", rotulo: "set/2026", fator: 1.02 },
  { id: "2026-10", rotulo: "out/2026", fator: 1.08 },
  { id: "2026-11", rotulo: "nov/2026", fator: 1.15 },
  { id: "2026-12", rotulo: "dez/2026", fator: 1.25 },
];

export interface Periodo {
  id: string;
  rotulo: string;
  meses: string[];
}

const MESES_IDS = MESES.map((m) => m.id);

export const PERIODOS: Periodo[] = [
  { id: "2026", rotulo: "Ano de 2026", meses: MESES_IDS },
  { id: "2026-T1", rotulo: "1º trimestre de 2026", meses: MESES_IDS.slice(0, 3) },
  { id: "2026-T2", rotulo: "2º trimestre de 2026", meses: MESES_IDS.slice(3, 6) },
  { id: "2026-T3", rotulo: "3º trimestre de 2026", meses: MESES_IDS.slice(6, 9) },
  { id: "2026-T4", rotulo: "4º trimestre de 2026", meses: MESES_IDS.slice(9, 12) },
  ...MESES.map((m) => ({ id: m.id, rotulo: m.rotulo, meses: [m.id] })),
];

export interface Categoria {
  id: CategoriaId;
  rotulo: string;
}

export const CATEGORIAS: Categoria[] = [
  { id: "todas", rotulo: "Todas as categorias" },
  { id: "custos", rotulo: "Custos operacionais" },
  { id: "impostos", rotulo: "Impostos e encargos" },
  { id: "investimentos", rotulo: "Investimentos" },
];

export interface Cenario {
  id: CenarioId;
  rotulo: string;
  descricao: string;
  /** Multiplicadores aplicados ao fluxo de cada grupo. */
  multiplicadores: Record<GrupoId, number>;
}

export const CENARIOS: Cenario[] = [
  {
    id: "base",
    rotulo: "Cenário base",
    descricao: "O fluxo como está hoje: receita típica, custos sob controle.",
    multiplicadores: { receita: 1, custos: 1, impostos: 1, investimentos: 1, lucro: 1 },
  },
  {
    id: "otimista",
    rotulo: "Cenário otimista",
    descricao: "Vendas 15% maiores, com custos e tributos acompanhando o volume.",
    multiplicadores: { receita: 1.15, custos: 1.05, impostos: 1.12, investimentos: 1.2, lucro: 1 },
  },
  {
    id: "pessimista",
    rotulo: "Cenário pessimista",
    descricao: "Vendas 15% menores. O lucro encolhe — é ele que absorve o choque.",
    multiplicadores: { receita: 0.85, custos: 0.98, impostos: 0.88, investimentos: 0.7, lucro: 1 },
  },
];

export interface NoInfo {
  id: string;
  rotulo: string;
  grupo: GrupoId;
  descricao: string;
}

export const NOS: NoInfo[] = [
  { id: "receita", rotulo: "Receita total", grupo: "receita", descricao: "Tudo o que a empresa fatura no período." },
  { id: "custos", rotulo: "Custos operacionais", grupo: "custos", descricao: "O custo de manter a loja aberta e vendendo." },
  { id: "impostos", rotulo: "Impostos e encargos", grupo: "impostos", descricao: "Tributos e encargos sobre a operação." },
  { id: "investimentos", rotulo: "Investimentos", grupo: "investimentos", descricao: "Dinheiro aplicado para a empresa crescer." },
  { id: "lucro", rotulo: "Lucro líquido", grupo: "lucro", descricao: "O que sobra depois de pagar tudo." },
  { id: "pessoal", rotulo: "Pessoal", grupo: "custos", descricao: "Salários, benefícios e encargos da equipe." },
  { id: "fornecedores", rotulo: "Fornecedores", grupo: "custos", descricao: "Compra de mercadorias para revenda." },
  { id: "aluguel", rotulo: "Aluguel", grupo: "custos", descricao: "Aluguel do ponto comercial." },
  { id: "marketing", rotulo: "Marketing", grupo: "custos", descricao: "Divulgação, promoções e redes sociais." },
  { id: "logistica", rotulo: "Logística", grupo: "custos", descricao: "Entregas, fretes e embalagens." },
  { id: "simples", rotulo: "Simples Nacional", grupo: "impostos", descricao: "Guia única do Simples Nacional." },
  { id: "icms", rotulo: "ICMS", grupo: "impostos", descricao: "Imposto sobre a circulação de mercadorias." },
  { id: "inss", rotulo: "INSS patronal", grupo: "impostos", descricao: "Contribuição patronal sobre a folha." },
  { id: "equipamentos", rotulo: "Equipamentos", grupo: "investimentos", descricao: "Freezers, balcões e reposição de máquinas." },
  { id: "tecnologia", rotulo: "Tecnologia", grupo: "investimentos", descricao: "Sistema de gestão, site e meios de pagamento." },
  { id: "capacitacao", rotulo: "Capacitação", grupo: "investimentos", descricao: "Treinamento da equipe e cursos." },
];

export const CORES_GRUPO: Record<GrupoId, string> = {
  receita: "#5B21B6",
  custos: "#D97706",
  impostos: "#7C3AED",
  investimentos: "#B45309",
  lucro: "#15803D",
};

interface LigacaoBase {
  origem: string;
  destino: string;
  /** Valor mensal de referência (mês com fator 1,00), em reais. */
  valorMensal: number;
  /** Grupo que define o multiplicador de cenário desta ligação. */
  grupo: GrupoId;
  /** Categoria do filtro a que esta ligação pertence. */
  categoria: CategoriaId | "lucro";
}

/**
 * O mês típico fecha: receita 160.000 = custos 96.000 + impostos 28.000 +
 * investimentos 14.000 + lucro 22.000. Cada subgrupo soma exatamente o grupo.
 */
const LIGACOES_BASE: LigacaoBase[] = [
  { origem: "receita", destino: "custos", valorMensal: 96000, grupo: "custos", categoria: "custos" },
  { origem: "receita", destino: "impostos", valorMensal: 28000, grupo: "impostos", categoria: "impostos" },
  { origem: "receita", destino: "investimentos", valorMensal: 14000, grupo: "investimentos", categoria: "investimentos" },
  { origem: "receita", destino: "lucro", valorMensal: 22000, grupo: "lucro", categoria: "lucro" },
  { origem: "custos", destino: "pessoal", valorMensal: 42000, grupo: "custos", categoria: "custos" },
  { origem: "custos", destino: "fornecedores", valorMensal: 30000, grupo: "custos", categoria: "custos" },
  { origem: "custos", destino: "aluguel", valorMensal: 12000, grupo: "custos", categoria: "custos" },
  { origem: "custos", destino: "marketing", valorMensal: 7000, grupo: "custos", categoria: "custos" },
  { origem: "custos", destino: "logistica", valorMensal: 5000, grupo: "custos", categoria: "custos" },
  { origem: "impostos", destino: "simples", valorMensal: 16000, grupo: "impostos", categoria: "impostos" },
  { origem: "impostos", destino: "icms", valorMensal: 7000, grupo: "impostos", categoria: "impostos" },
  { origem: "impostos", destino: "inss", valorMensal: 5000, grupo: "impostos", categoria: "impostos" },
  { origem: "investimentos", destino: "equipamentos", valorMensal: 7000, grupo: "investimentos", categoria: "investimentos" },
  { origem: "investimentos", destino: "tecnologia", valorMensal: 4000, grupo: "investimentos", categoria: "investimentos" },
  { origem: "investimentos", destino: "capacitacao", valorMensal: 3000, grupo: "investimentos", categoria: "investimentos" },
];

export interface Totais {
  receita: number;
  custos: number;
  impostos: number;
  investimentos: number;
  lucro: number;
  /** Margem de lucro líquido, em %. */
  margemLucro: number;
  /** Participação de cada destino na receita, em %. */
  participacao: Record<GrupoId, number>;
}

/**
 * Dado de ligação que o usuário entrega ao gerador de layout. Não declara
 * `source`/`target`: eles já vivem em `SankeyLinkMinimal` como
 * `number | string | SankeyNode` — redeclarar como `string` colapsaria a
 * união e o layout deixaria de tipar os nós resolvidos.
 */
export interface LigacaoDatum {
  value: number;
  categoria: CategoriaId | "lucro";
}

export interface NoLayout extends SankeyNode<NoInfo, LigacaoDatum> {
  info: NoInfo;
}

export type LigacaoLayout = SankeyLink<NoInfo, LigacaoDatum>;

export interface Fluxo {
  periodo: Periodo;
  categoria: Categoria;
  cenario: Cenario;
  nos: NoLayout[];
  ligacoes: LigacaoLayout[];
  totais: Totais;
  /** true quando o lucro residual ficou negativo e foi travado em zero. */
  lucroTravadoEmZero: boolean;
}

export function buscarPeriodo(id: string): Periodo | undefined {
  return PERIODOS.find((p) => p.id === id);
}

export function buscarCategoria(id: string): Categoria | undefined {
  return CATEGORIAS.find((c) => c.id === id);
}

export function buscarCenario(id: string): Cenario | undefined {
  return CENARIOS.find((c) => c.id === id);
}

/**
 * Valida a seleção de filtros. Falha fechada: qualquer id desconhecido é
 * erro — a interface volta aos padrões em vez de desenhar um fluxo inválido.
 */
export function validarSelecao(
  periodoId: string,
  categoriaId: string,
  cenarioId: string,
): { valido: boolean; erros: string[] } {
  const erros: string[] = [];
  if (!buscarPeriodo(periodoId)) erros.push(`Período desconhecido: ${periodoId}`);
  if (!buscarCategoria(categoriaId)) erros.push(`Categoria desconhecida: ${categoriaId}`);
  if (!buscarCenario(cenarioId)) erros.push(`Cenário desconhecido: ${cenarioId}`);
  return { valido: erros.length === 0, erros };
}

function fatorPeriodo(periodo: Periodo): number {
  return periodo.meses.reduce((soma, mesId) => {
    const mes = MESES.find((m) => m.id === mesId);
    return soma + (mes ? mes.fator : 0);
  }, 0);
}

/** Monta o fluxo agregado para um período, categoria e cenário. */
export function construirFluxo(periodoId: string, categoriaId: string, cenarioId: string): Fluxo {
  const periodo = buscarPeriodo(periodoId);
  const categoria = buscarCategoria(categoriaId);
  const cenario = buscarCenario(cenarioId);
  if (!periodo || !categoria || !cenario) {
    throw new Error("Seleção inválida: período, categoria ou cenário desconhecido.");
  }

  const fator = fatorPeriodo(periodo);
  const mult = cenario.multiplicadores;

  // Totais por grupo (o lucro é residual: receita menos todo o resto).
  const receita = 160000 * fator * mult.receita;
  const custos = 96000 * fator * mult.custos;
  const impostos = 28000 * fator * mult.impostos;
  const investimentos = 14000 * fator * mult.investimentos;
  let lucro = receita - custos - impostos - investimentos;
  let lucroTravadoEmZero = false;
  if (lucro < 0) {
    lucro = 0;
    lucroTravadoEmZero = true;
  }

  const valoresPorGrupo: Record<GrupoId, number> = {
    receita,
    custos,
    impostos,
    investimentos,
    lucro,
  };

  // Ligações com valor agregado; a ligação receita → lucro usa o residual.
  const ligacoesValoradas = LIGACOES_BASE.map((base) => {
    let valor: number;
    if (base.origem === "receita" && base.destino === "lucro") {
      valor = lucro;
    } else if (base.origem === "receita") {
      valor = valoresPorGrupo[base.grupo];
    } else {
      valor = base.valorMensal * fator * mult[base.grupo];
    }
    return { ...base, valor };
  }).filter((l) => categoria.id === "todas" || l.categoria === categoria.id);

  // O filtro por categoria pode zerar o lucro (ele não pertence a nenhuma
  // categoria de destino) — nesse caso o fluxo mostra só o ramo filtrado.
  const nosUsados = new Set<string>();
  for (const l of ligacoesValoradas) {
    nosUsados.add(l.origem);
    nosUsados.add(l.destino);
  }
  const nosInfo = NOS.filter((n) => nosUsados.has(n.id));

  const gerador = sankey<NoInfo, LigacaoDatum>()
    .nodeId((d) => d.id)
    .nodeWidth(24)
    .nodePadding(18)
    .extent([
      [0, 0],
      [960, 560],
    ]);

    const resultado = gerador({
    nodes: nosInfo.map((info) => ({ ...info })),
    links: ligacoesValoradas.map((l) => ({
      source: l.origem,
      target: l.destino,
      value: l.valor,
      categoria: l.categoria,
    })),
  });

  // O d3-sankey pode devolver a coordenada do último nó 1e-13 além da
  // extensão (erro de ponto flutuante: y1 = 560.0000000000001 — achado
  // pelos testes de propriedade em 2026-12-08, caso 2026-10/custos/base).
  // A trava aqui garante o invariante "todo nó dentro da extensão" para
  // qualquer combinação — sem efeito visual (sub-pixel).
  const nos: NoLayout[] = resultado.nodes.map((n) => ({
    ...n,
    x0: Math.max(0, Math.min(960, n.x0 ?? 0)),
    x1: Math.max(0, Math.min(960, n.x1 ?? 0)),
    y0: Math.max(0, Math.min(560, n.y0 ?? 0)),
    y1: Math.max(0, Math.min(560, n.y1 ?? 0)),
    info: NOS.find((x) => x.id === n.id) ?? n,
  }));
  const ligacoes: LigacaoLayout[] = resultado.links.map((l) => ({
    ...l,
    y0: Math.max(0, Math.min(560, l.y0 ?? 0)),
    y1: Math.max(0, Math.min(560, l.y1 ?? 0)),
  }));

  const totais: Totais = {
    receita,
    custos,
    impostos,
    investimentos,
    lucro,
    margemLucro: receita > 0 ? (lucro / receita) * 100 : 0,
    participacao: {
      receita: 100,
      custos: receita > 0 ? (custos / receita) * 100 : 0,
      impostos: receita > 0 ? (impostos / receita) * 100 : 0,
      investimentos: receita > 0 ? (investimentos / receita) * 100 : 0,
      lucro: receita > 0 ? (lucro / receita) * 100 : 0,
    },
  };

  return { periodo, categoria, cenario, nos, ligacoes, totais, lucroTravadoEmZero };
}

/** Linhas da tabela de fluxos (origem → destino), para a tabela e o CSV. */
export interface LinhaFluxo {
  origem: string;
  destino: string;
  valor: number;
  percentualReceita: number;
}

export function linhasFluxo(fluxo: Fluxo): LinhaFluxo[] {
  const rotulo = (id: string) => NOS.find((n) => n.id === id)?.rotulo ?? id;
  return fluxo.ligacoes
    .map((l) => ({
      origem: rotulo(typeof l.source === "object" ? l.source.id : String(l.source)),
      destino: rotulo(typeof l.target === "object" ? l.target.id : String(l.target)),
      valor: l.value,
      percentualReceita:
        fluxo.totais.receita > 0 ? (l.value / fluxo.totais.receita) * 100 : 0,
    }))
    .sort((a, b) => b.valor - a.valor);
}

export function formatarBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

export function formatarBRLExato(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

export function formatarPercentual(valor: number): string {
  return `${valor.toFixed(1).replace(".", ",")}%`;
}

function numeroCSV(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

/** Exporta o fluxo em CSV (separador `;`, padrão pt-BR). */
export function fluxoParaCSV(fluxo: Fluxo): string {
  const linhas = [
    "origem;destino;valor_brl;percentual_da_receita",
    ...linhasFluxo(fluxo).map(
      (l) => `${l.origem};${l.destino};${numeroCSV(l.valor)};${l.percentualReceita.toFixed(1).replace(".", ",")}`,
    ),
    "",
    `receita_total;${numeroCSV(fluxo.totais.receita)}`,
    `lucro_liquido;${numeroCSV(fluxo.totais.lucro)}`,
    `margem_lucro_pct;${fluxo.totais.margemLucro.toFixed(1).replace(".", ",")}`,
    `periodo;${fluxo.periodo.rotulo}`,
    `cenario;${fluxo.cenario.rotulo}`,
    "fonte;DADOS SIMULADOS — Mercado São José (empresa fictícia)",
  ];
  return linhas.join("\n");
}

/** Exporta o fluxo em JSON estruturado. */
export function fluxoParaJSON(fluxo: Fluxo): string {
  return JSON.stringify(
    {
      projeto: "sankey-vivo",
      aviso: "DADOS SIMULADOS — empresa fictícia, valores ilustrativos.",
      periodo: fluxo.periodo.rotulo,
      categoria: fluxo.categoria.rotulo,
      cenario: fluxo.cenario.rotulo,
      totais: {
        receita: Number(fluxo.totais.receita.toFixed(2)),
        custos: Number(fluxo.totais.custos.toFixed(2)),
        impostos: Number(fluxo.totais.impostos.toFixed(2)),
        investimentos: Number(fluxo.totais.investimentos.toFixed(2)),
        lucro: Number(fluxo.totais.lucro.toFixed(2)),
        margem_lucro_pct: Number(fluxo.totais.margemLucro.toFixed(1)),
      },
      fluxos: linhasFluxo(fluxo).map((l) => ({
        origem: l.origem,
        destino: l.destino,
        valor_brl: Number(l.valor.toFixed(2)),
        percentual_da_receita: Number(l.percentualReceita.toFixed(1)),
      })),
    },
    null,
    2,
  );
}

/** Etapas do scrollytelling: a história que a câmera percorre. */
export interface EtapaHistoria {
  id: string;
  rotulo: string;
  titulo: string;
  texto: string;
  /** Nó em foco nesta etapa (null = visão geral). */
  foco: string | null;
}

export const ETAPAS: EtapaHistoria[] = [
  {
    id: "visao-geral",
    rotulo: "Etapa 1 de 6",
    titulo: "Para onde vai o dinheiro?",
    texto:
      "Toda a receita da empresa entra por um único cano — e se divide em quatro destinos. Neste Sankey, a largura de cada faixa é o valor: quanto mais larga, mais dinheiro passa por ali. Role para percorrer o fluxo.",
    foco: null,
  },
  {
    id: "receita",
    rotulo: "Etapa 2 de 6",
    titulo: "A receita entra",
    texto:
      "Tudo começa no faturamento: vendas do mês, no balcão e na entrega. É o único lugar de onde o dinheiro vem — por isso cada real gasto aqui dentro precisa ser justificado. No ano, a receita simulada passa de R$ 2 milhões.",
    foco: "receita",
  },
  {
    id: "custos",
    rotulo: "Etapa 3 de 6",
    titulo: "Custos operacionais: o maior cano",
    texto:
      "Seis em cada dez reais vão para manter a loja funcionando. Pessoal é a maior fatia — quase metade dos custos — seguida pelos fornecedores. É aqui que um pequeno vazamento vira um rombo no fim do mês.",
    foco: "custos",
  },
  {
    id: "impostos",
    rotulo: "Etapa 4 de 6",
    titulo: "Impostos e encargos",
    texto:
      "Quase um quinto da receita vira tributo: o Simples Nacional leva a maior parte, com ICMS e INSS patronal completando a conta. Não é escolha — é obrigação. Mas entender o tamanho dela muda a precificação.",
    foco: "impostos",
  },
  {
    id: "investimentos",
    rotulo: "Etapa 5 de 6",
    titulo: "Investimentos: o dinheiro que volta",
    texto:
      "Menos de um décimo da receita é reinvestido: equipamentos, tecnologia e capacitação da equipe. É a menor faixa do fluxo — e a que decide se a empresa cresce ou só sobrevive.",
    foco: "investimentos",
  },
  {
    id: "lucro",
    rotulo: "Etapa 6 de 6",
    titulo: "O que sobra: o lucro",
    texto:
      "Depois de pagar custos, impostos e investimentos, sobra o lucro líquido — cerca de 14% da receita no cenário base. Ele é o amortecedor: quando as vendas caem, é ele que encolhe primeiro. Troque o cenário acima e veja.",
    foco: "lucro",
  },
];
