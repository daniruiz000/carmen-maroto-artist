import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Picture, picturesArray, catalogueCode } from "../data/data";

const DetailContent = ({ picture, index }: { picture: Picture; index: number; }) => {
  const [image, setImage] = useState(0);
  const [copyStatus, setCopyStatus] = useState("");
  const code = catalogueCode(picture.id);
  const copyCode = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("Código copiado.");
    } catch {
      setCopyStatus("Puedes seleccionar y copiar el código.");
    }
  };
  const zoom = useRef<HTMLDialogElement>(null);
  const enlarge = useRef<HTMLButtonElement>(null);
  const previous = picturesArray[(index - 1 + picturesArray.length) % picturesArray.length];
  const next = picturesArray[(index + 1) % picturesArray.length];

  return (
    <div className="shell detail">
      <Link className="text-link detail__back" to="/"><span aria-hidden="true">←</span> Volver a la colección</Link>
      <div className="detail__grid">
        <figure className="detail__media">
          <button ref={enlarge} className="detail__frame" type="button" onClick={() => { zoom.current?.showModal(); }} aria-label={`Ampliar imagen de ${picture.explain}`}>
            <img src={picture.img[image]} alt={picture.explain} />
            <span className="detail__zoom" aria-hidden="true">+</span>
          </button>
          {picture.img.length > 1 && <div className="thumbs" aria-label="Vistas de la obra">
            {picture.img.map((src, position) => <button key={src} type="button" aria-pressed={image === position} aria-label={`Vista ${position + 1}`} onClick={() => { setImage(position); }}><img src={src} alt="" /></button>)}
          </div>}
        </figure>
        <div className="detail__info">
          <p className="eyebrow"><span aria-hidden="true" /> Obra</p>
          <h1>{picture.explain.replace(/\.$/, "")}</h1>
          <div className="detail__code">
            <code className="work-code"><span className="visually-hidden">Código de obra: </span>{code}</code>
            <button type="button" className="copy-code" onClick={() => { void copyCode(); }}>Copiar código</button>
            <span className="copy-status" role="status">{copyStatus}</span>
          </div>
          <p className="detail__artist">Carmen Maroto</p>
          <Link to="/contact" className="button button--outline">Consultar por esta obra <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
      {picturesArray.length > 1 && <nav className="detail-nav" aria-label="Navegar por las obras">
        <Link to={`/picture-detail/${previous.id}`}><span aria-hidden="true">←</span> Obra anterior</Link>
        <span className="micro">{index + 1} / {picturesArray.length}</span>
        <Link to={`/picture-detail/${next.id}`}>Obra siguiente <span aria-hidden="true">→</span></Link>
      </nav>}
      <dialog ref={zoom} className="zoom-dialog" aria-label="Obra ampliada" onClose={() => { enlarge.current?.focus(); }} onClick={(event) => {
        if (event.target === event.currentTarget) zoom.current?.close();
      }}>
        <button type="button" className="zoom-dialog__close" onClick={() => { zoom.current?.close(); }} aria-label="Cerrar ampliación">×</button>
        <img src={picture.img[image]} alt={picture.explain} />
      </dialog>
    </div>
  );
};

const PictureDetail = () => {
  const { id } = useParams();
  const index = picturesArray.findIndex((picture) => String(picture.id) === id);
  if (index < 0) return <div className="shell simple-page"><h1>Obra no encontrada</h1><Link className="button" to="/">Volver a la colección</Link></div>;
  return <DetailContent key={id} picture={picturesArray[index]} index={index} />;
};

export default PictureDetail;
