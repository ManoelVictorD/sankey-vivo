# Arquitetura — Sankey Vivo

## Visão geral

Site 100% estático (React + Vite + TypeScript), sem back-end, sem conta, sem
banco de dados. O dado é um **modelo simulado em código** (`src/lib/flow.ts`):
uma PME fictícia com receita mensal de referência e sazonalidade. A página
renderiza esse modelo em três formas do mesmo dado: Sankey 3D (Three.js),
painel de KPIs e tabela — sempre a partir do mesmo `Fluxo` calculado.

```
src/lib/flow.ts          modelo: dados simulados, períodos, cenários,
                         layout d3-sankey, totais, CSV/JSON, etapas
src/components/Sankey3D.tsx   Three.js: caixas + fitas extrudidas, câmera,
                         OrbitControls, hover com raycast, rótulos HTML
src/App.tsx              filtros, scrollytelling (Scrollama), painel
                         lateral, tabela, exportação
src/main.tsx / index.css identidade visual (violeta/dourado/fundo claro)
```

## Decisões (ADRs)

1. **d3-sankey calcula, Three.js desenha.** O layout (posições, larguras,
   conservação de fluxo) é responsabilidade do d3-sankey; o Three.js só
   extrude o que o layout diz. Trocar o visual 3D não muda os números.
2. **Lucro residual, nunca digitado.** `lucro = receita − custos − impostos
   − investimentos`. O cenário aperta a receita e o lucro absorve o choque
   — como acontece de verdade. Trava em zero com aviso se ficar negativo.
3. **Um `Fluxo` para tudo.** Sankey 3D, KPIs, régua, tabela e exportação
   leem o mesmo objeto. Não há duas fontes de verdade para divergir.
4. **Scrollama com falha graciosa.** Sem `IntersectionObserver` (teste,
   navegador antigo), a história continua legível — só não há o avanço
   automático da câmera. O `try/catch` em volta do setup garante isso.
5. **Sem WebGL, sem quebra.** A detecção acontece antes de criar o
   renderer; sem WebGL a página mostra a mensagem de fallback e a tabela
   completa — nenhum dado se perde.
6. **Tudo bundlado, nada de CDN.** Fontes via `@fontsource`, sem recurso
   externo. A CSP pode ser `default-src 'self'` sem exceção.
7. **Filtros de lista fechada, validação fail-closed.** Qualquer id fora da
   lista volta aos padrões; `construirFluxo` lança erro em vez de desenhar
   seleção inválida.

## Fluxo de dados

```
seleção (período, categoria, cenário)
  → validarSelecao (falha fechada)
  → construirFluxo: agrega meses × fator sazonal × multiplicador de cenário
  → d3-sankey: layout (nós + ligações com x0/x1/y0/y1/width)
  → Sankey3D (Three.js) + KPIs + tabela + CSV/JSON
```

## Renderização 3D

- Extensão do layout: 960 × 560, escala 0,022 unidades por pixel.
- Nós: `BoxGeometry` (profundidade 0,9), cor por grupo, sombra.
- Ligações: `THREE.Shape` com curvas Bézier (topo e base) + `ExtrudeGeometry`
  (profundidade 0,5), opacidade 0,55 — a largura é o valor.
- Câmera: posição e alvo deslizam (`lerp`) para o nó em foco a cada etapa;
  o usuário pode girar/zoomar (OrbitControls com damping).
- Rótulos: `<div>` HTML projetados a cada frame a partir da posição 3D —
  texto nítido, sem textura de canvas.
- Hover: raycast sobre nós e fitas; tooltip HTML + linha de status.

## Testes

`tests/flow.test.ts` — layout (16 nós, 15 ligações, conservação de fluxo,
largura ∝ valor), agregações por período, cenários, filtro por categoria,
validação, formatação em R$ e exportação.
`tests/adversario.test.ts` — 10 vetores hostis contra os filtros e o CSV.
`tests/App.test.tsx` — a página renderiza, os filtros redesenham os valores,
a exportação gera o download, o fallback sem WebGL aparece.

## Segurança (resumo — detalhe em THREAT-MODEL.md)

Site estático sem entrada de texto livre: a única entrada são 3 selects de
lista fechada. Sem `dangerouslySetInnerHTML`, sem fetch, sem segredo. CSP via
meta. CI com Gitleaks, `npm audit`, Trivy, Semgrep + SARIF, Scorecard,
dependency-review, SBOM, `actions.lock` e zizmor.
