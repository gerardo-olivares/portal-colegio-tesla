/**
 * Pruebas unitarias de los middlewares de seguridad, validación y permisos.
 */
const { limpiar, sanitizarEntrada, soloCampos, requiereJSON, cuerpoNoVacio } = require('../../src/middleware/seguridad');
const { requierePermiso, permitir } = require('../../src/middleware/auth');
const { tienePermiso, permisosDe } = require('../../src/config/permisos');
const { verificarPropiedad, escaparRegex } = require('../../src/controllers/avisos.controller');

const siguiente = () => jest.fn();

describe('sanitizarEntrada (inyección NoSQL)', () => {
  test('elimina operadores de MongoDB anidados', () => {
    const body = { email: { $ne: null }, perfil: { nombre: 'Ana', $where: 'sleep(100)' }, 'a.b': 1 };
    expect(limpiar(body)).toBe(3);
    expect(body).toEqual({ email: {}, perfil: { nombre: 'Ana' } });
  });

  test('deja intactos los datos normales y marca la petición', () => {
    const req = { body: { titulo: 'Junta $ 50 pesos', $gt: 1 }, params: {} };
    const next = siguiente();
    sanitizarEntrada(req, {}, next);
    expect(req.body).toEqual({ titulo: 'Junta $ 50 pesos' });
    expect(req.entradaSanitizada).toBe(1);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('soloCampos (lista blanca)', () => {
  test('rechaza campos no permitidos con 400 y el detalle', () => {
    const next = siguiente();
    soloCampos('titulo')({ body: { titulo: 'x', autor: 'otro', rol: 'admin' } }, {}, next);
    const error = next.mock.calls[0][0];
    expect(error.status).toBe(400);
    expect(error.detalles.map((d) => d.campo)).toEqual(['autor', 'rol']);
  });

  test('deja pasar si todos los campos están permitidos', () => {
    const next = siguiente();
    soloCampos('titulo', 'contenido')({ body: { titulo: 'x' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});

describe('requiereJSON y cuerpoNoVacio', () => {
  test('POST sin application/json responde 415', () => {
    const next = siguiente();
    requiereJSON({ method: 'POST', is: () => false }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(415);
  });

  test('GET no necesita cuerpo', () => {
    const next = siguiente();
    requiereJSON({ method: 'GET', is: () => false }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('cuerpo vacío en una actualización responde 400', () => {
    const next = siguiente();
    cuerpoNoVacio({ body: {} }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(400);
  });
});

describe('Permisos por rol', () => {
  test('el admin gestiona usuarios; el personal no', () => {
    expect(tienePermiso('admin', 'usuarios:gestionar')).toBe(true);
    expect(tienePermiso('personal', 'usuarios:gestionar')).toBe(false);
  });

  test('un rol desconocido no tiene permisos', () => {
    expect(permisosDe('hacker')).toEqual([]);
  });

  test('requierePermiso responde 403 si el rol no lo tiene', () => {
    const next = siguiente();
    requierePermiso('solicitudes:eliminar')({ usuario: { rol: 'personal' } }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(403);
  });

  test('requierePermiso acepta si tiene alguno de los permisos', () => {
    const next = siguiente();
    requierePermiso('avisos:editar-todos', 'avisos:editar-propios')({ usuario: { rol: 'personal' } }, {}, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('permitir filtra por rol', () => {
    const next = siguiente();
    permitir('admin')({ usuario: { rol: 'personal' } }, {}, next);
    expect(next.mock.calls[0][0].status).toBe(403);
  });
});

describe('Regla de propiedad de los avisos', () => {
  const aviso = { autor: { _id: 'u1' } };

  test('el personal puede editar su propio aviso', () => {
    expect(() => verificarPropiedad(aviso, { id: 'u1', rol: 'personal' }, 'editar')).not.toThrow();
  });

  test('el personal NO puede editar el aviso de otra persona', () => {
    expect(() => verificarPropiedad(aviso, { id: 'u2', rol: 'personal' }, 'editar')).toThrow(/Solo puedes modificar/);
  });

  test('el admin puede eliminar cualquier aviso', () => {
    expect(() => verificarPropiedad(aviso, { id: 'u9', rol: 'admin' }, 'eliminar')).not.toThrow();
  });
});

describe('escaparRegex (búsquedas seguras)', () => {
  test('escapa caracteres especiales para evitar ReDoS e inyección de regex', () => {
    expect(escaparRegex('(a+)+$')).toBe('\\(a\\+\\)\\+\\$');
    expect(new RegExp(escaparRegex('.*')).test('cualquier cosa')).toBe(false);
  });
});

describe('Registro de peticiones', () => {
  const { ocultarSensibles } = require('../../src/middleware/registro');
  test('oculta contraseñas antes de escribirlas en los logs', () => {
    expect(ocultarSensibles({ email: 'a@b.mx', password: 'Secreta1', nueva: 'Otra2' }))
      .toEqual({ email: 'a@b.mx', password: '***', nueva: '***' });
  });
});
