/**
 * Pruebas de seguridad: autenticación, autorización, inyecciones y
 * configuración HTTP. Simulan lo que intentaría un atacante.
 */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../src/app');
const Aviso = require('../../src/models/Aviso');
const Usuario = require('../../src/models/Usuario');
const { conectarBDPrueba, cerrarBDPrueba, crearUsuariosYTokens, USUARIOS } = require('../helpers');

let u;
beforeAll(async () => {
  await conectarBDPrueba();
  u = await crearUsuariosYTokens(app);
});
afterAll(cerrarBDPrueba);

describe('Autenticación (JWT)', () => {
  const rutaProtegida = '/api/solicitudes';

  test('sin token responde 401', async () => {
    expect((await request(app).get(rutaProtegida)).status).toBe(401);
  });

  test('un esquema distinto a Bearer responde 401', async () => {
    const token = u.admin.token.replace('Bearer ', '');
    expect((await request(app).get(rutaProtegida).set('Authorization', `Basic ${token}`)).status).toBe(401);
  });

  test('un token firmado con otra clave responde 401', async () => {
    const falso = jwt.sign({ sub: u.admin.usuario.id, rol: 'admin' }, 'clave-del-atacante');
    const res = await request(app).get(rutaProtegida).set('Authorization', `Bearer ${falso}`);
    expect(res.status).toBe(401);
    expect(res.body.error.mensaje).toBe('Token inválido.');
  });

  test('un token con algoritmo "none" (sin firma) responde 401', async () => {
    const cabecera = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const datos = Buffer.from(JSON.stringify({ sub: u.admin.usuario.id, rol: 'admin' })).toString('base64url');
    const res = await request(app).get(rutaProtegida).set('Authorization', `Bearer ${cabecera}.${datos}.`);
    expect(res.status).toBe(401);
  });

  test('un token alterado (payload cambiado) responde 401', async () => {
    const [h, , s] = u.personal.token.replace('Bearer ', '').split('.');
    const payload = Buffer.from(JSON.stringify({ sub: u.admin.usuario.id, rol: 'admin' })).toString('base64url');
    expect((await request(app).get('/api/usuarios').set('Authorization', `Bearer ${h}.${payload}.${s}`)).status).toBe(401);
  });

  test('un token expirado responde 401 con mensaje de sesión expirada', async () => {
    const expirado = jwt.sign({ sub: u.admin.usuario.id, exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET);
    const res = await request(app).get(rutaProtegida).set('Authorization', `Bearer ${expirado}`);
    expect(res.status).toBe(401);
    expect(res.body.error.mensaje).toMatch(/expiró/);
  });

  test('el token de un usuario desactivado deja de funcionar de inmediato', async () => {
    await Usuario.updateOne({ _id: u.personal2.usuario._id }, { activo: false });
    expect((await request(app).get(rutaProtegida).set('Authorization', u.personal2.token)).status).toBe(401);
    await Usuario.updateOne({ _id: u.personal2.usuario._id }, { activo: true });
  });
});

describe('Autorización y escalada de privilegios', () => {
  test('el rol se toma de la base de datos, no del token', async () => {
    // Token válido del personal pero que "dice" ser admin
    const token = jwt.sign({ sub: u.personal.usuario.id, rol: 'admin' }, process.env.JWT_SECRET);
    expect((await request(app).get('/api/usuarios').set('Authorization', `Bearer ${token}`)).status).toBe(403);
  });

  test('el personal no puede crearse una cuenta de administrador', async () => {
    const res = await request(app).post('/api/usuarios').set('Authorization', u.personal.token)
      .send({ nombre: 'Intruso', email: 'intruso@test.mx', password: 'Intruso2026', rol: 'admin' });
    expect(res.status).toBe(403);
    expect(await Usuario.exists({ email: 'intruso@test.mx' })).toBeNull();
  });

  test('el personal no puede cambiarse el rol a sí mismo', async () => {
    const res = await request(app).patch(`/api/usuarios/${u.personal.usuario.id}`).set('Authorization', u.personal.token).send({ rol: 'admin' });
    expect(res.status).toBe(403);
  });

  test('asignación masiva: no se puede falsificar el autor de un aviso', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.personal.token)
      .send({ titulo: 'Aviso falso', contenido: 'Intento de suplantar al admin.', autor: u.admin.usuario.id });
    expect(res.status).toBe(400);
    expect(res.body.error.detalles[0].campo).toBe('autor');
  });

  test('el formulario público no acepta campos internos como "estado" o "notas"', async () => {
    const res = await request(app).post('/api/solicitudes')
      .send({ nombre: 'Familia Prueba', email: 'f@correo.com', mensaje: 'Mensaje de prueba válido.', estado: 'cerrada' });
    expect(res.status).toBe(400);
  });
});

