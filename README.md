# Sankey Vivo

> **Para onde vai o dinheiro da empresa?** Um Sankey 3D que você percorre:
> da receita até o lucro, etapa por etapa — com filtros ao vivo e todos os
> números em tabela, com exportação.
>
> ⚠️ **Todos os valores são SIMULADOS** (empresa fictícia, “Mercado São
> José”, comércio varejista). Nenhum número real de nenhuma empresa foi
> usado. O painel mostra como o dinheiro *poderia* fluir — não é
> consultoria financeira nem tributária.

Empresas não entendem para onde vai o dinheiro: o fluxo some em relatórios
e um Sankey plano no BI é estático — ninguém interage com ele. O **Sankey
Vivo** transforma o fluxo financeiro numa história guiada: um Sankey 3D
extrudido (Three.js + layout d3-sankey) com scrollytelling (Scrollama). Ao
rolar, a câmera percorre o fluxo etapa por etapa (receita → custos →
impostos → investimentos → lucro), com anotações que contam a história.
Filtros ao vivo (por período, por categoria, por cenário) redesenham o
fluxo na hora.

## Captura de tela

![Captura de tela da interface do projeto](tests/visual-baselines/desktop.png)

## A dor (validada — 6 perguntas)

1. **Quem paga:** dona(o) de PME, contador e consultor que precisam explicar
   (para sócio, banco ou cliente) para onde o dinheiro foi.
2. **Qual dor:** “o fluxo some em relatórios” — a empresa fatura, paga as
   contas e no fim do mês não sabe o que sobrou nem por quê.
3. **O que ele usa hoje:** relatório do contador, planilha e, no máximo, um
   Sankey plano e estático no BI, que ninguém abre duas vezes.
4. **Quanto vale resolver:** entender o fluxo é o primeiro passo para
   precificar certo, cortar o custo errado e negociar com o banco — o preço
   de não entender é decidir no escuro.
5. **Como ele descobre:** busca por “para onde vai o dinheiro da empresa”,
   “fluxo financeiro visual”, indicação de contador/consultor.
6. **Menor entregável que prova o valor:** abrir a página, rolar as 6 etapas
   e dizer em 2 minutos quanto da receita vira custo, imposto, investimento
   e lucro — e exportar a tabela.

## Como funciona

1. **Percorra a história:** role a página. A cada etapa, a câmera do Sankey
   3D desliza para o trecho do fluxo daquela etapa (visão geral → receita →
   custos → impostos → investimentos → lucro).
2. **Explore o 3D:** arraste para girar, use a roda do mouse para zoom e
   passe o cursor sobre qualquer faixa ou bloco para ver o valor exato e a
   participação na receita.
3. **Filtre ao vivo:** escolha o período (ano, trimestre ou mês de 2026), a
   categoria (custos, impostos ou investimentos) e o cenário (base, otimista
   ou pessimista). O Sankey, os KPIs e a tabela são redesenhados na hora.
4. **Confira os números:** o painel lateral mostra receita, custos, impostos,
   investimentos e lucro com percentuais, mais a régua “de cada R$ 100…”.
5. **Exporte:** baixe a tabela completa em CSV ou JSON.

## Os dados (simulados — leia isto)

- Empresa fictícia: **“Mercado São José”**, comércio varejista.
- Mês típico: receita de **R$ 160.000**, dividida em custos operacionais
  (R$ 96.000), impostos e encargos (R$ 28.000), investimentos (R$ 14.000) e
  lucro líquido (R$ 22.000 — margem de 13,75%).
- Sazonalidade: cada mês de 2026 tem um fator (fevereiro 0,88, dezembro
  1,25). No ano, a receita simulada é de R$ 2.017.600.
- Cenários: otimista (receita +15%) e pessimista (receita −15%). O lucro é
  sempre **residual** (receita − custos − impostos − investimentos) — nunca
  digitado. Se um cenário apertar a receita, é o lucro que encolhe.
- **Nada aqui é dado real.** Os valores foram desenhados para parecer uma
  PME varejista realista, mas são ilustrativos. Não use este painel para
  decidir imposto ou preço — fale com o seu contador.

## Como rodar

Pré-requisitos: **Node.js ≥ 24.24.0** (o binário em
`~/workspace/tools/node-24.24.0/bin` no ambiente de desenvolvimento).

```bash
npm ci
npm test        # 52 testes (Vitest; contagem estática 14/12/2026)
npm run lint    # ESLint
npm run build   # tsc + Vite
npm run preview # serve o build em http://localhost:4173
npm run dev     # desenvolvimento em http://localhost:5173
```

## Stack

- React 19 + Vite 6 + TypeScript 5.9
- Three.js (Sankey 3D extrudido, OrbitControls, sombras)
- d3-sankey (layout do Sankey — posições, larguras, conservação de fluxo)
- Scrollama (scrollytelling — a câmera segue a etapa na tela)
- Fontes Montserrat + Inter via `@fontsource` (bundladas, sem CDN)
- Vitest + Testing Library (testes de layout, agregação, filtro, cenário,
  exportação e vetores adversários)

## Identidade visual

Violeta `#5B21B6`, dourado `#D97706`, fundo claro `#FAF7FF`, texto grafite.
Identidade própria do projeto — nunca o navy/teal/âmbar da Armadaine, nunca
visual genérico “cara de IA”.

## Segurança

- Site 100% estático, sem back-end, sem conta, sem telemetria, sem envio de
  dado para lugar nenhum. Nada sai do navegador.
- Sem segredos no código (Gitleaks bloqueante no CI), sem URL em texto claro
  fora de localhost, CSP restritiva via `<meta>`, nenhuma dependência externa sem
  SRI — na verdade, nenhuma dependência externa: tudo é bundlado via npm.
- Filtros validados (falha fechada: id desconhecido volta aos padrões, nunca
  desenha fluxo inválido); CSV sem injeção de fórmula.
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/traffic/ed690vqh0ezslqlrqiawqmlhj/contact.php — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

- Ver `SECURITY.md` (como reportar) e `THREAT-MODEL.md` (modelo de ameaças,
  exceções e mapa OWASP).

## Roadmap

- [ ] Comparar dois períodos lado a lado (ex.: 1º tri × 4º tri).
- [ ] Importar o próprio CSV (receita/custos por categoria) e redesenhar o
  fluxo com os números da empresa de quem usa.
- [ ] Mais cenários (“e se o aluguel subir 20%?”) com simulação interativa.
- [ ] Modo de alto contraste e redução de movimento (prefers-reduced-motion)
  para o scrollytelling.
- [ ] Publicação no GitHub Pages.

## Licença

MIT — ver `LICENSE`.


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
