# Especialistas por disciplina — vereditos (A110/F93)

Fechamento total 17/12/2026. Base: HEAD `2e4c786f9d135c8f252064b1c16138e5683380d5` (relido antes do push
desta passada; o commit desta passada é o HEAD seguinte). Cada
departamento aplicável com veredito e cadeia
referência→decisão→evidência, com método nomeado, critério verificável
e ferramenta real; N/A só por superfície inexistente nomeada. Correção
serializada por um dono por repo; especialistas leem em paralelo.
Divergência resolve-se por evidência/critério da disciplina, nunca média.

| Departamento | Veredito | Referência/método → decisão → evidência/critério |
|---|---|---|
| ESP-01 Produto/requisitos | PASSA | método JTBD/critérios de aceite, dor real (fluxo de dinheiro Sankey 3D scrollytelling) → escopo preservado, só refinamento → README + suíte verde |
| ESP-02 Arquitetura de software | PASSA | método fronteiras/ADR (arsenal arquitetura) → módulos preservados, QA isolado em scripts/ → docs de arquitetura/DESIGN + build verde |
| ESP-03 UX/UI/design system | PASSA | método design system por tokens + rubrica personalidade/overflow/sobreposição/corte (arsenal UI/UX: awesome-design-systems, a11yproject, lucide) → identidade própria do domínio, estados reais → qa-visual + screenshots olhados 1440/768/390 |
| ESP-04 Front-end | PASSA | método console-zero A39/A96, critério zero mensagens (Playwright page.on console/pageerror/requestfailed) → qa-visual + screenshots olhados 1440/768/390 |
| ESP-05 Back-end/API | N/A — sem back-end/API neste repo (superfície inexistente) | — |
| ESP-06 Dados/BI | PASSA | método dataviz honesta (dados simulados rotulados, tabela completa + CSV/JSON, participações somam 100%) → Sankey + tabela → testes flow/propriedade + antecipatórios |
| ESP-07 Mobile/PWA | N/A — sem app mobile nem PWA instalável (superfície inexistente) | — |
| ESP-08 Desktop | N/A — sem app desktop (superfície inexistente) | — |
| ESP-09 IoT/embarcado | N/A — sem firmware/hardware (superfície inexistente) | — |
| ESP-10 Cloud/DevOps/SRE | PASSA | método CI/CD custo zero, actions pinadas por SHA + actions.lock, critério CI verde no HEAD → workflows do repo |
| ESP-11 Segurança ofensiva | PASSA | método abuse cases/adversarial (OWASP), critério suíte adversarial/fuzz verde → CI |
| ESP-12 Segurança defensiva/AppSec | PASSA | método AppSec OWASP ASVS (SAST/DAST/SCA/secret-scan/canário A49), critério workflows de segurança verdes → CI do HEAD |
| ESP-13 Privacidade/LGPD/governança IA | PASSA | método LGPD minimização/base legal (ANPD), critério nenhum dado pessoal novo coletado → THREAT-MODEL/README |
| ESP-14 QA/testes | PASSA | método matriz 51 camadas + antecipatórios A109 (metamórfico/golden/combinatorial), critério suíte verde local e no CI | resolução ESP-14 2026-12-21: 6 linhas GAP da MATRIZ-TESTES fechadas (3 teste novo no CI, 1 evidência existente citada, 2 N/A por superfície); matriz sem GAP.
| ESP-15 Performance | PASSA | método performance budget medido (bytes/load, ratchet), critério dentro do teto → CI |
| ESP-16 Acessibilidade | PASSA | método WCAG 2.1 AA (a11yproject/W3C), ferramenta axe-core, critério zero critical/serious nos 3 viewports → qa-visual + screenshots olhados 1440/768/390 |
| ESP-17 Código limpo/higiene | PASSA | método A107 (lint/format/type reais, TODO com dono, sem monolito >800), critério CI verde + conferência nesta passada |
| ESP-18 Documentação/DX | PASSA | método DX/onboarding (README, exemplos), critério matriz de cobertura A108 registrada → docs/AUDITORIA-ESPECIALIZADA.md |
| ESP-19 Release/supply chain | PASSA | método supply chain (pinning exato, lockfile, SBOM/Scorecard), critério deps novas justificadas e fixadas → CI |
| ESP-20 Observabilidade/incidente | PASSA | método SRE observabilidade (uptime, console-zero, runbook), critério workflows ativos → repo |
| ESP-21 Dados/ML/IA | N/A — sem modelo ML/IA executando neste repo (superfície inexistente) | — |

