import manifest from "./catalogo.json";

export interface Picture {
  id: number;
  code: string;
  title: string;
  img: string[];
  explain: string;
  description?: string;
  alt: string;
  contain: boolean;
}

interface CatalogueWork {
  id: number;
  code: string;
  title: string;
  images: string[];
  explain?: string;
  description?: string;
  alt?: string;
  framing: string;
  status: string;
}

interface Catalogue {
  version: number;
  works: CatalogueWork[];
}

const catalogue: Catalogue = manifest;
if (catalogue.version !== 2) throw new Error("Unsupported gallery catalogue version");

const imagePath = /^galeria-obras\/(?:originales\/cuadro\d+\.jpg|[a-f0-9]{64}\.webp)$/;
const assetBase = (process.env.PUBLIC_URL || "").replace(/\/$/, "");

const displayTitle = (value: string) => {
  const titleLetters = Array.from(value.trim());
  const initialIndex = titleLetters.findIndex(
    (letter) => letter.toLocaleLowerCase("es") !== letter.toLocaleUpperCase("es"),
  );
  if (initialIndex !== -1) {
    titleLetters[initialIndex] = titleLetters[initialIndex].toLocaleUpperCase("es");
  }
  return titleLetters.join("");
};

export const picturesArray: Picture[] = catalogue.works
  .filter((work) => work.status === "published" && work.images.length > 0 && work.images.every((asset) => imagePath.test(asset)))
  .map((work) => {
    const title = displayTitle(work.title);
    return {
      id: work.id,
      code: work.code,
      title,
      img: work.images.map((asset) => assetBase + "/" + asset),
      explain: work.explain ?? title,
      description: work.description?.trim(),
      alt: work.alt ?? title,
      contain: work.framing === "contain",
    };
  })
  .sort((a, b) => a.id - b.id);
