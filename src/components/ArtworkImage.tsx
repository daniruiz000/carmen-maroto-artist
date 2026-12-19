import { useId } from "react";

const entreTierras = "528380e84032eb9d6b07da31f228e3b0630afd2607f1797abb5a3e784d0e8838.webp";

interface Props { src: string; alt: string; loading?: "lazy" | "eager"; decoding?: "async" | "auto" | "sync"; }

const ArtworkImage = ({ src, alt, loading, decoding }: Props) => {
  const clip = useId();
  if (!src.endsWith("/" + entreTierras)) return <img src={src} alt={alt} loading={loading} decoding={decoding} />;

  // Frame only this photograph along the actual canvas edges; the source pixels remain unchanged.
  return <svg className="artwork-image--canvas" viewBox="0 0 1320 1800" width="1320" height="1800"
    role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={!alt || undefined}>
    <defs>
      <clipPath id={clip} clipPathUnits="userSpaceOnUse">
        <polygon points="0,15 1280,0 1320,1734 14,1798" />
      </clipPath>
    </defs>
    <image href={src} width="1350" height="1800" clipPath={`url(#${clip})`} />
  </svg>;
};

export default ArtworkImage;
