/** Regressão 29/12/2026 (AUD-04): CLS 0,3730 em 1024x800 e 0,4083 em
 * 1024x768 sob rede lenta. Causas medidas: título com max-width em ch
 * caía de 3 para 2 linhas na troca da fonte de reserva pela
 * Montserrat; cabeçalho do gráfico alternava de altura conforme o
 * texto do indicador de etapa, movendo o Sankey; esqueleto de carga
 * com margem colapsada encolhia o corpo ao assumir o aplicativo. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/index.css', 'utf8');
const vite = readFileSync('vite.config.ts', 'utf8');
describe('reserva contra deslocamento de layout', () => {
  it('título com largura em em via token, nunca em ch', () => {
    expect(css).toContain('--largura-titulo-topo: 12.3em');
    expect(css).toContain('max-width: var(--largura-titulo-topo)');
    expect(css).not.toContain('max-width: 18ch');
  });
  it('cabeçalho do gráfico com altura reservada por faixa', () => {
    expect(css).toContain('min-height: var(--altura-cabecalho-grafico)');
    expect(css).toContain('--altura-cabecalho-grafico: 68px');
    expect(css).toContain('--altura-cabecalho-grafico: 90px');
    expect(css).toContain('--altura-cabecalho-grafico: 110px');
  });
  it('raiz com altura da tela e esqueleto sem margem colapsada', () => {
    expect(css).toContain('--altura-minima-raiz: 100dvh');
    expect(css).toContain('min-height: var(--altura-minima-raiz)');
    expect(css).not.toContain('margin:2rem auto');
  });
  it('preload das fontes latinas em uso no build', () => {
    expect(vite).toContain('montserrat-latin-800-normal');
    expect(vite).toContain('inter-latin-400-normal');
    expect(vite).toContain('rel: "preload"');
  });
});
