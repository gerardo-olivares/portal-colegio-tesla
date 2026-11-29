/**
 * Permisos por rol.
 * Cada ruta protegida pide un permiso (no un rol). Así, si mañana se agrega
 * un rol nuevo (por ejemplo "direccion"), solo se edita esta tabla.
 *
 *  - admin:    administra todo el portal, incluidos los usuarios.
 *  - personal: publica avisos y atiende solicitudes, pero solo puede
 *              editar o borrar SUS avisos y no puede borrar solicitudes.
 */
const PERMISOS = Object.freeze({
  admin: [
    'avisos:crear',
    'avisos:editar-todos',
    'avisos:eliminar-todos',
    'solicitudes:ver',
    'solicitudes:actualizar',
    'solicitudes:eliminar',
    'usuarios:gestionar',
  ],
  personal: [
    'avisos:crear',
    'avisos:editar-propios',
    'avisos:eliminar-propios',
    'solicitudes:ver',
    'solicitudes:actualizar',
  ],
});

const permisosDe = (rol) => PERMISOS[rol] || [];
const tienePermiso = (rol, permiso) => permisosDe(rol).includes(permiso);

module.exports = { PERMISOS, permisosDe, tienePermiso };
