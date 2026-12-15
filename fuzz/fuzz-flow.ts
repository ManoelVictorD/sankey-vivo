// A46 — fuzz property-based (fast-check) das buscas/formatadores puros:
// id forjado nunca quebra e formatador nunca lanca (A9/A10).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buscarCategoria,
  buscarCenario,
  buscarPeriodo,
  formatarBRL,
  formatarBRLExato,
  formatarPercentual,
  validarSelecao,
} from '../src/lib/flow';

const runs = Number(process.env.FUZZ_RUNS ?? 1000);

describe('fuzz selecao e formatadores', () => {
  it('buscas com id arbitrario nao lancam', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      // id desconhecido: undefined (fail-closed), nunca excecao
      expect(buscarPeriodo(s) === undefined || typeof buscarPeriodo(s) === 'object').toBe(true);
      expect(buscarCategoria(s) === undefined || typeof buscarCategoria(s) === 'object').toBe(true);
      expect(buscarCenario(s) === undefined || typeof buscarCenario(s) === 'object').toBe(true);
    }), { numRuns: runs });
  });
  it('validarSelecao sempre devolve selecao valida', () => {
    fc.assert(fc.property(fc.string(), fc.string(), fc.string(), (a, b, c) => {
      const sel = validarSelecao(a, b, c);
      expect(typeof sel.valido).toBe('boolean');
      expect(Array.isArray(sel.erros)).toBe(true);
    }), { numRuns: runs });
  });
  it('formatadores nunca lancam', () => {
    fc.assert(fc.property(fc.double(), (v) => {
      expect(typeof formatarBRL(v)).toBe('string');
      expect(typeof formatarBRLExato(v)).toBe('string');
      expect(typeof formatarPercentual(v)).toBe('string');
    }), { numRuns: runs });
  });
});
