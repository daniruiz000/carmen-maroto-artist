import { Link } from "react-router-dom";
import { catalogueCode, picturesArray } from "../data/data";

const Collection = () => {
  const featured = picturesArray[0];

  return (
    <>
      <section className="shell hero" aria-labelledby="gallery-title">
        <div className="hero__copy">
          <p className="eyebrow"><span aria-hidden="true" /> Galería de pintura</p>
          <h1 id="gallery-title">Carmen<br /><em>Maroto</em></h1>
          <p className="hero__intro">Una selección de pintura abstracta. Luz, materia y color.</p>
          <a className="button" href="#coleccion" onClick={(event) => {
            event.preventDefault();
            document.getElementById("coleccion")?.focus({ preventScroll: true });
            document.getElementById("coleccion")?.scrollIntoView();
          }}>Explorar la colección <span aria-hidden="true">↓</span></a>
        </div>
        {featured && <figure className="hero__art">
          <Link className="hero__frame" to={`/picture-detail/${featured.id}`} aria-label={`Ver obra destacada: ${featured.explain}`}>
            <img src={featured.img[0]} alt={featured.explain} width="1164" height="1164" loading="eager" />
          </Link>
          <figcaption className="caption"><span>Obra destacada</span><em>{featured.explain}</em></figcaption>
        </figure>}
      </section>
      <section id="coleccion" tabIndex={-1} className="shell gallery" aria-labelledby="collection-title">
        <div className="section-head">
          <div><p className="eyebrow"><span aria-hidden="true" /> Obra seleccionada</p><h2 id="collection-title">Colección</h2></div>
          <p className="micro">{picturesArray.length} obras</p>
        </div>
        {!picturesArray.length && <p>No hay obras disponibles en este momento.</p>}
        <div className="gallery__grid">
          {picturesArray.map((picture, position) => (
            <article key={picture.id} className={`art-card${position < 4 ? " art-card--large" : ""}${picture.imported ? " art-card--imported" : ""}`}>
              <Link to={`/picture-detail/${picture.id}`} className="art-card__link">
                <div className="art-card__image"><img src={picture.img[0]} alt="" loading="lazy" decoding="async" /></div>
                <div className="art-card__caption">
                  <div className="art-card__label">
                    <h3>{picture.explain}</h3>
                    <span className="work-code">{catalogueCode(picture.id)}</span>
                  </div>
                  <span className="art-card__arrow" aria-hidden="true">↗</span>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </section>
      <section className="shell gallery-end"><div><p className="micro">Detrás de la obra</p><h2>Conoce a Carmen</h2></div><Link to="/aboutme" className="button button--outline">La artista <span aria-hidden="true">↗</span></Link></section>
    </>
  );
};

export default Collection;
