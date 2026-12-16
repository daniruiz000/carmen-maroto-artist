import { Link, NavLink } from "react-router-dom";

const Header = () => (
  <header className="masthead">
    <div className="shell masthead__inner">
      <Link to="/" className="wordmark" aria-label="Carmen Maroto, inicio">
        <span className="wordmark__symbol" aria-hidden="true">✷</span>
        <span>Carmen Maroto</span>
      </Link>
      <nav className="site-nav" aria-label="Principal">
        <NavLink end to="/">Colección</NavLink>
        <NavLink to="/aboutme">La artista</NavLink>
        <NavLink to="/contact">Contacto</NavLink>
      </nav>
    </div>
  </header>
);

export default Header;
