# SLO e recuperação — Sankey Vivo

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca: decisão de 31/12/2026 (ESP-10)

Não há serviço residente neste repositório: 0 processos próprios em
produção, a página é estática e os números são simulados no
navegador de quem visita. Sem comportamento de servidor para sondar
de fora nem métrica interna de processo, o monitoramento caixa-preta
combinado ao caixa-branca não tem superfície aqui. Gatilho nomeado:
se o Sankey ganhar servidor próprio que responda a quem usa, esta
decisão cai e entram sonda externa de sintoma, métrica interna de
causa e regra de chamado ligando os dois, antes da estreia.

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

Chamar alguem so quando tres coisas aparecem juntas: o fluxo publicado mostra numero errado ou a pagina nao abre para quem visita, existe correcao possivel agora (voltar a release anterior ou corrigir o calculo) e o dano e visivel para quem decide pelo Sankey. Aviso de ferramenta, captura divergente sem erro de numero e lentidao isolada viram registro e painel, sem acordar ninguem.
