// Estados da UI (A95) — guarda; exercício real no qa-visual (CI).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const html = readFileSync("index.html", "utf8");
const app = readFileSync("src/App.tsx", "utf8");
const sankey = readFileSync("src/components/Sankey3D.tsx", "utf8");
const qa = JSON.parse(readFileSync("scripts/qa-visual.json", "utf8"));
describe("estados-ui: carregando, vazio, erro", () => {
  it("carregando: skeleton no #root", () => {
    expect(html).toContain('data-estado="carregando"');
    expect(qa.estados.bloquear.length).toBeGreaterThan(0);
  });
  it("vazio: nenhuma faixa selecionada ainda", () => {
    expect(app).toContain("Nenhuma faixa selecionada ainda");
    expect(qa.estados.vazio.esperarTexto).toContain("Nenhuma faixa");
  });
  it("erro: WebGL indisponível com fallback em tabela", () => {
    expect(sankey).toContain('data-estado="erro"');
    expect(qa.estados.erro.esperarTexto).toContain("WebGL");
  });
});
