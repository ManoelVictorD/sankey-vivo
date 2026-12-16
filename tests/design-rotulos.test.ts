/** Regressão 16/12/2026: rótulos ilegíveis de tão pequenos sobre
 * fundo roxo saturado. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
const css = readFileSync('src/index.css', 'utf8');
describe('legibilidade dos rótulos', () => {
  it('rótulo de nó com pelo menos 13px', () => {
    expect(css).toContain('font-size: 13.5px');
  });
  it('fundo do palco sem roxo saturado', () => {
    expect(css).not.toContain('#6d28d9');
  });
});
