/**
 * Pruebas funcionales: recorren la API completa (rutas, middlewares,
 * controladores y base de datos real de pruebas).
 * Requieren MongoDB (local, Docker o el servicio de GitHub Actions).
 */
const request = require('supertest');
const app = require('../../src/app');
const Aviso = require('../../src/models/Aviso');
const Solicitud = require('../../src/models/Solicitud');
const { conectarBDPrueba, cerrarBDPrueba, crearUsuariosYTokens, USUARIOS } = require('../helpers');
const { respuestaEjemplo } = require('../../src/services/clima.fixture');
const { limpiarCache } = require('../../src/services/clima.service');

let u;            // usuarios y tokens

beforeAll(async () => {
  await conectarBDPrueba();
  u = await crearUsuariosYTokens(app);
});
afterAll(cerrarBDPrueba);

/* fecha AAAA-MM-DD dentro de n días */
const enDias = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

describe('Autenticación', () => {
  test('login correcto devuelve token, expiración y permisos del rol', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: USUARIOS.personal.email, password: USUARIOS.personal.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toMatch(/^ey/);
    expect(res.body.data.usuario).not.toHaveProperty('password');
    expect(res.body.data.permisos).toContain('avisos:editar-propios');
    expect(res.body.data.permisos).not.toContain('usuarios:gestionar');
  });

  test('contraseña incorrecta responde 401 con mensaje genérico', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: USUARIOS.admin.email, password: 'NoEsLaClave1' });
    expect(res.status).toBe(401);
    expect(res.body.error.mensaje).toBe('Correo o contraseña incorrectos.');
  });

  test('GET /perfil con token devuelve el usuario', async () => {
    const res = await request(app).get('/api/auth/perfil').set('Authorization', u.admin.token);
    expect(res.status).toBe(200);
    expect(res.body.data.usuario.email).toBe(USUARIOS.admin.email);
  });
});

describe('Avisos: CRUD con roles', () => {
  let idDeLaura;
  let idDelAdmin;

  test('el personal publica un aviso (201) y queda como autor', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.personal.token)
      .send({ titulo: 'Taller de ciencias', contenido: 'Traer lupa y frasco con tapa.', categoria: 'preescolar', fechaEvento: enDias(5) });
    expect(res.status).toBe(201);
    expect(res.body.data.autor.nombre).toBe(USUARIOS.personal.nombre);
    idDeLaura = res.body.data._id;
  });

  test('el admin publica otro aviso', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.admin.token)
      .send({ titulo: 'Inscripciones abiertas', contenido: 'Ya están abiertas las inscripciones.', fijado: true });
    expect(res.status).toBe(201);
    idDelAdmin = res.body.data._id;
  });

  test('el personal edita SU aviso (200)', async () => {
    const res = await request(app).put(`/api/avisos/${idDeLaura}`).set('Authorization', u.personal.token).send({ titulo: 'Taller de ciencias naturales' });
    expect(res.status).toBe(200);
    expect(res.body.data.titulo).toBe('Taller de ciencias naturales');
  });

  test('el personal NO puede editar ni borrar el aviso del admin (403)', async () => {
    const editar = await request(app).put(`/api/avisos/${idDelAdmin}`).set('Authorization', u.personal.token).send({ titulo: 'Hackeado' });
    const borrar = await request(app).delete(`/api/avisos/${idDelAdmin}`).set('Authorization', u.personal.token);
    expect(editar.status).toBe(403);
    expect(borrar.status).toBe(403);
    expect((await Aviso.findById(idDelAdmin)).titulo).toBe('Inscripciones abiertas');
  });

  test('otro miembro del personal tampoco puede borrar el aviso de Laura (403)', async () => {
    const res = await request(app).delete(`/api/avisos/${idDeLaura}`).set('Authorization', u.personal2.token);
    expect(res.status).toBe(403);
  });

  test('el admin puede editar el aviso de Laura (200)', async () => {
    const res = await request(app).put(`/api/avisos/${idDeLaura}`).set('Authorization', u.admin.token).send({ fijado: true });
    expect(res.status).toBe(200);
  });

  test('cualquier visitante puede leer un aviso sin token', async () => {
    const res = await request(app).get(`/api/avisos/${idDeLaura}`);
    expect(res.status).toBe(200);
  });

  test('datos inválidos responden 400 con detalle por campo', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.admin.token)
      .send({ titulo: 'ab', contenido: 'corto', categoria: 'fiesta', fechaEvento: '31/12/2026' });
    expect(res.status).toBe(400);
    expect(res.body.error.detalles.map((d) => d.campo).sort()).toEqual(['categoria', 'contenido', 'fechaEvento', 'titulo']);
  });

  test('un id inexistente responde 404 y uno mal formado 400', async () => {
    expect((await request(app).get('/api/avisos/000000000000000000000000')).status).toBe(404);
    expect((await request(app).get('/api/avisos/123')).status).toBe(400);
  });

  test('el personal borra su propio aviso (200)', async () => {
    const res = await request(app).delete(`/api/avisos/${idDeLaura}`).set('Authorization', u.personal.token);
    expect(res.status).toBe(200);
  });
});

