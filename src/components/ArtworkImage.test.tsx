import { render, screen } from "@testing-library/react";
import ArtworkImage from "./ArtworkImage";

const source = "/galeria-obras/528380e84032eb9d6b07da31f228e3b0630afd2607f1797abb5a3e784d0e8838.webp";

test("frames Entre tierras with the original photo and an explicit canvas boundary", () => {
  const { container } = render(<ArtworkImage src={source} alt="Entre tierras" />);
  expect(screen.getByRole("img", { name: "Entre tierras" })).toHaveAttribute("viewBox", "0 0 1320 1800");
  expect(container.querySelector("image")).toHaveAttribute("href", source);
  expect(container.querySelector("polygon")).toHaveAttribute("points", "0,15 1280,0 1320,1734 14,1798");
});

test("does not apply the framing to other photographs or replacements", () => {
  render(<ArtworkImage src="/galeria-obras/replacement.webp" alt="Otra obra" />);
  expect(screen.getByRole("img", { name: "Otra obra" })).toHaveAttribute("src", "/galeria-obras/replacement.webp");
});
