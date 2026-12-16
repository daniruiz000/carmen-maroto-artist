import { HashRouter, Route, Routes, Link, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import AboutMe from "./layouts/AbouteMe";
import Collection from "./layouts/Collection";
import Contact from "./layouts/Contact";
import Header from "./components/Header";
import PictureDetail from "./layouts/PictureDetail";
import Footer from "./components/Footer";

const Site = () => {
  const { pathname } = useLocation();
  const content = useRef<HTMLElement>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    content.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#contenido" onClick={(event) => {
        event.preventDefault();
        content.current?.focus();
      }}>Saltar al contenido</a>
      <Header />
      <main id="contenido" tabIndex={-1} ref={content}>
        <Routes>
          <Route path="/" element={<Collection />} />
          <Route path="/picture-detail/:id" element={<PictureDetail />} />
          <Route path="/aboutme" element={<AboutMe />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<div className="shell simple-page"><h1>Página no encontrada</h1><Link className="button" to="/">Volver a la colección</Link></div>} />
        </Routes>
      </main>
      <Footer />
    </>
  );
};

const App = () => <HashRouter><Site /></HashRouter>;

export default App;
