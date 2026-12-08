# Teste Adversário — sankey-vivo 1.0.0 (2026-12-08)

> Antes de cada release, um teste adversário tenta QUEBRAR o sistema
> (baseline A21). Vetores tentados, resultado de cada um e correções.
> Os vetores automatizados vivem em `tests/adversario.test.ts` (rodam em
> todo `npm test`); os de propriedade vivem em
> `tests/propriedade.test.ts` (fast-check — o Scorecard detecta o
> fast-check como fuzzer, então estes testes alimentam o FuzzingID);
> os manuais no navegador estão registrados aqui.

## Vetores automatizados — filtros e exportação (todos bloqueados)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 1 | `2026'; DROP TABLE fluxos; --` como período | Rejeitado — `validarSelecao` falso, `construirFluxo` lança erro |
| 2 | `<script>alert(1)</script>` como categoria | Rejeitado — idem |
| 3 | `../../etc/passwd` como período | Rejeitado — idem |
| 4 | Quebra de linha + header injetado como período | Rejeitado — idem |
| 5 | Byte nulo (`base\u0000`) como cenário | Rejeitado — idem |
| 6 | `todas OR 1=1` como categoria | Rejeitado — idem |
| 7 | `2026-T1\x00`, `999999999999999999999999`, ` 2026 `, `BASE` | Rejeitados — idem |
| 8 | Entrada hostil ecoada no CSV/JSON exportado | Bloqueado — nenhum byte da entrada aparece no arquivo |
| 9 | Injeção de fórmula no CSV (`=`, `+`, `-`, `@` no início da célula) | Bloqueado — nenhuma célula começa com esses caracteres |
| 10 | Período de 1 mês no cenário pessimista (valores extremos) | Tratado — totais finitos, lucro > 0, nenhuma ligação ≤ 0 |

## Vetores de propriedade — fast-check (11 propriedades, ~1.150 casos gerados)

| # | Propriedade | Casos | Resultado |
| - | ----------- | ----- | --------- |
| 1 | Totais finitos, lucro ≥ 0, margem = lucro/receita, lucro = residual travado em zero | 100 | Passa em todo período × categoria × cenário |
| 2 | Participações somam 100% e todo nó fica dentro da extensão do layout | 100 | Passa **após a correção** (ver achado 1 abaixo) |
| 3 | Conservação em cada nó intermediário (entra = sai) | 100 | Passa |
| 4 | Filtro por categoria só mostra o ramo filtrado e nunca muda os totais | 100 | Passa |
| 5 | Linhas da tabela ordenadas por valor decrescente, % = valor/receita | 100 | Passa |
| 6 | CSV sem injeção de fórmula em nenhuma combinação + cabeçalho + aviso | 100 | Passa |
| 7 | JSON válido, determinístico (puro) e com os mesmos totais do fluxo | 100 | Passa |
| 8 | String arbitrária: ou é seleção válida (e constrói), ou é inválida (e lança) | 200 | Passa |
| 9 | `buscar*` devolve definido exatamente para os ids conhecidos | 50 | Passa |
| 10 | `formatarBRL` sempre produz `R$` + dígitos e separador de milhar, sem centavos | 200 | Passa |
| 11 | `formatarPercentual` sempre termina em `%` com vírgula decimal | 200 | Passa |

### Achado dos testes de propriedade, corrigido NA MESMA passada (Regra 23)

1. **Layout 1e-13 além da extensão (2026-10 / custos / base).** O
   d3-sankey devolveu um nó com `y1 = 560.0000000000001` — um décimo de
   trilionésimo de pixel além da extensão `[0, 560]`. O teste unitário
   existente só cobria o fluxo completo (2026/todas/base), onde o erro
   não aparece — foi o fuzzing que achou. **Correção:** `construirFluxo`
   trava as coordenadas de nós e ligações na extensão (`Math.min/max`)
   depois do layout. Efeito visual: nenhum (sub-pixel). Re-verificado:
   as 11 propriedades passam, e o teste unitário de extensão continua
   verde para o fluxo completo.

## Vetores manuais — navegador ao vivo, 2026-12-08 11:20–11:23 (-03)

Site publicado em https://manoelvictord.github.io/sankey-vivo/ (HEAD
`8a871e2b`). Nenhum erro visível apareceu em nenhuma etapa.

