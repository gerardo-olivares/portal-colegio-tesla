/**
 * Error personalizado con código de estado HTTP.
 * Se lanza desde controladores y middlewares; el errorHandler lo convierte
 * en una respuesta JSON consistente.
 */
class ApiError extends Error {
  constructor(status, mensaje, detalles = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles;
  }

  static badRequest(mensaje = 'Solicitud inválida', detalles = null) { return new ApiError(400, mensaje, detalles); }
  static unauthorized(mensaje = 'No autenticado') { return new ApiError(401, mensaje); }
  static forbidden(mensaje = 'No tienes permiso para realizar esta acción') { return new ApiError(403, mensaje); }
  static notFound(mensaje = 'Recurso no encontrado') { return new ApiError(404, mensaje); }
  static conflict(mensaje = 'El recurso ya existe') { return new ApiError(409, mensaje); }
  static unavailable(mensaje = 'Servicio no disponible') { return new ApiError(503, mensaje); }
  static badGateway(mensaje = 'El servicio externo respondió con un error') { return new ApiError(502, mensaje); }
}

module.exports = ApiError;
