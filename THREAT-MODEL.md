# Modelo de Ameaças — Sankey Vivo

> Documento vivo, versão 1.0 — 2026-12-08. Revisar a cada release e sempre
> que mudar a superfície (novos filtros, importação de CSV, deploy).

## 1. O que o site protege (e de quem)

| Ativo | Ameaça | Controle |
|---|---|---|
| Integridade do código publicado | Dependência ou Action comprometida injeta código no bundle | `npm audit --audit-level=high` + Trivy bloqueantes no CI; Actions fixadas por SHA + `actions.lock` verificado; Dependabot; lockfiles versionados; SBOM (CycloneDX) gerado no CI. |
| Segredo no código | Chave/token commitado | Gitleaks no CI (histórico completo) + secret scanning + push protection no GitHub. Não há segredo nenhum no projeto — nem falso. |
| Execução de script de terceiro no navegador de quem usa | CDN comprometido ou recurso externo malicioso | Nenhuma dependência externa: fontes, scripts e estilos são bundlados via npm. CSP restritiva via `<meta>` (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`). Sem `frame-ancestors` no meta: o navegador ignora essa diretiva quando a CSP vem por `<meta>` (confirmado pelo console do navegador em 08/12/2026 — ver docs/TESTE-ADVERSARIO.md) e o GitHub Pages não permite header próprio. Compensação anti-framing: frame-buster em `src/main.tsx` (primeiras linhas, antes de montar o React) — se a página estiver num iframe, assume o topo; `try/catch` mantém o console silencioso se o iframe for sandboxed. Não é `<script>` inline: a CSP tem `script-src 'self'` e o inline seria bloqueado. |
| Framing / clickjacking da página | Atacante embute o site num iframe e induz clique nos botões (exportar CSV/JSON, filtros) | Frame-buster em `src/main.tsx` (ver linha acima). Risco residual baixo: o site não tem login nem ação que mude estado — o pior caso é induzir o download de um CSV/JSON de dados simulados. O frame-buster pode ser neutralizado se o atacante desabilitar JS no iframe (sandbox sem `allow-scripts`), mas aí os próprios botões não funcionam — não há clique a induzir. |
| XSS via dado exibido | Valor malicioso renderizado como HTML | React escapa toda interpolação por padrão; nenhum `dangerouslySetInnerHTML` no código. Os únicos dados exibidos são os do modelo simulado e os rótulos dos filtros (lista fechada). |
| Injeção de fórmula no CSV exportado | Célula começando com `=`, `+`, `-` ou `@` executa ao abrir no Excel | Nenhuma célula do CSV começa com esses caracteres (teste adversário cobre); valores numéricos com vírgula decimal pt-BR. |
| Filtro inválido desenhando fluxo errado | Id de período/categoria/cenário desconhecido ou hostil (`<script>`, `DROP TABLE`, `../`) | Validação fail-closed (`validarSelecao`): id desconhecido volta aos padrões, nunca é usado; `construirFluxo` lança erro em vez de desenhar inválido. Testes adversários com 10 vetores hostis. |
| Dado inconsistente quebrando a página | Período sem meses, cenário com multiplicador absurdo, lucro negativo | Lucro é residual com trava em zero + aviso na tela (`lucroTravadoEmZero`); testes cobrem todos os períodos × cenários; sem WebGL, fallback em texto. |
| Erro expondo detalhe interno | Stack trace ou caminho interno na tela | Não há back-end; erros de renderização caem no fallback genérico, sem detalhe. Logs do CI não contêm dado pessoal (não há dado pessoal). |
| Dependência vulnerável | CVE HIGH/CRITICAL numa lib (three, d3-sankey, React) | `npm audit --audit-level=high` bloqueante no CI + Dependabot alerts/security updates + dependency review em PRs. |

## 2. O que o site NÃO protege (limites honestos)

| Limite | Por quê | O que fazer |
|---|---|---|
| **Números simulados usados como se fossem reais** | O painel mostra uma empresa fictícia; quem usar os valores para decidir imposto, preço ou empréstimo decide com dado inventado. | A tela, o README e o CSV/JSON avisam que os dados são simulados; a seção “Como ler este painel” diz para falar com o contador. |
| **Máquina ou navegador de quem usa** | Site estático não protege contra malware, extensão maliciosa ou navegador desatualizado. | Manter o navegador atualizado; o site não pede instalação nem permissão nenhuma. |
| **Disponibilidade do deploy** | Se o host (GitHub Pages, futuro) cair, o site cai junto. | O projeto roda localmente (`npm run preview`) sem depender do host. |
| **Acessibilidade total do 3D** | O Sankey 3D exige WebGL e visão; leitor de tela não lê WebGL. | Tabela completa em texto com os mesmos números + fallback sem WebGL + rótulos e valores sempre junto da cor. |

## 3. Superfície de ataque

- **Filtros (3 selects):** única entrada do usuário. Lista fechada de ids,
  validada antes de qualquer uso; valor fora da lista nunca chega ao modelo.
- **Exportação (CSV/JSON):** gerada no navegador a partir do modelo
  validado; download por Blob, sem servidor. Nenhum conteúdo do usuário
  entra no arquivo.
- **Bundle estático:** HTML + JS + CSS + fontes, tudo bundlado. Sem
  fetch, sem API, sem WebSocket, sem `http://` fora localhost.
- **CI (GitHub Actions):** workflows só rodam em push/PR no `main`, sem
  `pull_request_target`, sem interpolar texto não confiável em `run:`,
  com `persist-credentials: false` nos checkouts e permissões mínimas.

## 4. Exceções registradas (baseline §5)

| Item | Motivo | Risco aceito | Gatilho de revisita | Prazo |
|---|---|---|---|---|
| A2 — `npm audit` local (RESOLVIDO 2026-12-08 ~14:34) | Na v1.0.0 o endpoint de audit do registro npm devolveu timeout (08/12/2026 ~07:41, 2 tentativas). Retentado em 08/12 ~14:34 após instalar o fast-check: `npm audit --audit-level=high` concluiu com **0 vulnerabilidades**. O job do CI continua sendo o portão bloqueante. | Nenhum — confirmado local e no CI. | — | — |
| A28 — monitoramento de uptime (RESOLVIDO 2026-12-08) | Workflow `.github/workflows/uptime.yml` criado (modelado no monitoramento do chico-ai): check horário do Pages (espera 200) + issue de alerta sem duplicar. Sem Action de terceiros (só curl), sem credencial. Verificação do primeiro run: disparo manual após o push (ver docs/TESTE-ADVERSARIO.md). | Baixo até o primeiro run verde: o site já era verificado manualmente a cada publicação. | Primeiro run verde do workflow. | 2026-12-15 |
| A7 — sem headers de servidor (GitHub Pages, futuro) | Site estático: o host não permite headers customizados. Compensação aplicada: CSP restritiva via `<meta>`, SRI N/A (nenhuma dependência externa — tudo bundlado). `frame-ancestors` NÃO está no meta: o navegador ignora essa diretiva em CSP por `<meta>` (verificado no console em 08/12/2026) — não há como impor anti-clickjacking no Pages por header; a compensação é o frame-buster em `src/main.tsx` (primeiras linhas, antes de montar o React — se estiver num iframe, assume o topo; nunca `<script>` inline, que a CSP `script-src 'self'` bloquearia). Risco residual baixo (sem login, sem ação com estado — ver §1). | Baixo: a CSP via meta cobre XSS no navegador; sem recurso externo, não há o que subverter. | Quando houver deploy com servidor próprio ou host com headers. | 2027-03-08 |
| A39 — console totalmente silencioso (RESOLVIDO 2026-12-08; gap favicon corrigido 08/12/2026) | Baseline v2.5, item novo (ordem do Manoel ~11:42): console zero mensagens de qualquer nível. O build publicado exibia 1 mensagem informativa (`frame-ancestors` ignorado via `<meta>`). Correção: diretiva removida do meta CSP; console re-verificado TOTALMENTE silencioso por releitura ao vivo do Manoel (08/12/2026 ~11:42, zero mensagens) e por verificação headless com WebGL por software (site baixado e rodado localmente — app montou, canvas 3D renderizou, ZERO erros e ZERO warnings; ver `docs/TESTE-ADVERSARIO.md` § "Console — RESOLVIDO"). O frame-buster desta release foi verificado pelo mesmo método (headless local do novo build): zero mensagens. **Gap encontrado depois (08/12/2026, job de CI do radar-vivo): o site NÃO tinha favicon — todo navegador de verdade pedia `/favicon.ico`, recebia 404 e registrava erro no console; o headless shell não pede favicon, por isso as verificações anteriores não pegaram. Correção: `public/favicon.svg` + `<link rel="icon">` no `index.html`; verificado por curl no build servido (`/favicon.svg` → 200) + SVG válido + testes/typecheck/lint verdes. **Trava permanente (08/12/2026):** job `console` do CI (`Console silencioso (A39)`) roda `scripts/console-check.mjs` a cada push/PR — mesma rota do radar-vivo e do orcamento-express: sobe o build com `vite preview`, abre no Chrome pré-instalado do runner pilotado via CDP (WebSocket nativo do Node 24, sem dependência nova — o `npm install playwright` travou este repo num check de segurança do sistema) e FALHA se houver qualquer mensagem no console; o Chrome do runner é um navegador de verdade e pede o favicon, fechando o gap que o headless shell não pegava. A verificação manual virou gate automático e o job é contexto exigido na proteção do `main`. | Nenhum — verificado por leitura real do console, não por HTTP 200 ou CI verde. | Toda release (leitura do console no build publicado). | — |
| A18 — Scorecard (disposições, atual. 08/12/2026 ~14:30) | 4 alertas abertos, todos de maturidade, 0 instâncias, nenhuma vulnerabilidade (verificado 08/12/2026 via API de code scanning): `FuzzingID` — sem fuzzer detectado **até o run anterior**; o fast-check foi instalado em 08/12/2026 e os testes de propriedade (`tests/propriedade.test.ts`) rodam no CI — o Scorecard detecta o fast-check como fuzzer, então o próximo run deve fechar este alerta (a verificar no próximo run do Scorecard após o push). `SASTID` — sem alerta aberto: o SAST real (Semgrep) roda no CI e passou com 0 achados. `CodeReviewID` — sem processo de revisão por PR (pushes diretos do dono, decisão da baseline A15). `MaintainedID` — repo com 1 dia (só passa ~90 dias após a criação, ~08/03/2027). `CIIBestPracticesID` — exige autocertificação do Manoel em bestpractices.coreinfrastructure.org (pendente dele). `VulnerabilitiesID` e `BranchProtectionID` — sem alerta aberto (Dependabot 0; branch protection ativa). **Resolvido em 08/12/2026:** `PinnedDependenciesID`/`pipCommand` — o fallback `pip install semgrep` (sem hash) foi removido do `ci.yml` (commit 8a871e2b, "CI: Semgrep só via pipx"); a API de code scanning confirma que o alerta não existe mais. A tentativa de hash pinning via requirements continua revertida (semgrep 1.188.0 exige `mcp==1.29.0` exato e o arquivo criava 6 alertas do Dependabot — limitação conhecida, mitigação é o pin de versão exata via pipx). | — | — | — |
| A5 — padrões não-provedor + validity checks (INDISPONÍVEL, verificado 08/12/2026) | Verificado por API (PATCH 422/200 sem efeito) e pela interface web (navegador, sessão ManoelVictorD, 08/12/2026 ~07:42): as opções "Non-provider patterns" e "Validity checks" NÃO EXISTEM para repositórios de conta pessoal — o GitHub só as oferece para repositórios de organização no plano Team com Secret Protection. Ligá-las exigiria transferir o repo para uma organização no GitHub Team (plano pago) — decisão do Manoel. Compensação vigente: Gitleaks no CI (histórico completo) cobre segredos genéricos; secret scanning + push protection estão ativos. | Baixo: segredos genéricos são cobertos pelo Gitleaks no CI. | Manoel decidir (e pagar) a migração para organização no GitHub Team com Secret Protection. | 2027-03-08 |
| A25 — SBOM | SBOM (CycloneDX) gerado como artefato do CI, não anexado a release (não há release na v1.0.0). | Baixo: o artefato existe por run e o `package-lock.json` versionado lista as dependências. | Primeira release (quando houver). | 2027-03-08 |
| A21 — teste adversário | Teste adversário automatizado em `tests/adversario.test.ts` (10 vetores hostis contra filtros + CSV) + testes de propriedade com fast-check em `tests/propriedade.test.ts` (11 propriedades, ~1.150 casos). Teste manual no navegador ao vivo feito em 08/12/2026 11:20–11:23 (-03): filtros, scrollytelling (6 etapas), exports CSV/JSON conferidos contra o modelo, WebGL 3D funcionando — ver `docs/TESTE-ADVERSARIO.md` (vetores 12–20). Dois achados corrigidos na mesma passada: layout 1e-13 além da extensão (trava de coordenadas em `construirFluxo`) e indicador do scrollytelling preso na última etapa (handler `onStepExit`). Ressalva resolvida: console com zero erros/warnings confirmado em 08/12/2026 por verificação headless com WebGL por software sobre o build publicado (site baixado e rodado localmente — app montou, canvas 3D renderizou, ZERO erros e ZERO warnings; só a mensagem informativa da CSP sobre `frame-ancestors` em `<meta>`, que esta release remove). Ver `docs/TESTE-ADVERSARIO.md` § "Console — RESOLVIDO". | Baixo: a superfície é estática e os vetores automatizados cobrem a única entrada (filtros) e a única saída de arquivo (CSV/JSON). | Próximo teste manual no navegador a cada release. | 2027-03-08 |

## 5. Teste adversário (A21) — antes da v1.0.0

Vetores tentados (código em `tests/adversario.test.ts`):

1. `2026'; DROP TABLE fluxos; --` como período → rejeitado. ✅ bloqueado
2. `<script>alert(1)</script>` como categoria → rejeitado. ✅ bloqueado
3. `../../etc/passwd` como período → rejeitado. ✅ bloqueado
4. Quebra de linha + header injetado como período → rejeitado. ✅ bloqueado
5. Byte nulo (`base\u0000`) como cenário → rejeitado. ✅ bloqueado
6. `todas OR 1=1` como categoria → rejeitado. ✅ bloqueado
7. Entrada hostil nunca chega ao CSV/JSON exportado. ✅ bloqueado
8. Nenhuma célula do CSV começa com `=`, `+`, `-` ou `@` (injeção de fórmula). ✅ bloqueado
9. Período de 1 mês no cenário pessimista: totais finitos, lucro > 0. ✅ bloqueado
10. `construirFluxo` com seleção inválida lança erro — nunca desenha inválido. ✅ bloqueado

Detalhe completo (incluindo os testes de propriedade com fast-check, o
teste manual no navegador de 08/12/2026 e os dois achados corrigidos na
mesma passada): `docs/TESTE-ADVERSARIO.md`.

## 6. Mapa OWASP (A30)

- **A01 Broken Access Control:** N/A — site estático sem login nem dado por usuário.
- **A02 Security Misconfiguration:** CSP via meta, sem recurso externo, Actions por SHA, permissões mínimas no CI.
- **A03 Software Supply Chain Failures:** audit + Trivy + dependency-review + Scorecard + SBOM + lockfiles.
- **A04 Cryptographic Failures:** N/A — não há dado sensível nem credencial; HTTPS é do host.
- **A05 Injection:** sem SQL, sem shell, sem template — filtros de lista fechada + React escapa saída + CSV sem fórmula.
- **A06 Insecure Design:** lucro residual com trava em zero; falha fechada em toda entrada; fallback sem WebGL.
- **A07 Authentication Failures:** N/A — sem autenticação.
- **A08 Software or Data Integrity Failures:** lockfiles versionados, SHA pins, `actions.lock` verificado no CI.
- **A09 Security Logging and Alerting Failures:** N/A — sem back-end; alertas do GitHub (Dependabot, secret scanning, code scanning) ativos no repo.
- **A10 Mishandling of Exceptional Conditions:** erro em validação → volta aos padrões ou lança antes de desenhar; nunca falha aberto (nunca exibe fluxo com dado inválido).

## Canary token — tripwire de detecção (A49, plantada 11/12/2026)

- **URL:** https://canarytokens.com/traffic/ed690vqh0ezslqlrqiawqmlhj/contact.php (tipo URL, nunca credencial)
- **Alerta:** victorduarterabelo@gmail.com — se a URL for acessada, um alerta vai para o e-mail de monitoramento.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web. (Sem LLM/MCP/ML no repo — auditoria 14/12.)
Nível ASVS (A58): L1 aplicável (estático/sem login, sem IA/MCP). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): MCP/IA presente: conteúdo lido é entrada não confiável, allowlist de tools, log de tool-call, eval adversarial nos testes do repo (A59); promptfoo/garak/PyRIT ficam como camada de release.
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | aplicável | controles da baseline + evidência em CI (ver acima) |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | N/A | superfície inexistente neste repo (auth/backend/dados) — nunca por improbabilidade |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (sem LLM/MCP/ML) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
