import { render, screen } from "@testing-library/react";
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
  expect(screen.getByRole("link", { name: /Obra nueva de prueba/ })).toHaveAttribute("href", "#/picture-detail/10");
  expect(screen.queryByText("Obra oculta")).not.toBeInTheDocument();
  expect(screen.queryByText("Obra retirada")).not.toBeInTheDocument();
});

test("keeps the numeric deep link and shows the public asset and catalogue code", () => {
  window.history.replaceState(null, "", "/#/picture-detail/10");
  render(<App />);
  expect(screen.getByRole("heading", { name: "Obra nueva de prueba" })).toBeVisible();
  expect(screen.getByText("Obra CM-011")).toBeVisible();
  expect(screen.getAllByRole("img", { name: "Obra nueva de prueba" })[0]).toHaveAttribute("src", "/galeria-obras/" + "a".repeat(64) + ".webp");
});

test.each([0, 11, 12])("does not render a hidden or retired deep link (%i)", (id) => {
  window.history.replaceState(null, "", "/#/picture-detail/" + id);
  render(<App />);
  expect(screen.getByRole("heading", { name: "Obra no encontrada" })).toBeVisible();
});
