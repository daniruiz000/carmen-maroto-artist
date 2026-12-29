import { useId } from "react";

const framing: Record<string, { viewBox: string; width: number; height: number; points: string; }> = {
  "77a9101adade73311368a9e1d5f04049c87a6972f626f7c568cde43cfd467389.webp": {
    viewBox: "0 15 1297 1697", width: 1297, height: 1697, points: "43,39 1272,16 1296,1711 0,1699 0,1450",
  },
};

interface Props { src: string; alt: string; loading?: "lazy" | "eager"; decoding?: "async" | "auto" | "sync"; }

const ArtworkImage = ({ src, alt, loading, decoding }: Props) => {
  const clip = useId();
  const crop = framing[src.split("/").pop() ?? ""];

  // Rectify the four corners of Entre tierras without changing the source photograph.
  if (src.endsWith("/528380e84032eb9d6b07da31f228e3b0630afd2607f1797abb5a3e784d0e8838.webp")) {
    return <svg className="artwork-image--canvas" viewBox="0 0 1300 1760" width="1300" height="1760"
      role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}>
      <foreignObject width="1300" height="1760" overflow="hidden">
        <img src={src} alt="" style={{
          width: 1350,
          height: 1800,
          maxWidth: "none",
          maxHeight: "none",
          transformOrigin: "0 0",
          transform: "matrix3d(0.988537735994, 0.011813746049, 0, -0.000020766388, -0.00776193399, 1.008106329472, 0, 0.000012049582, 0, 0, 1, 0, 0.116429009848, -15.121594942084, 0, 1)",
        }} />
      </foreignObject>
    </svg>;
  }

  // Oleaje: keep the original photograph and frame the near-horizontal lower canvas edge.
  if (src.endsWith("/c8a68596e44c80343d371c012f78193ebfcdf3eb103c715b16d5b7fe0f0ef91d.webp")) {
    return <svg className="artwork-image--canvas" viewBox="0 0 1800 1333" width="1800" height="1333"
      role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}>
      <foreignObject width="1800" height="1333" overflow="hidden">
        <img src={src} alt="" style={{
          width: 1800,
          height: 1350,
          maxWidth: "none",
          maxHeight: "none",
          transformOrigin: "0 0",
          transform: "matrix3d(1.015873015873, 0, 0, 0.000008818342, 0, 1.007558578987, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)",
        }} />
      </foreignObject>
    </svg>;
  }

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
