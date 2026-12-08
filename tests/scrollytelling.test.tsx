// Testes do scrollytelling: o indicador de etapa acompanha a rolagem nos
// dois sentidos — inclusive ao voltar ao topo.
//
// Regressão do teste manual de 2026-12-08: sem o handler de onStepExit, o
// indicador ficava preso na última etapa visitada (voltar ao topo com Home
// mantinha "Etapa 6 de 6" com a etapa 1 na tela). O scrollama é mockado
// aqui: o jsdom não tem IntersectionObserver, então o App real nunca
// chegaria a registrar os handlers sem o mock.

import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

type Passo = { element: Element; index: number; direction: "up" | "down" };

const instancia = {
  setup: () => instancia,
  onStepEnter: (cb: (r: Passo) => void) => {
    (instancia as unknown as Record<string, unknown>).__onEnter = cb;
    return instancia;
  },
  onStepExit: (cb: (r: Passo) => void) => {
    (instancia as unknown as Record<string, unknown>).__onExit = cb;
    return instancia;
  },
  resize: () => {},
  destroy: () => {},
};

vi.mock("scrollama", () => ({ default: () => instancia }));

function indicador() {
  // O rótulo "Etapa N de 6" existe também no artigo da etapa; o indicador
  // é o <span class="etapa-indicador"> do cabeçalho do gráfico.
  const el = document.querySelector(".etapa-indicador");
  if (!el) throw new Error("indicador de etapa não encontrado");
  return el.textContent ?? "";
}

function expectIndicador(rotulo: string) {
  expect(indicador()).toContain(rotulo);
}

function entrar(indice: number) {
  const cb = (instancia as unknown as Record<string, (r: Passo) => void>).__onEnter;
  act(() => cb({ element: document.createElement("article"), index: indice, direction: "down" }));
}

function sair(indice: number, direcao: "up" | "down") {
  const cb = (instancia as unknown as Record<string, (r: Passo) => void>).__onExit;
  act(() => cb({ element: document.createElement("article"), index: indice, direction: direcao }));
}

beforeEach(() => {
  // O App só registra o scrollama quando há IntersectionObserver.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("indicador de etapa do scrollytelling", () => {
  it("começa na etapa 1 e avança ao entrar nas etapas", () => {
    render(<App />);
    expectIndicador("Etapa 1 de 6");
    entrar(5);
    expectIndicador("Etapa 6 de 6");
  });

  it("voltar ao topo reseta o indicador para a etapa 1 (regressão 08/12)", () => {
    render(<App />);
    entrar(5);
    expectIndicador("Etapa 6 de 6");
    // Salto ao topo (Home): as etapas saem para cima, da 6 até a 1.
    sair(5, "up");
    expectIndicador("Etapa 5 de 6");
    sair(4, "up");
    sair(3, "up");
    sair(2, "up");
    sair(1, "up");
    sair(0, "up");
    expectIndicador("Etapa 1 de 6");
  });

  it("sair de uma etapa para baixo não muda o indicador (a próxima entrada manda)", () => {
    render(<App />);
    entrar(2);
    expectIndicador("Etapa 3 de 6");
    sair(2, "down");
    expectIndicador("Etapa 3 de 6");
  });

  it("rolar para cima uma etapa volta exatamente uma etapa", () => {
    render(<App />);
    entrar(3);
    sair(3, "up");
    expectIndicador("Etapa 3 de 6");
  });
});
