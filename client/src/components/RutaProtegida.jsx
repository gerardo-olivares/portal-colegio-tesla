import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Cargando } from './Estados';
import SinPermiso from '../pages/panel/SinPermiso';

/**
 * Protege rutas del frontend.
 *  - Sin sesión: manda al login y recuerda a dónde quería ir (state.desde).
 *  - Con sesión pero sin el permiso requerido: muestra "sin permiso".
 * Importante: esto solo mejora la experiencia; la seguridad real está en el
 * backend, que valida el JWT y los permisos en cada petición.
 */
export default function RutaProtegida({ permiso, children }) {
  const { autenticado, cargando, puede, salidaVoluntaria } = useAuth();
  const ubicacion = useLocation();

  if (cargando) return <Cargando texto="Verificando tu sesión…" />;
  if (!autenticado) {
    // Si la persona cerró sesión a propósito, al volver a entrar va al resumen
    const state = salidaVoluntaria ? undefined : { desde: ubicacion.pathname + ubicacion.search };
    return <Navigate to="/login" replace state={state} />;
  }
  if (permiso && !puede(...[].concat(permiso))) return <SinPermiso />;
  return children || <Outlet />;
}
