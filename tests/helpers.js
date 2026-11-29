const mongoose = require('mongoose');
const request = require('supertest');
const Usuario = require('../src/models/Usuario');

const conectarBDPrueba = async () => {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    // Dentro de Jest el driver de MongoDB no puede cargar "os" con import() dinámico,
    // envía los metadatos de conexión vacíos y MongoDB rechaza el handshake.
    // Se le pasa el módulo directamente. (Solo afecta a las pruebas, no a producción.)
    runtimeAdapters: { os: require('os') },
  });
  await mongoose.connection.dropDatabase();
};

const cerrarBDPrueba = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

const USUARIOS = {
  admin: { nombre: 'Admin Prueba', email: 'admin@test.mx', password: 'Admin2026x', rol: 'admin' },
  personal: { nombre: 'Laura Personal', email: 'laura@test.mx', password: 'Laura2026x', rol: 'personal' },
  personal2: { nombre: 'Pedro Personal', email: 'pedro@test.mx', password: 'Pedro2026x', rol: 'personal' },
};

/* Crea los usuarios de prueba y devuelve { admin: {usuario, token}, ... } */
const crearUsuariosYTokens = async (app) => {
  const resultado = {};
  for (const [clave, datos] of Object.entries(USUARIOS)) {
    const usuario = await Usuario.create(datos);
    const res = await request(app).post('/api/auth/login').send({ email: datos.email, password: datos.password });
    resultado[clave] = { usuario, token: `Bearer ${res.body.data.token}` };
  }
  return resultado;
};

/* Simula una consulta encadenable de Mongoose: find().sort().skip().limit().populate() */
const consultaFalsa = (resultado) => {
  const q = {};
  ['sort', 'skip', 'limit', 'populate', 'select'].forEach((m) => { q[m] = jest.fn(() => q); });
  q.then = (ok, mal) => Promise.resolve(resultado).then(ok, mal);
  return q;
};

module.exports = { conectarBDPrueba, cerrarBDPrueba, crearUsuariosYTokens, consultaFalsa, USUARIOS };