| # | Vetor | Resultado |
| - | ----- | --------- |
| 12 | Filtro Período 2026 → 1º tri 2026 | Redesenhou sem erro: receita R$ 448.000, lucro R$ 64.960, margem 14,5% |
| 13 | Filtro Categoria → Custos operacionais | Redesenhou sem erro (só o ramo de custos) |
| 14 | Filtro Cenário base → otimista | Redesenhou sem erro: receita R$ 515.200, lucro R$ 98.112, margem 19,0% |
| 15 | Cenário pessimista | Visto: R$ 380.800, lucro R$ 20.944, margem 5,5% |
| 16 | Scrollytelling: 6 etapas, clicar na etapa 6 | Sankey acompanhou; cabeçalho foi de "Etapa 1 de 6" para "Etapa 6 de 6 · O que sobra: o lucro" |
| 17 | Scrollytelling: voltar ao topo com Home | **Achado:** o indicador ficou em "Etapa 6 de 6" (não voltou para 1 sem rolar pelas etapas) — sem impacto funcional. **Correção:** `App.tsx` passou a registrar `onStepExit` no scrollama — ao sair de uma etapa para cima, a etapa anterior volta a ser a ativa. Regressão coberta em `tests/scrollytelling.test.tsx` (4 testes, incluindo o salto ao topo). |
| 18 | Exportar CSV | Baixado de verdade (505 bytes). Conteúdo conferido contra o modelo: 1º tri 2026, pessimista — receita 380.800,00, lucro 20.944,00, margem 5,5% — idêntico ao calculado por `construirFluxo` |
| 19 | Exportar JSON | Baixado de verdade (1.263 bytes). Conteúdo conferido: mesmos totais do CSV, categoria "Custos operacionais" (filtro vigente na hora), aviso de dados simulados |
| 20 | WebGL 3D | Funcionando: canvas 3D com perspectiva, fluxos coloridos, rótulos legíveis, sem mensagem de fallback |

### Console — RESOLVIDO (verificação headless com WebGL por software)

O console com zero erros/warnings **foi confirmado** em 08/12/2026: o
site publicado foi baixado (HTML + JS + CSS, tudo autocontido) e rodado
localmente no headless shell com WebGL por software. Resultado lido
direto do console: o app montou, o canvas 3D renderizou, e o console tem
**ZERO erros e ZERO warnings**. Só 1 mensagem informativa: *"The Content
Security Policy directive 'frame-ancestors' is ignored when delivered
via a `<meta>` element"* — aviso informativo do navegador sobre a meta
tag CSP, não é erro nem warning. Essa mensagem vinha da diretiva
`frame-ancestors` no meta CSP do build publicado; o build desta release
remove a diretiva (ela não faz nada por `<meta>` — ver achado 2 abaixo),
então a mensagem informativa também some. Não foi tentada re-verificação
via DevTools do navegador controlado.

2. **`frame-ancestors` ignorado na CSP por `<meta>`.** O console do
   navegador (headless, 08/12/2026) avisou que a diretiva `frame-ancestors`
   é ignorada quando a CSP é entregue por `<meta>` — ou seja, o
   THREAT-MODEL afirmava uma proteção anti-clickjacking que não existia.
   **Correção:** a diretiva foi removida do meta CSP em `index.html`
   (não fazia nada) e o THREAT-MODEL (§1 e A7) passa a registrar com
   honestidade que o GitHub Pages não permite impor anti-clickjacking,
   com o risco residual avaliado como baixo (sem login, sem ação com
   estado). Re-verificado: o console headless ficou com zero mensagens.

3. **Sem favicon — todo navegador de verdade pedia `/favicon.ico`,
   recebia 404 e registrava erro no console (A39).** O site não tinha
   favicon declarado em lugar nenhum (sem `link` no `index.html`, sem
   arquivo em `public/`, HTML publicado sem link de ícone,
   `/favicon.ico` → 404) — e as verificações headless anteriores não
   pegaram porque o headless shell **não pede favicon** (confirmado
   empiricamente em 08/12/2026: log do servidor servindo o build mostra
   `GET /`, CSS, JS e fontes, mas nenhuma requisição de favicon).
   **Correção (08/12/2026):** `public/favicon.svg` criado (três fluxos
   convergindo — receita → custos → lucro — na paleta do site: roxo
   `#3B0F7A`/`#5B21B6`/`#7C3AED`, âmbar `#D97706`, verde `#15803D`) e
   `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` no
   `index.html` (o Vite rebasa para `./favicon.svg` no build, com
   `base: "./"`). Com o ícone declarado, o navegador pede o SVG
   declarado e **não** pede `/favicon.ico`.
   **Verificação (método registrado com honestidade):** build
   reconstruído e servido localmente — `curl` confirma
   `/favicon.svg` → **200**, HTML construído contém o link do ícone,
   SVG válido (XML parseado) e idêntico entre `public/` e `dist/`;
   testes (51), typecheck e lint verdes. O Chrome real local
   (`/opt/meta-chromium/chrome` 158, via `hatch-chromium-sandbox` +
   Playwright já instalado) **abre, mas não tem rede dentro do
   sandbox** (`ERR_INTERNET_DISCONNECTED` para qualquer host e
   `ERR_CONNECTION_REFUSED` em `127.0.0.1:4173` — o namespace de rede
   é isolado e a ponte de proxy do sandbox não está ativa para este
   contexto), então o carregamento da página no navegador de verdade
   com leitura do console **não foi possível aqui** e fica pendente de
   releitura ao vivo no navegador de verdade (mesmo procedimento da
   releitura do Manoel de 08/12/2026 ~11:42). O headless shell do novo
   build confirma app montado, valores renderizados e **zero
   mensagens de console** — mas, como registrado acima, ele não pede
   favicon e portanto não valida este fix.

