import { useId } from "react";

const framing: Record<string, { viewBox: string; width: number; height: number; points: string; }> = {
  "528380e84032eb9d6b07da31f228e3b0630afd2607f1797abb5a3e784d0e8838.webp": {
    viewBox: "0 0 1320 1800", width: 1320, height: 1800, points: "0,15 1280,0 1320,1734 14,1798",
  },
  "77a9101adade73311368a9e1d5f04049c87a6972f626f7c568cde43cfd467389.webp": {
    viewBox: "0 15 1297 1697", width: 1297, height: 1697, points: "43,39 1272,16 1296,1711 0,1699 0,1450",
  },
};

interface Props { src: string; alt: string; loading?: "lazy" | "eager"; decoding?: "async" | "auto" | "sync"; }

const ArtworkImage = ({ src, alt, loading, decoding }: Props) => {
  const clip = useId();
  const crop = framing[src.split("/").pop() ?? ""];
  if (!crop) return <img src={src} alt={alt} loading={loading} decoding={decoding} />;

  // Frame only the referenced photographs along the actual canvas edges; the source pixels remain unchanged.
  return <svg className="artwork-image--canvas" viewBox={crop.viewBox} width={crop.width} height={crop.height}
    role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}>
    <defs>
      <clipPath id={clip} clipPathUnits="userSpaceOnUse">
        <polygon points={crop.points} />
      </clipPath>
    </defs>
    <image href={src} width="1350" height="1800" clipPath={`url(#${clip})`} />
  </svg>;
};

export default ArtworkImage;
