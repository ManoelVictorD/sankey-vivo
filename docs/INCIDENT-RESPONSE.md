# Resposta a Incidente — sankey-vivo

> Plano curto (baseline A26): o que fazer quando uma vulnerabilidade
> ou incidente for encontrado neste projeto. Site estático (React +
> Vite + Three.js + d3-sankey), sem back-end, sem dado de usuário,
> publicado no GitHub Pages.

## 1. Quem age

- **Responsável:** Manoel Victor Duarte (mantenedor, e-mail
  victorduarterabelo@gmail.com).
- **Repórter:** quem encontrou o problema (ver SECURITY.md — o
  reporte é por e-mail, nunca em issue pública).

## 2. Como conter

| Cenário | Contenção imediata |
| ------- | ------------------ |
| Segredo vazou no repo (commit, issue, log de CI) | Revogar/rotacionar o segredo imediatamente (segredo vazado = comprometido — apagar do histórico não basta); remover do código; o Gitleaks no CI e o secret scanning + push protection bloqueiam novos casos |
| Dependência vulnerável (HIGH/CRITICAL) | Atualizar a dependência (Dependabot) ou registrar o risco no THREAT-MODEL com prazo; o CI (`npm audit --audit-level=high` + Trivy) bloqueia o merge até resolver |
| Conteúdo publicado comprometido (bundle adulterado, supply-chain) | Reverter o deploy para o último commit verde conhecido; investigar o lockfile e as Actions fixadas por SHA (`actions.lock`); publicar correção e registrar no THREAT-MODEL |
| Site fora do ar (GitHub Pages) | O monitoramento horário (`.github/workflows/uptime.yml`) abre issue de alerta; conferir o status do GitHub e o último run do Deploy GitHub Pages; o projeto roda localmente (`npm run preview`) sem depender do host |
| Erro de cálculo no fluxo (número errado na tela) | Corrigir o modelo em `src/lib/flow.ts`; o teste adversário e os testes de propriedade têm que continuar verdes; os valores são simulados, mas um erro de conta é erro do mesmo jeito |
| Alerta do Scorecard / code scanning | Verificar no THREAT-MODEL §4 se já é disposição conhecida (maturidade); se for achado novo, corrigir antes da próxima release |

## 3. Prazos

- **Crítico (segredo vazado, conteúdo comprometido):** correção em até
  **24 h** após a confirmação.
- **Alto (dependência HIGH/CRITICAL, site fora do ar):** correção na
  próxima janela de trabalho, no máximo **7 dias**.
- **Outros:** próximo ciclo, com prazo registrado na issue.

## 4. Como comunicar

- Usuários afetados: aviso no README (seção de segurança) e na
  release de correção, com o que fazer.
- O repórter recebe retorno em até 5 dias úteis (ver SECURITY.md).
- Sem dado sensível na comunicação pública: nunca reproduzir o segredo
  que vazou.

## 5. Como registrar (post-mortem)

Toda correção de incidente ganha uma entrada no THREAT-MODEL.md (e em
`docs/TESTE-ADVERSARIO.md`, se for vetor adversário) com:

- o que aconteceu, o vetor, o impacto;
- o controle que falhou e o que mudou;
- o teste (adversário, de propriedade ou de regressão) que passa a
  cobrir o vetor.
