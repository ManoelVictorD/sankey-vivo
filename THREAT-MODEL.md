# Modelo de Ameaças — Sankey Vivo

> Documento vivo, versão 1.0 — 2026-12-08. Revisar a cada release e sempre
> que mudar a superfície (novos filtros, importação de CSV, deploy).

## 1. O que o site protege (e de quem)

| Ativo | Ameaça | Controle |
|---|---|---|
| Integridade do código publicado | Dependência ou Action comprometida injeta código no bundle | `npm audit --audit-level=high` + Trivy bloqueantes no CI; Actions fixadas por SHA + `actions.lock` verificado; Dependabot; lockfiles versionados; SBOM (CycloneDX) gerado no CI. |
| Segredo no código | Chave/token commitado | Gitleaks no CI (histórico completo) + secret scanning + push protection no GitHub. Não há segredo nenhum no projeto — nem falso. |
| Execução de script de terceiro no navegador de quem usa | CDN comprometido ou recurso externo malicioso | Nenhuma dependência externa: fontes, scripts e estilos são bundlados via npm. CSP restritiva via `<meta>` (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`). |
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
| A2 — `npm audit` local não concluído na v1.0.0 | O endpoint de audit do registro npm devolveu timeout (`audit network timeout` em `registry.npmjs.org/-/npm/v1/security/advisories/bulk`, 08/12/2026 ~07:41, 2 tentativas) — falha de rede do ambiente, não achado de vulnerabilidade. O job `npm audit --audit-level=high` do CI roda na rede do GitHub e é o portão bloqueante. | Baixo: as dependências são versões recentes (React 19.2.1, three 0.182.0, Vite 6.4.6, Vitest 4.1.12) e o Dependabot + dependency-review continuam ativos no repo. Nenhuma vulnerabilidade é conhecida — o que falta é a confirmação local, não a correção. | Primeiro run verde do CI no main após o push; ou nova tentativa local quando o endpoint responder. | 2026-12-15 |
| A7 — sem headers de servidor (GitHub Pages, futuro) | Site estático: o host não permite headers customizados. Compensação aplicada: CSP restritiva via `<meta>`, SRI N/A (nenhuma dependência externa — tudo bundlado), `frame-ancestors 'none'` no CSP. | Baixo: a CSP via meta cobre XSS/clickjacking no navegador; sem recurso externo, não há o que subverter. | Quando houver deploy com servidor próprio ou host com headers. | 2027-03-08 |
| A18 — Scorecard (disposições, 08/12/2026) | 5 alertas abertos, todos de maturidade, 0 instâncias, nenhuma vulnerabilidade (verificado 08/12/2026): `PinnedDependenciesID` — sub-item `pipCommand` (o Semgrep é instalado via `pipx install semgrep==1.188.0` sem hash; hash pinning via requirements foi tentado e revertido em 08/12/2026 porque o semgrep 1.188.0 exige `mcp==1.29.0` exato e o arquivo criava 6 alertas do Dependabot — limitação conhecida, mitigação é o pin de versão exata). `SASTID` — sem alerta aberto: o SAST real (Semgrep) roda no CI e passou com 0 achados. `CodeReviewID` — sem processo de revisão por PR (pushes diretos do dono, decisão da baseline A15). `MaintainedID` — repo com 1 dia (só passa ~90 dias após a criação, ~08/03/2027). `CIIBestPracticesID` — exige autocertificação do Manoel em bestpractices.coreinfrastructure.org (pendente dele). `FuzzingID` — sem OSS-Fuzz, não aplicável a site estático. `VulnerabilitiesID` e `BranchProtectionID` — sem alerta aberto (Dependabot 0; branch protection ativa com 8 contexts). | — | — | — |
| A5 — padrões não-provedor + validity checks (INDISPONÍVEL, verificado 08/12/2026) | Verificado por API (PATCH 422/200 sem efeito) e pela interface web (navegador, sessão ManoelVictorD, 08/12/2026 ~07:42): as opções "Non-provider patterns" e "Validity checks" NÃO EXISTEM para repositórios de conta pessoal — o GitHub só as oferece para repositórios de organização no plano Team com Secret Protection. Ligá-las exigiria transferir o repo para uma organização no GitHub Team (plano pago) — decisão do Manoel. Compensação vigente: Gitleaks no CI (histórico completo) cobre segredos genéricos; secret scanning + push protection estão ativos. | Baixo: segredos genéricos são cobertos pelo Gitleaks no CI. | Manoel decidir (e pagar) a migração para organização no GitHub Team com Secret Protection. | 2027-03-08 |
| A25 — SBOM | SBOM (CycloneDX) gerado como artefato do CI, não anexado a release (não há release na v1.0.0). | Baixo: o artefato existe por run e o `package-lock.json` versionado lista as dependências. | Primeira release (quando houver). | 2027-03-08 |
| A21 — teste adversário | Teste adversário automatizado em `tests/adversario.test.ts` (10 vetores hostis contra filtros + CSV). Teste manual no navegador ao vivo (console do DevTools) não foi feito neste agente — não há navegador ao vivo aqui. | Baixo: a superfície é estática e os vetores automatizados cobrem a única entrada (filtros) e a única saída de arquivo (CSV). | Revisão manual no navegador quando o deploy no Pages existir. | 2027-03-08 |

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
