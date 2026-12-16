import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="site-footer">
    <div className="shell site-footer__inner">
      <Link className="wordmark" to="/"><span className="wordmark__symbol" aria-hidden="true">✷</span>Carmen Maroto</Link>
      <span className="micro">Pintura abstracta</span>
      <Link to="/contact" className="text-link">Contacto <span aria-hidden="true">↗</span></Link>
    </div>
  </footer>
);

export default Footer;
