// Sankey Vivo — fluxo de dinheiro como Sankey 3D + scrollytelling.
//
// Uma PME brasileira fictícia, com dados SIMULADOS: role a página e a câmera
// percorre o dinheiro da receita até o lucro. Filtros ao vivo redesenham o
// fluxo; a tabela abaixo tem todos os números, com exportação em CSV e JSON.

import { useEffect, useMemo, useState } from "react";
import scrollama from "scrollama";
import Sankey3D, { type HoverInfo } from "./components/Sankey3D";
import {
  CATEGORIAS,
  CENARIOS,
  ETAPAS,
  PERIODOS,
  construirFluxo,
  fluxoParaCSV,
  fluxoParaJSON,
  formatarBRL,
  formatarPercentual,
  linhasFluxo,
  validarSelecao,
  type CenarioId,
  type CategoriaId,
} from "./lib/flow";

function baixar(nome: string, conteudo: string, tipo: string) {
  const blob = new Blob([conteudo], { type: `${tipo};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [periodoId, setPeriodoId] = useState("2026");
  const [categoriaId, setCategoriaId] = useState<CategoriaId>("todas");
  const [cenarioId, setCenarioId] = useState<CenarioId>("base");
  const [etapaAtiva, setEtapaAtiva] = useState(0);
  const [hover, setHover] = useState<HoverInfo | null>(null);

  // Falha fechada: seleção inválida volta aos padrões, nunca desenha inválido.
  const selecao = useMemo(() => {
    const v = validarSelecao(periodoId, categoriaId, cenarioId);
    if (v.valido) return { periodoId, categoriaId, cenarioId };
    return { periodoId: "2026", categoriaId: "todas" as CategoriaId, cenarioId: "base" as CenarioId };
  }, [periodoId, categoriaId, cenarioId]);

  const fluxo = useMemo(
    () => construirFluxo(selecao.periodoId, selecao.categoriaId, selecao.cenarioId),
    [selecao],
  );
  const linhas = useMemo(() => linhasFluxo(fluxo), [fluxo]);
  const etapa = ETAPAS[etapaAtiva];
  const cenario = CENARIOS.find((c) => c.id === selecao.cenarioId) ?? CENARIOS[0];

  // Scrollytelling: cada etapa que entra na tela move a câmera do Sankey.
  // Sem IntersectionObserver (testes, navegador muito antigo), a história
  // continua legível — só não há o avanço automático da câmera.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    let scroller: ReturnType<typeof scrollama> | null = null;
    try {
      scroller = scrollama();
      scroller
        .setup({ step: ".etapa", offset: 0.6 })
        .onStepEnter((resposta) => setEtapaAtiva(resposta.index))
        .onStepExit((resposta) => {
          // Ao rolar para cima saindo de uma etapa, a etapa anterior volta
          // a ser a ativa. Sem isso o indicador ficava preso na última
          // etapa visitada: voltar ao topo com Home mantinha "Etapa 6 de 6"
          // com a etapa 1 na tela (achado do teste manual 2026-12-08).
          if (resposta.direction === "up") {
            setEtapaAtiva(Math.max(0, resposta.index - 1));
          }
        });
    } catch {
      scroller = null;
    }
    const aoRedimensionar = () => scroller?.resize();
    window.addEventListener("resize", aoRedimensionar);
    return () => {
      window.removeEventListener("resize", aoRedimensionar);
      try {
        scroller?.destroy();
      } catch {
        /* scrollytelling é progressivo: falhar aqui não quebra a página */
      }
    };
  }, []);

  const { totais } = fluxo;

  return (
    <div className="pagina">
      <header className="topo">
        <div className="topo-marca">
          <span className="marca">Sankey Vivo</span>
          <span className="selo-simulado">Dados simulados</span>
        </div>
        <h1>Para onde vai o dinheiro da empresa?</h1>
        <p className="subtitulo">
          Um Sankey 3D que você percorre: da receita até o lucro, etapa por etapa. Passe o
          cursor sobre as faixas para ver os valores, gire com o mouse e use os filtros para
          redesenhar o fluxo ao vivo.
        </p>
        <p className="aviso-simulado">
          Todos os valores são <strong>simulados</strong> e ilustrativos — empresa fictícia
          (“Mercado São José”, comércio varejista). Nenhum número real de nenhuma empresa foi
          usado.
        </p>
      </header>

      <section className="filtros" aria-label="Filtros do fluxo">
        <label>
          <span>Período</span>
          <select value={selecao.periodoId} onChange={(e) => setPeriodoId(e.target.value)}>
            {PERIODOS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Categoria</span>
          <select
            value={selecao.categoriaId}
            onChange={(e) => setCategoriaId(e.target.value as CategoriaId)}
          >
            {CATEGORIAS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.rotulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Cenário</span>
          <select
            value={selecao.cenarioId}
            onChange={(e) => setCenarioId(e.target.value as CenarioId)}
          >
            {CENARIOS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.rotulo}
              </option>
            ))}
          </select>
        </label>
        <p className="cenario-descricao">{cenario.descricao}</p>
      </section>

      <main className="scrolly">
        <div className="grafico-sticky">
          <div className="cartao-grafico">
            <div className="grafico-cabecalho">
              <h2>
                Fluxo financeiro — {fluxo.periodo.rotulo}
                {selecao.categoriaId !== "todas" && ` · ${fluxo.categoria.rotulo}`}
              </h2>
              <span className="etapa-indicador">
                {etapa.rotulo} · {etapa.titulo}
              </span>
            </div>
            <Sankey3D fluxo={fluxo} foco={etapa.foco} onHover={setHover} />
            <p className="hover-info" role="status" aria-live="polite" data-estado={hover ? undefined : "vazio"}>
              {hover ? (
                <>
                  <strong>{hover.titulo}</strong> — {formatarBRL(hover.valor)} (
                  {formatarPercentual(hover.percentualReceita)} da receita). {hover.detalhe}
                </>
              ) : (
                "Nenhuma faixa selecionada ainda. Passe o cursor sobre uma faixa ou um bloco do Sankey para ver o valor exato. Arraste para girar, role para dar zoom."
              )}
            </p>
          </div>

          <aside className="painel-lateral" aria-label="Valores e percentuais">
            <h2>Os números — {fluxo.periodo.rotulo}</h2>
            <dl className="kpis">
              <div className="kpi kpi-receita">
                <dt>Receita total</dt>
                <dd>{formatarBRL(totais.receita)}</dd>
                <dd className="kpi-nota">100% — tudo começa aqui</dd>
              </div>
              <div className="kpi">
                <dt>Custos operacionais</dt>
                <dd>{formatarBRL(totais.custos)}</dd>
                <dd className="kpi-nota">{formatarPercentual(totais.participacao.custos)} da receita</dd>
              </div>
              <div className="kpi">
                <dt>Impostos e encargos</dt>
                <dd>{formatarBRL(totais.impostos)}</dd>
                <dd className="kpi-nota">{formatarPercentual(totais.participacao.impostos)} da receita</dd>
              </div>
              <div className="kpi">
                <dt>Investimentos</dt>
                <dd>{formatarBRL(totais.investimentos)}</dd>
                <dd className="kpi-nota">{formatarPercentual(totais.participacao.investimentos)} da receita</dd>
              </div>
              <div className="kpi kpi-lucro">
                <dt>Lucro líquido</dt>
                <dd>{formatarBRL(totais.lucro)}</dd>
                <dd className="kpi-nota">
                  Margem de {formatarPercentual(totais.margemLucro)} —{" "}
                  {formatarPercentual(totais.participacao.lucro)} da receita
                </dd>
              </div>
            </dl>
            <div className="regua">
              <h3>De cada R$ 100 de receita…</h3>
              <div className="regua-barra" role="img" aria-label={`De cada 100 reais: ${formatarPercentual(totais.participacao.custos)} vão para custos, ${formatarPercentual(totais.participacao.impostos)} para impostos, ${formatarPercentual(totais.participacao.investimentos)} para investimentos e ${formatarPercentual(totais.participacao.lucro)} ficam de lucro.`}>
                <span className="fatia-custos" style={{ width: `${totais.participacao.custos}%` }} title="Custos operacionais" />
                <span className="fatia-impostos" style={{ width: `${totais.participacao.impostos}%` }} title="Impostos e encargos" />
                <span className="fatia-investimentos" style={{ width: `${totais.participacao.investimentos}%` }} title="Investimentos" />
                <span className="fatia-lucro" style={{ width: `${totais.participacao.lucro}%` }} title="Lucro líquido" />
              </div>
              <ul className="regua-legenda">
                <li><i className="cor-custos" /> Custos {formatarPercentual(totais.participacao.custos)}</li>
                <li><i className="cor-impostos" /> Impostos {formatarPercentual(totais.participacao.impostos)}</li>
                <li><i className="cor-investimentos" /> Investimentos {formatarPercentual(totais.participacao.investimentos)}</li>
                <li><i className="cor-lucro" /> Lucro {formatarPercentual(totais.participacao.lucro)}</li>
              </ul>
            </div>
            {fluxo.lucroTravadoEmZero && (
              <p className="alerta" role="alert" data-estado="erro">
                Atenção: neste cenário o lucro ficou negativo e foi travado em zero — os
                custos superam a receita.
              </p>
            )}
          </aside>
        </div>

        <div className="etapas" aria-label="A história do dinheiro, etapa por etapa">
          {ETAPAS.map((e, i) => (
            <article key={e.id} className={`etapa${i === etapaAtiva ? " ativa" : ""}`}>
              <span className="etapa-rotulo">{e.rotulo}</span>
              <h2>{e.titulo}</h2>
              <p>{e.texto}</p>
            </article>
          ))}
        </div>
      </main>

      <section className="numeros" aria-label="Tabela de fluxos e exportação">
        <div className="numeros-cabecalho">
          <h2>Todos os fluxos, número por número</h2>
          <div className="exportacoes">
            <button type="button" onClick={() => baixar(`sankey-vivo-${fluxo.periodo.id}-${fluxo.cenario.id}.csv`, fluxoParaCSV(fluxo), "text/csv")}>
              Exportar CSV
            </button>
            <button type="button" onClick={() => baixar(`sankey-vivo-${fluxo.periodo.id}-${fluxo.cenario.id}.json`, fluxoParaJSON(fluxo), "application/json")}>
              Exportar JSON
            </button>
          </div>
        </div>
        <p className="numeros-nota">
          A mesma tabela que o Sankey desenha — alternativa em texto para quem não pode ver
          o gráfico 3D. Valores {fluxo.periodo.rotulo.toLowerCase()}, {fluxo.cenario.rotulo.toLowerCase()}.
        </p>
        <div className="tabela-wrap" tabIndex={0} role="region" aria-label="Tabela de fluxos (rolável)">
          <table>
            <caption className="sr-only">Fluxos de dinheiro por origem e destino</caption>
            <thead>
              <tr>
                <th scope="col">Origem</th>
                <th scope="col">Destino</th>
                <th scope="col" className="num">Valor</th>
                <th scope="col" className="num">% da receita</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((l) => (
                <tr key={`${l.origem}-${l.destino}`}>
                  <td>{l.origem}</td>
                  <td>{l.destino}</td>
                  <td className="num">{formatarBRL(l.valor)}</td>
                  <td className="num">{formatarPercentual(l.percentualReceita)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>Receita total</th>
                <td className="num">{formatarBRL(totais.receita)}</td>
                <td className="num">100,0%</td>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>Lucro líquido</th>
                <td className="num">{formatarBRL(totais.lucro)}</td>
                <td className="num">{formatarPercentual(totais.margemLucro)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="sobre" aria-label="Sobre os dados">
        <h2>Como ler este painel — e o que ele não é</h2>
        <ul>
          <li>
            <strong>Dados simulados.</strong> A “Mercado São José” não existe. Os valores
            foram desenhados para parecer uma PME varejista realista (receita mensal típica
            de R$ 160 mil, com sazonalidade de dezembro mais forte), mas são ilustrativos.
          </li>
          <li>
            <strong>O lucro é residual.</strong> Ele é calculado como receita menos custos,
            impostos e investimentos — nunca digitado. Se um cenário apertar a receita, é o
            lucro que encolhe.
          </li>
          <li>
            <strong>Não é consultoria.</strong> Este painel mostra como o dinheiro flui; não
            diz o que a sua empresa deve fazer. Para decisões tributárias e financeiras,
            fale com o seu contador.
          </li>
          <li>
            <strong>Acessibilidade.</strong> Todo o conteúdo do Sankey 3D existe também na
            tabela acima, em texto. O gráfico usa cores com contraste e não depende só da
            cor para transmitir o valor — o número está sempre junto.
          </li>
        </ul>
      </section>

      <footer className="rodape">
        <p>
          Sankey Vivo 1.0.0 — Sankey 3D (Three.js + d3-sankey) com scrollytelling
          (Scrollama). Código aberto (MIT). Dados 100% simulados.
        </p>
      </footer>
    </div>
  );
}
