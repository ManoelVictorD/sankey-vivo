// Testes da interface: a página renderiza, os filtros redesenham os valores,
// a exportação existe e o aviso de dados simulados está na tela.
//
// Nota: os valores em R$ usam espaço inquebrável (U+00A0) na renderização;
// o normalizador do Testing Library casa o matcher com espaço comum, então
// os matchers aqui usam espaço comum — e getAllByText onde o valor aparece
// duas vezes (KPI + rodapé da tabela).

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../src/App";

describe("App", () => {
  it("renderiza o título, o aviso de dados simulados e as 6 etapas", () => {
    render(<App />);
    expect(screen.getByText("Para onde vai o dinheiro da empresa?")).toBeInTheDocument();
    expect(screen.getAllByText(/simulados/i).length).toBeGreaterThan(0);
    expect(screen.getByText("A receita entra")).toBeInTheDocument();
    expect(screen.getByText("O que sobra: o lucro")).toBeInTheDocument();
  });

  it("mostra a receita anual do cenário base (R$ 2.017.600)", () => {
    render(<App />);
    // KPI + rodapé da tabela mostram o mesmo total.
    expect(screen.getAllByText("R$ 2.017.600")).toHaveLength(2);
  });

  it("trocar o período para dezembro redesenha os valores", () => {
    render(<App />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "2026-12" } });
    // dez/2026: receita 160.000 × 1,25 = R$ 200.000
    expect(screen.getAllByText("R$ 200.000")).toHaveLength(2);
  });

  it("trocar para o cenário pessimista reduz o lucro exibido", () => {
    render(<App />);
    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[2], { target: { value: "pessimista" } });
    // lucro pessimista anual: R$ 94.323 (KPI + linha receita → lucro + rodapé)
    expect(screen.getAllByText("R$ 94.323")).toHaveLength(3);
  });

  it("a tabela traz todos os fluxos e os botões de exportação funcionam", () => {
    const criarURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:teste");
    const revogarURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const criarElemento = vi.spyOn(document, "createElement");
    render(<App />);
    expect(screen.getByText("Simples Nacional")).toBeInTheDocument();
    expect(screen.getAllByText("Lucro líquido")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /Exportar CSV/i }));
    expect(criarElemento).toHaveBeenCalledWith("a");
    expect(criarURL).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Exportar JSON/i }));
    expect(criarURL).toHaveBeenCalledTimes(2);
    criarURL.mockRestore();
    revogarURL.mockRestore();
    criarElemento.mockRestore();
  });

  it("sem WebGL, a página mostra a mensagem de fallback em vez de quebrar", () => {
    render(<App />);
    expect(screen.getByText(/não conseguiu iniciar o WebGL/i)).toBeInTheDocument();
  });
});
