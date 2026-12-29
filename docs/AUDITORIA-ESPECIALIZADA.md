# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/sankey-vivo/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: rótulos ilegíveis de tão pequenos sobre fundo roxo saturado
Correção: rótulos de nó 11px para 13,5px negrito, palco roxo dessaturado/escurecido e altura 480 para 560px
Regressão: tests/design-rotulos.test.ts

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `fc44b7f` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 07) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (fluxo Sankey roxo dessaturado) na folha de contato 07; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 5 elementos interativos, foco de teclado em SELECT:Todas as categorias
Custos operacionais
, overflow 0px, erros de console 0; tablet: HTTP 200, 5 elementos interativos, foco de teclado em SELECT:Todas as categorias
Custos operacionais
, overflow 0px, erros de console 0; mobile: HTTP 200, 5 elementos interativos, foco de teclado em SELECT:Todas as categorias
Custos operacionais
, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Matriz de cobertura e estudo aplicado — fechamento 17/12/2026 (A107–A109)

| Item | Contemplado | Inserido agora |
|---|---|---|
| Design/QA visual 3 viewports (1440/768/390), axe critical/serious, console-zero, regressão visual com baseline versionada | identidade e personalidade do domínio preservadas | `scripts/qa-visual.mjs` + job `qa-visual` no CI reprovando overflow/axe/console/diff; screenshots olhados desktop/tablet/mobile |
| Estados carregando/vazio/erro | vazio/erro do domínio onde já existiam | skeleton carregando real (role=status) + vazio/erro com próxima ação/recuperação, exercitados no navegador pelo qa-visual |
| Higiene de código (A107) | eslint + tsc typecheck no CI, sem monolito >800 | TODO órfão e monolito >800 conferidos nesta passada (nenhum sem dono/justificativa) |
| Testes antecipatórios (A109) | suíte existente preservada | metamórfico (cenário otimista nunca lucra menos que pessimista), golden (participações somam 100%) e combinatorial (períodos × categorias × cenários) em tests/antecipatorios.test.ts |

Cadeia referência→decisão→evidência: referência — arsenal dataviz/3D (williamngan/pts vocabulário geométrico, 14islands/r3f-scroll-rig padrão de scroll, frankxai motion QA — arsenal 17/12) + arquétipo rio do dinheiro (mocasus/unprompted), tokens (style-dictionary/terrazzo), tipografia com prova (beautiful-web-type); lightweight-charts N/A fluxo Sankey não é série temporal, mapa/K8s N/A; watchlist sem licença não usada; decisão — Sankey 3D scrollytelling preservado; skeleton, vazio sem faixa selecionada e erro de lucro negativo com alerta; TODO falso positivo (TODO=every em pt) reescrito no uptime.yml; evidência — qa-visual 3 viewports (axe, overflow, console-zero, estados, canvas mascarado), screenshots olhados, baselines tests/visual-baselines/.

## AUD-04 — CLS sob rede lenta corrigido em 2026-12-29

Medição da auditoria especializada de 29/12/2026 (rede lenta, CPU
limitada): CLS 0,3730 em 1024x800 e 0,4083 em 1024x768, com
deslocamentos em filtros, subtítulo e no contêiner do Sankey 3D.

Causas confirmadas por reprodução local com os retângulos de cada
deslocamento: (1) o título tinha `max-width: 18ch`; como `ch` depende
da fonte, com a fonte de reserva ele ocupava 3 linhas e, ao chegar a
Montserrat, caía para 2, subindo subtítulo, filtros e gráfico em
62px; (2) o cabeçalho do gráfico alternava entre 37px e 68px conforme
o texto do indicador de etapa ao rolar, movendo o Sankey; (3) o
esqueleto de carga tinha margem superior colapsada e a raiz sem altura
reservada, encolhendo o corpo quando o aplicativo assumia.

Correção na mesma passada, sem mudar o visual final (geometria final
idêntica nas larguras medidas): largura do título em `em` via token
`--largura-titulo-topo`; altura do cabeçalho reservada por faixa de
largura no maior estado final medido (token
`--altura-cabecalho-grafico`: 68px, 90px e 110px nas faixas em que o
indicador quebra de linha, 37px fora delas); título com reserva de 3
linhas até 409px; raiz com altura mínima da tela e esqueleto sem
margem colapsada; preload das cinco fontes latinas em uso injetado no
build. Regressão em `tests/cls-reserva.test.ts`; design-lint aprovado
com a baseline rebaixada de 209 para 207 valores crus.

Re-medição local do build corrigido, mesmas condições de rede lenta e
rolagem até o fim e de volta: CLS 0,0078 em 1024x800, 0,0125 em
1024x768 e 0,0005 em 390x844. O resíduo é só o próprio indicador de
etapa trocando de linha durante a rolagem, sem mover gráfico, filtros
nem texto. AUD-04: PASSA nesta correção.

Veredito AUD-04 acessibilidade/performance: PASSA com axe zero violação nas 10 larguras da matriz em 29/12/2026, contraste AA mantido e CLS ao vivo sob rede lenta 0,0035 em 1024x800 e 0,0042 em 1024x768, abaixo do budget de 0,1.
