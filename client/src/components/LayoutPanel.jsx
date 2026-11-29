import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Icono from './Icono';
import { ROLES } from '../utils/formato';

/* Menú del panel: cada opción declara el permiso que necesita */
const OPCIONES = [
  { a: '/panel', texto: 'Resumen', icono: 'inicio', fin: true },
  { a: '/panel/avisos', texto: 'Avisos', icono: 'aviso', permiso: 'avisos:crear' },
  { a: '/panel/solicitudes', texto: 'Solicitudes', icono: 'bandeja', permiso: 'solicitudes:ver' },
  { a: '/panel/usuarios', texto: 'Usuarios', icono: 'usuarios', permiso: 'usuarios:gestionar' },
  { a: '/panel/cuenta', texto: 'Mi cuenta', icono: 'llave' },
];

export default function LayoutPanel() {
  const { usuario, puede, cerrarSesion } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  const navegar = useNavigate();

  useEffect(() => { setAbierto(false); }, [pathname]);

  const salir = () => {
    cerrarSesion();
    navegar('/login', { replace: true });
  };

  return (
    <div className="panel">
      <a href="#contenido-panel" className="skip-link">Saltar al contenido</a>
      <header className="panel-barra">
        <button type="button" className="btn-menu" aria-expanded={abierto} aria-controls="panel-menu" onClick={() => setAbierto((v) => !v)}>
          <Icono nombre={abierto ? 'cerrar' : 'menu'} />
          <span className="sr-only">Menú del panel</span>
        </button>
        <Link to="/panel" className="marca marca-clara"><img src="/logo-tesla.png" alt="" width="44" height="30" /> Panel Tesla</Link>
      </header>

      <aside id="panel-menu" className={`panel-lateral ${abierto ? 'abierto' : ''}`}>
        <Link to="/panel" className="marca marca-clara panel-marca">
          <img src="/logo-tesla.png" alt="" width="52" height="35" />
          <span>Panel <strong>Tesla</strong></span>
        </Link>

        <div className="usuario-tarjeta">
          <span className="avatar" aria-hidden="true">{usuario.nombre.trim().charAt(0).toUpperCase()}</span>
          <div>
            <p className="usuario-nombre">{usuario.nombre}</p>
            <p className={`usuario-rol rol-${usuario.rol}`}>{ROLES[usuario.rol]}</p>
          </div>
        </div>

        <nav aria-label="Panel">
          {OPCIONES.filter((o) => !o.permiso || puede(o.permiso)).map((o) => (
            <NavLink key={o.a} to={o.a} end={o.fin} className="panel-enlace">
              <Icono nombre={o.icono} /> {o.texto}
            </NavLink>
          ))}
        </nav>

        <div className="panel-lateral-pie">
          <Link to="/" className="panel-enlace"><Icono nombre="ojo" /> Ver sitio público</Link>
          <button type="button" className="panel-enlace boton-salir" onClick={salir}><Icono nombre="salir" /> Cerrar sesión</button>
        </div>
      </aside>
      {abierto && <div className="panel-velo" onClick={() => setAbierto(false)} aria-hidden="true" />}

      <main id="contenido-panel" className="panel-contenido" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
