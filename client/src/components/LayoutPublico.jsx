import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Icono from './Icono';

export default function LayoutPublico() {
  const { autenticado } = useAuth();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();

  // Cerrar el menú móvil y volver arriba al cambiar de página
  useEffect(() => { setMenuAbierto(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <header className="cabecera">
        <div className="contenedor cabecera-interior">
          <Link to="/" className="marca" aria-label="Colegio Tesla, inicio">
            <img src="/logo-tesla.png" alt="" width="56" height="38" />
            <span>Colegio <strong>Tesla</strong></span>
          </Link>
          <button
            type="button"
            className="btn-menu"
            aria-expanded={menuAbierto}
            aria-controls="nav-principal"
            onClick={() => setMenuAbierto((v) => !v)}
          >
            <Icono nombre={menuAbierto ? 'cerrar' : 'menu'} />
            <span className="sr-only">Menú</span>
          </button>
          <nav id="nav-principal" className={`nav-principal ${menuAbierto ? 'abierto' : ''}`} aria-label="Principal">
            <NavLink to="/" end>Inicio</NavLink>
            <NavLink to="/avisos">Avisos</NavLink>
            <NavLink to="/eventos">Eventos</NavLink>
            <NavLink to="/contacto">Informes</NavLink>
            <Link to={autenticado ? '/panel' : '/login'} className="btn btn-primario btn-sm nav-cta">
              {autenticado ? 'Ir al panel' : 'Acceso personal'}
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="pie">
        <div className="contenedor pie-interior">
          <div>
            <p className="pie-marca">Colegio Tesla</p>
            <p>Preescolar y primaria · Cuernavaca, Morelos</p>
          </div>
          <p className="pie-legal">Clima: Open-Meteo.com · Proyecto Full Stack, Universidad Tecmilenio</p>
        </div>
      </footer>
    </>
  );
}