describe('Avisos: filtros y paginación', () => {
  beforeAll(async () => {
    await Aviso.deleteMany({});
    const base = { contenido: 'Contenido de prueba para el aviso.', autor: u.admin.usuario._id };
    const avisos = Array.from({ length: 12 }, (_, i) => ({
      ...base,
      titulo: `Aviso ${String(i + 1).padStart(2, '0')}`,
      categoria: i % 3 === 0 ? 'evento' : 'general',
      fechaEvento: i % 3 === 0 ? new Date(`${enDias(i - 3)}T00:00:00Z`) : null,
      createdAt: new Date(Date.now() - i * 60000),
    }));
    await Aviso.insertMany(avisos);
  });

  test('devuelve la página 2 con los metadatos correctos', async () => {
    const res = await request(app).get('/api/avisos?pagina=2&limite=5');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.paginacion).toMatchObject({ pagina: 2, limite: 5, total: 12, paginas: 3, tieneAnterior: true, tieneSiguiente: true });
    expect(res.body.data[0].titulo).toBe('Aviso 06');
  });

  test('la última página trae solo los restantes', async () => {
    const res = await request(app).get('/api/avisos?pagina=3&limite=5');
    expect(res.body.data).toHaveLength(2);
    expect(res.body.paginacion.tieneSiguiente).toBe(false);
  });

  test('una página fuera de rango devuelve lista vacía, no error', async () => {
    const res = await request(app).get('/api/avisos?pagina=50&limite=5');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  test('filtra por categoría y búsqueda de texto', async () => {
    const res = await request(app).get('/api/avisos?categoria=evento&q=aviso 1');
    expect(res.body.data.map((a) => a.titulo)).toEqual(['Aviso 10']);
  });

  test('eventos=proximos solo trae fechas desde hoy, ordenadas por fecha', async () => {
    const res = await request(app).get('/api/avisos?eventos=proximos');
    const fechas = res.body.data.map((a) => a.fechaEvento);
    expect(fechas.length).toBe(3);
    expect([...fechas].sort()).toEqual(fechas);
  });

  test('parámetros inválidos responden 400', async () => {
    const res = await request(app).get('/api/avisos?limite=500&pagina=0&desde=ayer');
    expect(res.status).toBe(400);
    expect(res.body.error.detalles.map((d) => d.campo).sort()).toEqual(['desde', 'limite', 'pagina']);
  });
});

describe('Solicitudes de informes', () => {
  let id;

  test('un padre envía una solicitud sin iniciar sesión (201)', async () => {
    const res = await request(app).post('/api/solicitudes')
      .send({ nombre: 'Mariana Pérez', email: 'mariana@correo.com', nivel: 'primaria', mensaje: 'Quiero informes para primero de primaria.' });
    expect(res.status).toBe(201);
    id = res.body.data.id;
  });

  test('sin token no se pueden listar (401)', async () => {
    expect((await request(app).get('/api/solicitudes')).status).toBe(401);
  });

  test('el personal lista, filtra y ve el resumen por estado', async () => {
    await Solicitud.create({ nombre: 'Otra Familia', email: 'otra@correo.com', mensaje: 'Mensaje de prueba largo.', estado: 'cerrada' });
    const res = await request(app).get('/api/solicitudes?estado=nueva&nivel=primaria').set('Authorization', u.personal.token);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.resumen).toEqual({ nueva: 1, contactada: 0, cerrada: 1 });
  });

  test('el personal cambia el estado y agrega notas; queda registrado quién atendió', async () => {
    const res = await request(app).patch(`/api/solicitudes/${id}`).set('Authorization', u.personal.token)
      .send({ estado: 'contactada', notas: 'Se enviaron costos.' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ estado: 'contactada', notas: 'Se enviaron costos.' });
    expect(res.body.data.atendidaPor.nombre).toBe(USUARIOS.personal.nombre);
  });

  test('el personal NO puede eliminar solicitudes; el admin sí', async () => {
    expect((await request(app).delete(`/api/solicitudes/${id}`).set('Authorization', u.personal.token)).status).toBe(403);
    expect((await request(app).delete(`/api/solicitudes/${id}`).set('Authorization', u.admin.token)).status).toBe(200);
  });
});

