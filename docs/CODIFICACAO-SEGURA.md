# Padrão de codificação segura: Sankey Vivo

Versão 1, 31/12/2026. Referência: NIST SP 800-218 (SSDF 1.1),
prática PW.5.1, padrão de codificação segura por linguagem.

## TypeScript e React (src/, tests/)

1. Entrada de filtro só entra por identificador conferido contra o
   catálogo em `src/lib/flow.ts`; identificador desconhecido falha
   fechado em `validarSelecao`, nunca desenha fluxo inventado.
2. Saída para a tela passa pelo React, que escapa texto por padrão;
   `dangerouslySetInnerHTML` é proibido neste repositório e a busca
   por esse nome na revisão reprova a entrega.
3. Exportação CSV e JSON monta texto a partir dos números do modelo,
   sem concatenar entrada livre de quem usa em fórmula de planilha.
4. Erro de seleção vira mensagem curta na interface, sem pilha, sem
   caminho de arquivo e sem dado de quem usa.
5. Registro no console em produção é zero; o verificador de console
   do CI reprova mensagem nova.

## Ferramenta que cobra o padrão

ESLint com `eslint.config.js` (regras recomendadas do ESLint e do
typescript-eslint, mais react-hooks) roda no CI e reprova violação;
`scripts/format-check.mjs` reprova espaço no fim de linha e arquivo
sem quebra final; `tsc` em modo estrito reprova tipo frouxo. O teste
`tests/esp-2026-12-31.test.ts` confere que essas três peças continuam
presentes e nomeadas, para o padrão não virar só documento.
