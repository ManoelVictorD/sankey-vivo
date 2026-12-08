# Política de Segurança — Sankey Vivo

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para vulnerabilidade de segurança.

Reporte por e-mail para **victorduarterabelo@gmail.com** com o assunto
`[sankey-vivo] vulnerabilidade`, descrevendo:

1. O que você encontrou e onde (arquivo/linha, versão);
2. Como reproduzir (passo a passo);
3. O impacto que você avalia.

**Prazo de resposta:** até 5 dias úteis para o primeiro retorno.
**Prazo de correção:** vulnerabilidade crítica (P0) em até 24 h após a
confirmação; alta (P1) na próxima janela de trabalho. O reporte é
reconhecido no CHANGELOG (se você quiser) e nunca gera retaliação.

## O que este projeto faz com os seus dados

- **Nada sai do seu navegador.** O site é 100% estático: não tem conta, não
  tem servidor, não tem nuvem, não tem telemetria, não tem analytics e não
  envia erro para terceiros.
- **Não há dado pessoal.** Todos os valores exibidos são **simulados**, de
  uma empresa fictícia. Não há dado real de nenhuma empresa nem de nenhuma
  pessoa — nem nos arquivos, nem no código, nem nos testes.
- **A exportação é local.** O CSV/JSON é gerado no seu navegador (Blob) e
  baixado por você. Nada é enviado a servidor nenhum.
- **Sem cookies, sem rastreador.** O site não define cookie e não carrega
  recurso de terceiros (fontes, scripts e estilos são bundlados via npm).

## O que este projeto NÃO protege

Ver `THREAT-MODEL.md` — a lista honesta: um site estático não protege a
máquina de quem usa, não valida decisão financeira e os números simulados
não devem ser usados como base de decisão real.