describe('Usuarios (solo admin)', () => {
  let idNuevo;

  test('el personal no puede ver la sección de usuarios (403)', async () => {
    expect((await request(app).get('/api/usuarios').set('Authorization', u.personal.token)).status).toBe(403);
  });

  test('el admin crea una cuenta de personal (201) sin exponer la contraseña', async () => {
    const res = await request(app).post('/api/usuarios').set('Authorization', u.admin.token)
      .send({ nombre: 'Nueva Maestra', email: 'maestra@test.mx', password: 'Maestra2026', rol: 'personal' });
    expect(res.status).toBe(201);
    expect(res.body.data).not.toHaveProperty('password');
    idNuevo = res.body.data._id;
  });

  test('un correo repetido responde 409', async () => {
    const res = await request(app).post('/api/usuarios').set('Authorization', u.admin.token)
      .send({ nombre: 'Repetida', email: 'maestra@test.mx', password: 'Maestra2026' });
    expect(res.status).toBe(409);
  });

  test('lista con filtro por rol y paginación', async () => {
    const res = await request(app).get('/api/usuarios?rol=personal&limite=2').set('Authorization', u.admin.token);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.paginacion.total).toBe(3);
  });

  test('el admin no puede desactivarse ni quitarse el rol a sí mismo', async () => {
    const res = await request(app).patch(`/api/usuarios/${u.admin.usuario.id}`).set('Authorization', u.admin.token).send({ rol: 'personal' });
    expect(res.status).toBe(400);
  });

  test('una cuenta desactivada ya no puede iniciar sesión', async () => {
    await request(app).patch(`/api/usuarios/${idNuevo}`).set('Authorization', u.admin.token).send({ activo: false });
    const res = await request(app).post('/api/auth/login').send({ email: 'maestra@test.mx', password: 'Maestra2026' });
    expect(res.status).toBe(403);
  });
});

describe('Cambio de contraseña', () => {
  test('cambia la contraseña, invalida el token anterior y entrega uno nuevo', async () => {
    const tokenViejo = u.personal2.token;
    const res = await request(app).patch('/api/auth/password').set('Authorization', tokenViejo)
      .send({ actual: USUARIOS.personal2.password, nueva: 'NuevaClave2027' });
    expect(res.status).toBe(200);

    const conViejo = await request(app).get('/api/auth/perfil').set('Authorization', tokenViejo);
    expect(conViejo.status).toBe(401);
    const conNuevo = await request(app).get('/api/auth/perfil').set('Authorization', `Bearer ${res.body.data.token}`);
    expect(conNuevo.status).toBe(200);
  });

  test('con la contraseña actual incorrecta responde 400', async () => {
    const res = await request(app).patch('/api/auth/password').set('Authorization', u.admin.token)
      .send({ actual: 'Incorrecta123', nueva: 'NuevaClave2027' });
    expect(res.status).toBe(400);
  });
});

describe('Clima (API externa simulada)', () => {
  beforeEach(() => limpiarCache());
  afterEach(() => jest.restoreAllMocks());

  test('GET /api/clima entrega los datos transformados', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true, status: 200, json: async () => respuestaEjemplo() });
    const res = await request(app).get('/api/clima');
    expect(res.status).toBe(200);
    expect(res.body.data.ciudad).toBe('Cuernavaca, Morelos');
    expect(res.body.data.dias).toHaveLength(16);
  });

  test('si Open-Meteo no responde, la API contesta 503 en JSON (no se cae)', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app).get('/api/clima');
    expect(res.status).toBe(503);
    expect(res.body.error.mensaje).toMatch(/clima/);
    expect(res.body.error.requestId).toBeDefined();
  });

  test('una fecha con formato inválido responde 400', async () => {
    expect((await request(app).get('/api/clima/mañana')).status).toBe(400);
  });
});
