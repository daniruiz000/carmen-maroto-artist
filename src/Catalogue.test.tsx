import { fireEvent, render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("./data/catalogo.json", () => ({
  version: 1,
  nextId: 14,
  hidden: [0, 11],
  processed: [],
  works: [
    { id: 10, title: "Obra nueva de prueba", asset: "galeria-obras/" + "a".repeat(64) + ".webp", digest: "a".repeat(64) },
    { id: 11, title: "Obra oculta", asset: "galeria-obras/" + "b".repeat(64) + ".webp", digest: "b".repeat(64) },
    { id: 12, title: "Obra retirada", asset: "galeria-obras/" + "c".repeat(64) + ".webp", digest: "c".repeat(64), status: "retired" },
  ],
}));

beforeEach(() => {
  window.history.replaceState(null, "", "/#/");
  window.scrollTo = jest.fn();
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

test("appends the generated work without showing hidden or retired works", () => {
  render(<App />);
  expect(screen.getAllByRole("article")).toHaveLength(10);
  expect(screen.getByRole("link", { name: /Obra nueva de prueba\s+CM-011/ })).toHaveAttribute("href", "#/picture-detail/10");
  expect(screen.queryByText("Obra oculta")).not.toBeInTheDocument();
  expect(screen.queryByText("Obra retirada")).not.toBeInTheDocument();
});

test("keeps the numeric deep link and shows the public asset and catalogue code", () => {
  window.history.replaceState(null, "", "/#/picture-detail/10");
  render(<App />);
  expect(screen.getByRole("heading", { name: "Obra nueva de prueba" })).toBeVisible();
  expect(screen.getByText("CM-011")).toBeVisible();
  expect(screen.getAllByRole("img", { name: "Obra nueva de prueba" })[0]).toHaveAttribute("src", "/galeria-obras/" + "a".repeat(64) + ".webp");
});

test.each([0, 11, 12])("does not render a hidden or retired deep link (%i)", (id) => {
  window.history.replaceState(null, "", "/#/picture-detail/" + id);
  render(<App />);
  expect(screen.getByRole("heading", { name: "Obra no encontrada" })).toBeVisible();
});

test("copies the exact artwork code from its detail", async () => {
  window.history.replaceState(null, "", "/#/picture-detail/10");
  const writeText = jest.fn().mockResolvedValue(undefined);
  const old = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  try {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar código" }));
    expect(await screen.findByText("Código copiado.")).toBeVisible();
    expect(writeText).toHaveBeenCalledWith("CM-011");
  } finally {
    if (old) Object.defineProperty(navigator, "clipboard", old);
    else Reflect.deleteProperty(navigator, "clipboard");
  }
});
