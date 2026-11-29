import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, almacen } from '../api/cliente';

/**
 * Sistema de sesiones del frontend.
 *
 *  - Guarda { token, expiraEn } en localStorage para que la sesión sobreviva
 *    a recargar la página.
 *  - Al abrir la app valida el token con GET /api/auth/perfil (el servidor
 *    tiene la última palabra: si el usuario fue desactivado, la sesión se cierra).
 *  - Cierra la sesión sola cuando el token expira (temporizador) o cuando el
 *    backend responde 401 (evento "sesion-expirada").
 *  - Si se cierra sesión en otra pestaña, también se cierra en esta.
 *  - Expone puede(permiso) para mostrar u ocultar opciones según el rol.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [permisos, setPermisos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState('');          // mensaje para el login (p. ej. sesión expirada)
  const [salidaVoluntaria, setSalidaVoluntaria] = useState(false);

  const limpiar = useCallback((mensaje = '') => {
    almacen.borrar();
    setUsuario(null);
    setPermisos([]);
    setAviso(mensaje);
  }, []);

  /* Validar la sesión guardada al iniciar */
  useEffect(() => {
    const guardada = almacen.leer();
    if (!guardada?.token || new Date(guardada.expiraEn) <= new Date()) {
      if (guardada) limpiar('Tu sesión expiró. Inicia sesión de nuevo.');
      setCargando(false);
      return;
    }
    api.perfil()
      .then(({ data }) => { setUsuario(data.usuario); setPermisos(data.permisos); })
      .catch(() => limpiar('Tu sesión ya no es válida. Inicia sesión de nuevo.'))
      .finally(() => setCargando(false));
  }, [limpiar]);

  /* Cierre automático al expirar el token */
  useEffect(() => {
    if (!usuario) return undefined;
    const guardada = almacen.leer();
    const restante = new Date(guardada?.expiraEn).getTime() - Date.now();
    if (!Number.isFinite(restante)) return undefined;
    const t = setTimeout(() => limpiar('Tu sesión expiró. Inicia sesión de nuevo.'), Math.max(restante, 0));
    return () => clearTimeout(t);
  }, [usuario, limpiar]);

  /* 401 desde cualquier petición y cierre de sesión en otra pestaña */
  useEffect(() => {
    const alExpirar = (e) => limpiar(e.detail || 'Tu sesión expiró. Inicia sesión de nuevo.');
    const alCambiarAlmacen = (e) => { if (e.key === almacen.clave && !e.newValue) limpiar(); };
    window.addEventListener('sesion-expirada', alExpirar);
    window.addEventListener('storage', alCambiarAlmacen);
    return () => {
      window.removeEventListener('sesion-expirada', alExpirar);
      window.removeEventListener('storage', alCambiarAlmacen);
    };
  }, [limpiar]);

  const iniciarSesion = useCallback(async (email, password) => {
    const { data } = await api.login(email, password);
    almacen.guardar({ token: data.token, expiraEn: data.expiraEn });
    setUsuario(data.usuario);
    setPermisos(data.permisos);
    setAviso('');
    setSalidaVoluntaria(false);
    return data.usuario;
  }, []);

  const actualizarToken = useCallback((token) => {
    const guardada = almacen.leer();
    almacen.guardar({ ...guardada, token });
  }, []);

  const valor = useMemo(() => ({
    usuario,
    permisos,
    cargando,
    aviso,
    autenticado: Boolean(usuario),
    esAdmin: usuario?.rol === 'admin',
    puede: (...lista) => lista.some((p) => permisos.includes(p)),
    iniciarSesion,
    salidaVoluntaria,
    cerrarSesion: () => { setSalidaVoluntaria(true); limpiar('Cerraste sesión correctamente.'); },
    actualizarToken,
  }), [usuario, permisos, cargando, aviso, salidaVoluntaria, iniciarSesion, limpiar, actualizarToken]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
};
