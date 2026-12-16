import { Link } from "react-router-dom";
import fotoSobreMi from "../assets/img/cuadros/fotoSobreMi.jpg";
import fotoDetalle from "../assets/img/cuadros/DSC00081.jpg";

const AboutMe = () => (
  <div className="shell artist">
    <section className="artist__intro">
      <div>
        <p className="eyebrow"><span aria-hidden="true" /> La artista</p>
        <h1>Carmen <em>Maroto</em></h1>
        <p className="standfirst">Mi viaje artístico comenzó en talleres locales, donde aprendí las bases de la pintura.</p>
        <p>Con los años he seguido explorando de forma autodidacta. Los libros y los vídeos de otros artistas me han acompañado mientras experimentaba y desarrollaba mi técnica.</p>
        <Link to="/" className="button button--outline">Ver la colección <span aria-hidden="true">↗</span></Link>
      </div>
      <figure><img src={fotoSobreMi} alt="Fotografía de la sección sobre Carmen Maroto" decoding="async" /><figcaption className="caption"><span>Carmen Maroto</span><em>La artista</em></figcaption></figure>
    </section>
    <section className="artist__statement">
      <img src={fotoDetalle} alt="Carmen Maroto sentada entre sus cuadros" width={1616} height={1080} loading="lazy" decoding="async" />
      <div><p className="eyebrow"><span aria-hidden="true" /> Sobre esta galería</p><h2>Una selección personal</h2><p>Aquí comparto algunas de mis obras. Espero que disfrutéis al contemplarlas tanto como yo he disfrutado pintándolas.</p></div>
    </section>
  </div>
);

export default AboutMe;