describe('Inyección NoSQL', () => {
  test('login con operadores { "$ne": null } no da acceso', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    expect(res.body.data).toBeUndefined();
  });

  test('login con { "$gt": "" } en la contraseña no da acceso', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: USUARIOS.admin.email, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });

  test('operadores dentro de los datos de un aviso se eliminan o rechazan', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.admin.token)
      .send({ titulo: { $gt: '' }, contenido: 'Contenido válido del aviso.' });
    expect(res.status).toBe(400);
  });

  test('operadores en la URL se tratan como texto (parser "simple" de Express 5)', async () => {
    const res = await request(app).get('/api/avisos?categoria[$ne]=x');
    expect(res.status).toBe(200);
  });

  test('una búsqueda con expresión regular maliciosa se escapa (sin ReDoS)', async () => {
    await Aviso.create({ titulo: 'Aviso normal', contenido: 'Contenido del aviso normal.', autor: u.admin.usuario._id });
    const inicio = Date.now();
    const res = await request(app).get(`/api/avisos?q=${encodeURIComponent('(a+)+$')}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(Date.now() - inicio).toBeLessThan(2000);
    const todo = await request(app).get(`/api/avisos?q=${encodeURIComponent('.*')}`);
    expect(todo.body.data).toEqual([]);           // ".*" se busca literal, no como "todo"
  });
});

describe('XSS y encabezados HTTP', () => {
  test('el HTML se guarda como texto (React lo escapa al mostrarlo) y la CSP bloquea scripts externos', async () => {
    const res = await request(app).post('/api/avisos').set('Authorization', u.admin.token)
      .send({ titulo: '<img src=x onerror=alert(1)>', contenido: '<script>alert("xss")</script> contenido' });
    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    const csp = res.headers['content-security-policy'];
    expect(csp).toMatch(/script-src 'self'/);
    expect(csp).toMatch(/object-src 'none'/);
  });

  test('helmet agrega encabezados de seguridad y se oculta X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  test('CORS no autoriza orígenes desconocidos', async () => {
    const res = await request(app).get('/api/avisos').set('Origin', 'https://sitio-malicioso.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('un cuerpo mayor a 20 KB responde 413', async () => {
    const res = await request(app).post('/api/solicitudes').send({ nombre: 'A'.repeat(30000) });
    expect(res.status).toBe(413);
  });

  test('enviar datos sin application/json responde 415', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'text/plain').send('email=admin');
    expect(res.status).toBe(415);
  });

  test('las respuestas nunca exponen contraseñas', async () => {
    const res = await request(app).get('/api/usuarios').set('Authorization', u.admin.token);
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/);
  });

  test('los errores 500 no revelan detalles internos en producción', async () => {
    // El manejador de errores oculta el mensaje real cuando NODE_ENV=production
    jest.resetModules();
    process.env.NODE_ENV = 'production';
    const { manejadorErrores } = require('../../src/middleware/errores');
    process.env.NODE_ENV = 'test';
    const res = { headersSent: false, status: jest.fn().mockReturnThis(), json: jest.fn() };
    jest.spyOn(console, 'error').mockImplementation(() => {});
    manejadorErrores(new Error('conexión a 10.0.0.5 rechazada'), { method: 'GET', originalUrl: '/x', id: 'abc' }, res, jest.fn());
    expect(res.json.mock.calls[0][0].error.mensaje).toBe('Error interno del servidor');
  });
});