## Passada de especialistas de 31/12/2026: fluxo simulado sem servidor

Base relida antes do push: HEAD `7f362edae9ff7e4f7ca797c2234b1d6c55a377cd`. Práticas da baseline A200 (estudo de 30/12/2026), uma por disciplina ESP-08 a ESP-14. Veredito por prática com cadeia referência, decisão e evidência; N/A só por superfície inexistente nomeada e buscada neste repositório.

| Prática | Veredito | Referência, decisão e evidência |
|---|---|---|
| ESP-08 Desktop | N/A | Electron, BrowserWindow e setContentProtection buscados em código e dependências: nada encontrado, a entrega é página web estática, sem janela de aplicativo desktop com dado sensível para proteger de captura. |
| ESP-09 IoT/embarcado | N/A | firmware, ESP32, MQTT e Arduino buscados no fonte: nenhum aparelho nem canal de rede de dispositivo existe neste repositório de visualização. |
| ESP-10 Cloud/DevOps/SRE | N/A | Google SRE, monitoramento caixa-preta e caixa-branca: sem serviço residente, 0 processos próprios, decisão com gatilho registrada em docs/SLO.md nesta passada. |
| ESP-11 Segurança ofensiva | N/A | OWASP WSTG-IDNT-04, enumeração de contas: não há cadastro, entrada, recuperação nem rota que responda sobre identificador de pessoa; os únicos identificadores são de período, categoria e cenário simulados. |
| ESP-12 Defensiva/AppSec | PASSA | NIST SSDF PW.5.1: padrão de codificação segura de TypeScript e React versionado em docs/CODIFICACAO-SEGURA.md, cobrado por ESLint, tsc estrito e format-check no CI, com teste conferindo a presença das peças. Correção real na mesma passada: override de minimatch alargado para ^11.0.31 em toda cópia, conforme A203, pois a cópia 3.1.5 do ESLint ficava abaixo do mínimo. |
| ESP-13 Privacidade/LGPD | N/A | LGPD artigo 39: dado simulado de empresa fictícia, nenhum dado pessoal tratado, sem controlador e sem operador; fronteira escrita no PRIVACY.md. |
| ESP-14 QA | PASSA | NASA NPR 7150.2D, MC/DC sobre validarSelecao: tabela com caso base e um par por condição em tests/esp-2026-12-31.test.ts, 3 de 3 condições provadas independentes. |

## ESP-15 a ESP-21 (2027-01-01)

| Pratica | Veredito | Evidencia nesta passada |
|---|---|---|
| ESP-15 imagem responsiva | N/A | Busca por img, picture, fundo raster e imagem dinamica na pagina: o Sankey e desenho vetorial e canvas, favicon SVG e capturas de baseline visual fora da interface. Sem imagem de conteudo, nao ha srcset para declarar. |
| ESP-16 titulo da pagina | PASSA | Titulo unico descritivo conferido no index; filtros de periodo, categoria e cenario sao controles da mesma vista, sem troca de pagina. Nenhum nome de empresa entra no titulo. |
| ESP-17 excecao nao ignorada | PASSA | Arquivo ilegivel do check-links justificado no lugar e goto inicial da QA visual virou aviso nomeado com a mensagem do erro. |
| ESP-18 ambiente documentado | PASSA | .env.example novo com as variaveis das ferramentas e do k6, sem valor real, e protecao de .env acrescentada ao .gitignore. |
| ESP-19 dependency review | PASSA | Conferido no ci.yml: so em pull_request, fail-on-severity high, action fixada por SHA completo. |
| ESP-20 alerta acionavel | PASSA | Criterio proprio registrado no docs/SLO.md nesta data. |
| ESP-21 esquema de modelo | N/A | Busca por treino, inferencia e biblioteca de modelo: fluxo financeiro calculado por regra deterministica sobre numeros simulados. Sem modelo servido, nao ha esquema de treino ou servico. |
