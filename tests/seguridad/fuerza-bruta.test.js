/**
 * Prueba de seguridad: límite de intentos de inicio de sesión.
 * Se usa un límite bajo (3) solo para esta prueba.
 */
process.env.LIMITE_LOGIN = '3';
const request = require('supertest');
const app = require('../../src/app');
const { conectarBDPrueba, cerrarBDPrueba } = require('../helpers');

beforeAll(conectarBDPrueba);
afterAll(cerrarBDPrueba);

test('después de 3 intentos fallidos responde 429 aunque la contraseña sea correcta', async () => {
  const intento = (password) => request(app).post('/api/auth/login').send({ email: 'nadie@test.mx', password });
  for (let i = 0; i < 3; i += 1) {
    expect((await intento('Incorrecta1')).status).toBe(401);
  }
  const bloqueado = await intento('Cualquiera1');
  expect(bloqueado.status).toBe(429);
  expect(bloqueado.body.error.mensaje).toMatch(/Demasiados intentos/);
  expect(bloqueado.headers.ratelimit).toBeDefined();
});
