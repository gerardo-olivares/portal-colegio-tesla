/**
 * Cliente de la API.
 * - Agrega el token JWT a cada petición.
 * - Convierte las respuestas de error del backend en ErrorApi con status,
 *   mensaje y detalles por campo.
 * - Si el backend responde 401 con una sesión abierta, avisa al AuthContext
 *   (evento "sesion-expirada") para cerrar la sesión y mandar al login.
 */
const CLAVE_SESION = 'tesla.sesion';

export class ErrorApi extends Error {
  constructor(status, mensaje, detalles = []) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
  }
}

export const almacen = {
  leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE_SESION)) || null; } catch { return null; }
  },
  guardar(sesion) {
    try { localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion)); } catch { /* modo privado */ }
  },
  borrar() {
    try { localStorage.removeItem(CLAVE_SESION); } catch { /* modo privado */ }
  },
  clave: CLAVE_SESION,
};

const aQuery = (params = {}) => {
  const limpio = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return limpio.length ? `?${new URLSearchParams(limpio)}` : '';
};

export async function peticion(ruta, { metodo = 'GET', cuerpo, params, signal } = {}) {
  const sesion = almacen.leer();
  const headers = { Accept: 'application/json' };
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  if (sesion?.token) headers.Authorization = `Bearer ${sesion.token}`;

  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}${aQuery(params)}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ErrorApi(0, 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
  }

  const json = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    if (respuesta.status === 401 && sesion?.token) {
      window.dispatchEvent(new CustomEvent('sesion-expirada', { detail: json?.error?.mensaje }));
    }
    throw new ErrorApi(
      respuesta.status,
      json?.error?.mensaje || 'Ocurrió un error inesperado.',
      json?.error?.detalles || []
    );
  }
  return json;
}

/* Atajos por recurso */
export const api = {
  login: (email, password) => peticion('/auth/login', { metodo: 'POST', cuerpo: { email, password } }),
  perfil: () => peticion('/auth/perfil'),
  cambiarPassword: (actual, nueva) => peticion('/auth/password', { metodo: 'PATCH', cuerpo: { actual, nueva } }),

  avisos: (params, signal) => peticion('/avisos', { params, signal }),
  aviso: (id, signal) => peticion(`/avisos/${id}`, { signal }),
  crearAviso: (datos) => peticion('/avisos', { metodo: 'POST', cuerpo: datos }),
  actualizarAviso: (id, datos) => peticion(`/avisos/${id}`, { metodo: 'PUT', cuerpo: datos }),
  eliminarAviso: (id) => peticion(`/avisos/${id}`, { metodo: 'DELETE' }),

  enviarSolicitud: (datos) => peticion('/solicitudes', { metodo: 'POST', cuerpo: datos }),
  solicitudes: (params, signal) => peticion('/solicitudes', { params, signal }),
  solicitud: (id, signal) => peticion(`/solicitudes/${id}`, { signal }),
  actualizarSolicitud: (id, datos) => peticion(`/solicitudes/${id}`, { metodo: 'PATCH', cuerpo: datos }),
  eliminarSolicitud: (id) => peticion(`/solicitudes/${id}`, { metodo: 'DELETE' }),

  usuarios: (params, signal) => peticion('/usuarios', { params, signal }),
  crearUsuario: (datos) => peticion('/usuarios', { metodo: 'POST', cuerpo: datos }),
  actualizarUsuario: (id, datos) => peticion(`/usuarios/${id}`, { metodo: 'PATCH', cuerpo: datos }),
  eliminarUsuario: (id) => peticion(`/usuarios/${id}`, { metodo: 'DELETE' }),

  clima: (signal) => peticion('/clima', { signal }),
  climaDe: (fecha, signal) => peticion(`/clima/${fecha}`, { signal }),
};
