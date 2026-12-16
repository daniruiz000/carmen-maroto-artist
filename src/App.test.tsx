import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  window.history.replaceState(null, "", "/#/");
  window.scrollTo = jest.fn();
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

test("shows all ten original works and opens a deep link", async () => {
  render(<App />);
  expect(screen.getByRole("heading", { name: /Carmen Maroto/i })).toBeVisible();
  expect(screen.getAllByRole("article")).toHaveLength(10);
  fireEvent.click(screen.getByRole("link", { name: /El caos ordenado[.\s]+CM-002/i }));
  expect(await screen.findByRole("heading", { name: "El caos ordenado" })).toBeVisible();
  expect(window.location.hash).toBe("#/picture-detail/1");
});

test("navigates through artwork and resets alternate views", async () => {
  window.history.replaceState(null, "", "/#/picture-detail/0");
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "Vista 2" }));
  expect(screen.getByRole("button", { name: "Vista 2" })).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("link", { name: /Obra siguiente/i }));
  expect(await screen.findByRole("heading", { name: "El caos ordenado" })).toBeVisible();
  fireEvent.click(screen.getByRole("link", { name: /Obra anterior/i }));
  expect(await screen.findByRole("button", { name: "Vista 1" })).toHaveAttribute("aria-pressed", "true");
});

test("preserves the contact route and handles an unknown work", async () => {
  window.history.replaceState(null, "", "/#/picture-detail/999");
  render(<App />);
  expect(screen.getByRole("heading", { name: "Obra no encontrada" })).toBeVisible();
  fireEvent.click(screen.getAllByRole("link", { name: /^Contacto/i })[0]);
  expect(await screen.findByRole("heading", { name: /Hablemos de pintura/i })).toBeVisible();
  expect(screen.getByRole("link", { name: /Correo electrónico/i })).toHaveAttribute("href", expect.stringMatching(/^mailto:/));
  expect(document.querySelector('a[href^="tel:"]')).not.toBeInTheDocument();
});

test("shows the full studio portrait in La artista", async () => {
  render(<App />);
  fireEvent.click(screen.getAllByRole("link", { name: /^La artista/i })[0]);
  const portrait = await screen.findByRole("img", { name: /Carmen Maroto sentada entre sus cuadros/i });
  expect(portrait).toHaveAttribute("width", "1616");
  expect(portrait).toHaveAttribute("height", "1080");
});
