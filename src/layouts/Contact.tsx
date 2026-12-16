import { Link } from "react-router-dom";
import image from "../assets/img/cuadros/DSC00067.jpg";

const Contact = () => (
  <div className="shell contact-page">
    <section className="contact-panel">
      <div className="contact-panel__text">
        <p className="eyebrow"><span aria-hidden="true" /> Contacto</p>
        <h1>Hablemos <em>de pintura.</em></h1>
        <p>Para consultar por una obra de la colección, puedes ponerte en contacto conmigo.</p>
        <ul className="contact-links">
          <li><a href="mailto:carmen0maroto@gmail.com"><span>Correo electrónico</span><strong>carmen0maroto@gmail.com</strong><span aria-hidden="true">↗</span></a></li>
          <li><a href="tel:+34616667144"><span>Teléfono</span><strong>616 667 144</strong><span aria-hidden="true">↗</span></a></li>
        </ul>
        <Link to="/" className="text-link"><span aria-hidden="true">←</span> Volver a la colección</Link>
      </div>
      <img src={image} alt="" decoding="async" />
    </section>
  </div>
);

export default Contact;
