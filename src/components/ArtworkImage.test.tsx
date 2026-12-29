import { render, screen } from "@testing-library/react";
import ArtworkImage from "./ArtworkImage";

const source = "/galeria-obras/528380e84032eb9d6b07da31f228e3b0630afd2607f1797abb5a3e784d0e8838.webp";

test("frames Entre tierras with the original photo and a rectangular perspective correction", () => {
  const { container } = render(<ArtworkImage src={source} alt="Entre tierras" />);
  expect(screen.getByRole("img", { name: "Entre tierras" })).toHaveAttribute("viewBox", "0 0 1300 1760");
  expect(container.querySelector("foreignObject img")).toHaveAttribute("src", source);
  expect(container.querySelector("foreignObject img")).toHaveStyle({ transformOrigin: "0 0" });
});

test("does not apply the framing to other photographs or replacements", () => {
  render(<ArtworkImage src="/galeria-obras/replacement.webp" alt="Otra obra" />);
  expect(screen.getByRole("img", { name: "Otra obra" })).toHaveAttribute("src", "/galeria-obras/replacement.webp");
});

test("frames Tierras y aguas separately around its own canvas boundary", () => {
  const src = "/galeria-obras/77a9101adade73311368a9e1d5f04049c87a6972f626f7c568cde43cfd467389.webp";
  const { container } = render(<ArtworkImage src={src} alt="Tierras y aguas" />);
  expect(screen.getByRole("img", { name: "Tierras y aguas" })).toHaveAttribute("viewBox", "0 15 1297 1697");
  expect(container.querySelector("image")).toHaveAttribute("href", src);
  expect(container.querySelector("polygon")).toHaveAttribute("points", "43,39 1272,16 1296,1711 0,1699 0,1450");
});


test("frames Oleaje to its rectangular canvas without altering the source photograph", () => {
  const src = "/galeria-obras/c8a68596e44c80343d371c012f78193ebfcdf3eb103c715b16d5b7fe0f0ef91d.webp";
  const { container } = render(<ArtworkImage src={src} alt="Oleaje" />);
  expect(screen.getByRole("img", { name: "Oleaje" })).toHaveAttribute("viewBox", "0 0 1800 1333");
  expect(container.querySelector("foreignObject img")).toHaveAttribute("src", src);
  expect(container.querySelector("foreignObject")).toHaveAttribute("overflow", "hidden");
});
