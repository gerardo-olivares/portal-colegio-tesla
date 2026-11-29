import { createBrowserRouter } from 'react-router';
import LayoutPublico from './components/LayoutPublico';
import LayoutPanel from './components/LayoutPanel';
import RutaProtegida from './components/RutaProtegida';
import Inicio from './pages/publico/Inicio';
import Avisos from './pages/publico/Avisos';
import AvisoDetalle, { cargarAviso } from './pages/publico/AvisoDetalle';
import Contacto from './pages/publico/Contacto';
import Login from './pages/publico/Login';
import NoEncontrado, { ErrorRuta } from './pages/publico/NoEncontrado';

/* Las páginas del panel se cargan bajo demanda (code splitting):
   una familia que solo consulta avisos no descarga el código del panel. */
const perezoso = (importar) => async () => ({ Component: (await importar()).default });

/**
 * Rutas de la aplicación (React Router, modo "data router").
 *
 *  Públicas:  /  /avisos  /eventos  /avisos/:id  /contacto  /login
 *  Panel:     /panel  /panel/avisos  /panel/avisos/nuevo  /panel/avisos/:id/editar
 *             /panel/solicitudes  /panel/solicitudes/:id  /panel/usuarios  /panel/cuenta
 *
 * Las rutas del panel están dentro de <RutaProtegida>; las que requieren un
 * permiso específico lo indican (p. ej. usuarios solo para el admin).
 */
export const router = createBrowserRouter([
  {
    element: <LayoutPublico />,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'avisos', element: <Avisos key="avisos" modo="avisos" /> },
      { path: 'eventos', element: <Avisos key="eventos" modo="eventos" /> },
      { path: 'avisos/:id', element: <AvisoDetalle />, loader: cargarAviso, errorElement: <ErrorRuta /> },
      { path: 'contacto', element: <Contacto /> },
      { path: '*', element: <NoEncontrado /> },
    ],
  },
  { path: '/login', element: <Login /> },
  {
    path: '/panel',
    element: <RutaProtegida><LayoutPanel /></RutaProtegida>,
    children: [
      { index: true, lazy: perezoso(() => import('./pages/panel/Resumen')) },
      {
        path: 'avisos',
        element: <RutaProtegida permiso="avisos:crear" />,
        children: [
          { index: true, lazy: perezoso(() => import('./pages/panel/AvisosPanel')) },
          { path: 'nuevo', lazy: perezoso(() => import('./pages/panel/AvisoFormulario')) },
          { path: ':id/editar', lazy: perezoso(() => import('./pages/panel/AvisoFormulario')) },
        ],
      },
      {
        path: 'solicitudes',
        element: <RutaProtegida permiso="solicitudes:ver" />,
        children: [
          { index: true, lazy: perezoso(() => import('./pages/panel/Solicitudes')) },
          { path: ':id', lazy: perezoso(() => import('./pages/panel/SolicitudDetalle')) },
        ],
      },
      {
        path: 'usuarios',
        element: <RutaProtegida permiso="usuarios:gestionar" />,
        children: [{ index: true, lazy: perezoso(() => import('./pages/panel/Usuarios')) }],
      },
      { path: 'cuenta', lazy: perezoso(() => import('./pages/panel/MiCuenta')) },
      { path: '*', element: <NoEncontrado /> },
    ],
  },
]);