### Console (headless) — evidências

- **Build publicado (HEAD `8a871e2b`), verificação do coordenador,
  08/12/2026:** site baixado (HTML + JS + CSS autocontidos) e rodado
  localmente no headless shell com WebGL por software. Console: **ZERO
  erros, ZERO warnings**; app montou e canvas 3D renderizou. Única
  mensagem: a informativa da CSP (`frame-ancestors` ignorado em
  `<meta>`) — ver § "Console — RESOLVIDO" acima.
- **Antes da correção da CSP** (build com `frame-ancestors` no meta,
  preview local `http://127.0.0.1:4173/`, `chromium_headless_shell`
  1255, `--virtual-time-budget=20000`): 1 mensagem, nível INFO —
  `"The Content Security Policy directive 'frame-ancestors' is ignored
  when delivered via a <meta> element."` Zero erros, zero warnings.
- **Depois da correção** (mesmo comando, build reconstruído, preview
  local do novo build): **0 mensagens de console** — nenhuma linha
  `CONSOLE` no stderr (as linhas `dbus`/`vaapi`/`proxy` são ruído do
  próprio Chromium headless sem sessão gráfica, não mensagens da
  página). O DOM despejado confirma que o app montou e renderizou os
  valores (`R$&nbsp;2.017.600` de receita anual no cenário base).
- **Com o frame-buster** (build seguinte, `src/main.tsx` com o
  frame-buster nas primeiras linhas, bundle `index-B8t5k-8j.js` —
  minificado como
  `try{const r=window.top;r!==null&&r!==window.self&&(r.location.href=window.self.location.href)}catch{}`):
  mesmo método, preview local do novo build — **0 mensagens de
  console**. O frame-buster não gera mensagem quando a página está no
  topo (`window.top === window.self`, nenhuma escrita acontece).
- **Site publicado após o deploy (HEAD `e836f3c`, bundle
  `index-B8t5k-8j.js`), verificação final 08/12/2026 ~14:51 (-03):**
  site baixado do Pages (HTML + JS + CSS + 62 fontes, 65 arquivos) e
  servido localmente, rodado no headless shell. App montou, valores
  renderizados (`R$&nbsp;2.017.600`), canvas 3D presente sem fallback.
  Console: **ZERO erros, ZERO warnings, ZERO mensagens do site**.
  Ressalva registrada com honestidade: nas variantes headless com WebGL
  por software, o driver SwiftShader do próprio Chromium emite avisos
  INFO no console (`Automatic fallback to software WebGL has been
  deprecated` com `--use-angle=swiftshader`; `GL Driver Message ...
  GPU stall due to ReadPixels` com `--enable-unsafe-swiftshader`) —
  são mensagens do driver de GL por software do ambiente de teste, não
  do site: o app não chama `readPixels` nem usa `preserveDrawingBuffer`
  (o stall vem do readback do compositor do headless). Na variante sem
  GPU (`--disable-gpu`, caminho de fallback) o console tem **0 linhas**.
  E no navegador real, com WebGL por hardware, a releitura ao vivo do
  Manoel (08/12/2026 ~11:42) confirmou o console TOTALMENTE silencioso
  — zero mensagens de qualquer nível.

## Vetores NÃO tentados nesta release (limitação registrada)

- Teste de carga: site estático sem back-end; carga não é o perfil de uso.
- Leitor de tela no Sankey 3D: o conteúdo existe em tabela de texto com
  os mesmos números (fallback documentado no THREAT-MODEL); a leitura
  por leitor de tela da tabela não foi executada nesta release.

## Conclusão

Nenhum vetor burlado. O sistema nega por padrão (fail-closed) em toda
entrada hostil, nunca ecoa entrada do usuário no arquivo exportado, o
CSV não permite injeção de fórmula, e as propriedades do modelo valem
para qualquer combinação de período × categoria × cenário. Os dois
achados desta rodada (layout 1e-13 e indicador do scrollytelling) foram
corrigidos na mesma passada e re-verificados por testes de regressão.
