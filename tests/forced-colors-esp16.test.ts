// ESP-16/ESP-20, resolucao integral 23/12/2026: cores forcadas com
// cores do sistema, foco e estado visiveis sem cor autoral, executando
// na suite que o CI ja roda.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (p: string) => readFileSync(p, "utf8");

describe("ESP-16 cores forcadas (forced-colors)", () => {
  it("elevacao-a11y.css declara forced-colors substancial com cores do sistema", () => {
    const css = ler("elevacao-a11y.css");
    expect(css).toContain("@media (forced-colors: active)");
    const bloco = css.slice(css.indexOf("@media (forced-colors: active)"));
    expect(bloco.length).toBeGreaterThan(700);
    for (const trecho of [
      "background: Canvas", "color: CanvasText", "color: LinkText",
      "background: ButtonFace", "color: ButtonText",
      "background: Field", "color: FieldText", "color: GrayText",
      ":focus-visible", "outline: 3px solid Highlight",
      "forced-color-adjust: auto", "::selection",
    ]) {
      expect(bloco).toContain(trecho);
    }
    expect(css).not.toContain("forced-color-adjust: none");
  });

  it("RUNBOOK de operacao presente, completo e sem travessao", () => {
    const rb = ler("RUNBOOK.md");
    for (const secao of ["## Escopo", "## Subida local", "## Publicação",
      "## Saúde e verificação", "## Incidente", "## Rollback",
      "## Contatos e papéis"]) {
      expect(rb).toContain(secao);
    }
    expect(rb).not.toContain("\u2014");
    expect(rb.toLowerCase()).not.toContain("canarytoken");
  });
});
