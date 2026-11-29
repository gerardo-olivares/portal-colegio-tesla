/**
 * Script de datos iniciales:  npm run seed
 *  - Crea el administrador (datos ADMIN_* del .env) y una cuenta de personal de ejemplo.
 *  - Si no hay avisos ni solicitudes, crea ejemplos (suficientes para ver la paginación).
 * Se puede ejecutar varias veces sin duplicar datos.
 */
const env = require('../config/env');
const { conectarDB, desconectarDB } = require('../config/db');
const Usuario = require('../models/Usuario');
const Aviso = require('../models/Aviso');
const Solicitud = require('../models/Solicitud');

/* Fecha AAAA-MM-DD dentro de n días (medianoche UTC, como la guarda la API) */
const enDias = (n) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return new Date(`${d.toISOString().slice(0, 10)}T00:00:00Z`);
};

const avisosEjemplo = (adminId, personalId) => [
  { titulo: 'Inscripciones abiertas para el ciclo 2027-2028', contenido: 'Ya están abiertas las inscripciones para preescolar y primaria. Agenda una visita para conocer nuestras instalaciones y resolver tus dudas.', categoria: 'administrativo', fijado: true, autor: adminId },
  { titulo: 'Festival navideño', contenido: 'Los invitamos al festival navideño en el patio central, donde los alumnos presentarán los bailables y villancicos que prepararon en sus clases de música.', categoria: 'evento', fechaEvento: enDias(6), autor: adminId },
  { titulo: 'Activación física familiar', contenido: 'El sábado tendremos una mañana de activación física con las familias en el patio. Traigan ropa cómoda, gorra y agua.', categoria: 'evento', fechaEvento: enDias(3), autor: personalId },
  { titulo: 'Junta de padres de familia de primaria', contenido: 'Se convoca a los padres de familia de primaria a la junta informativa sobre el avance del bimestre. Su asistencia es muy importante.', categoria: 'primaria', fechaEvento: enDias(10), autor: personalId },
  { titulo: 'Material para el taller de ciencias', contenido: 'Para el taller de ciencias de la próxima semana, los alumnos de preescolar deberán traer una lupa y un frasco de plástico con tapa.', categoria: 'preescolar', autor: personalId },
  { titulo: 'Horario de vacaciones de invierno', contenido: 'Las vacaciones de invierno inician el 19 de diciembre. Las clases se reanudan el 7 de enero en el horario habitual.', categoria: 'general', autor: adminId },
  { titulo: 'Campaña de vacunación', contenido: 'El centro de salud visitará el colegio para aplicar la vacuna de la influenza a los alumnos cuyos padres firmen la autorización.', categoria: 'general', fechaEvento: enDias(13), autor: adminId },
  { titulo: 'Concurso de lectura en voz alta', contenido: 'Los alumnos de 3.º a 6.º de primaria participarán en el concurso interno de lectura. Las bases se entregarán en el salón.', categoria: 'primaria', autor: personalId },
  { titulo: 'Pago de colegiaturas de diciembre', contenido: 'Recordamos que la colegiatura de diciembre debe cubrirse antes del día 10 para evitar recargos. Dudas en la dirección.', categoria: 'administrativo', autor: adminId },
  { titulo: 'Clase muestra de inglés para preescolar', contenido: 'Las familias interesadas pueden asistir a una clase muestra de inglés en preescolar. Cupo limitado, registren su lugar en la dirección.', categoria: 'preescolar', fechaEvento: enDias(8), autor: personalId },
  { titulo: 'Simulacro de protección civil', contenido: 'Se realizará un simulacro de sismo en el horario de clases. Les pedimos platicar en casa sobre las medidas de seguridad.', categoria: 'general', autor: adminId },
  { titulo: 'Exposición de proyectos de ciencias', contenido: 'Los alumnos de primaria presentaron sus proyectos de ciencias. ¡Gracias a las familias por su apoyo y asistencia!', categoria: 'evento', fechaEvento: enDias(-12), autor: personalId },
];

const solicitudesEjemplo = [
  { nombre: 'María Fernanda López', email: 'mafer.lopez@correo.com', telefono: '777 123 4567', nivel: 'preescolar', mensaje: 'Me interesa inscribir a mi hija de 4 años. ¿Tienen lugar para segundo de preescolar?', estado: 'nueva' },
  { nombre: 'Jorge Ramírez Soto', email: 'jorge.ramirez@correo.com', telefono: '777 234 5678', nivel: 'primaria', mensaje: 'Quisiera conocer los costos de inscripción y colegiatura para primero de primaria.', estado: 'contactada', notas: 'Se le enviaron costos por correo. Agendar visita.' },
  { nombre: 'Ana Sofía Méndez', email: 'ana.mendez@correo.com', telefono: '', nivel: 'primaria', mensaje: '¿Cuentan con clases de inglés todos los días y actividades por la tarde?', estado: 'nueva' },
  { nombre: 'Luis Alberto Torres', email: 'luis.torres@correo.com', telefono: '777 345 6789', nivel: 'sin-definir', mensaje: 'Nos mudamos a Cuernavaca en enero y buscamos escuela para dos hijos.', estado: 'cerrada', notas: 'Ya inscribió a sus dos hijos.' },
];

const asegurarUsuario = async (datos) => {
  const existente = await Usuario.findOne({ email: datos.email.toLowerCase() });
  if (existente) {
    console.log(`• ${existente.email} ya existe.`);
    return existente;
  }
  const usuario = await Usuario.create(datos);
  console.log(`✔ Usuario creado: ${usuario.email} (${usuario.rol})`);
  return usuario;
};

const sembrar = async () => {
  if (!env.admin.email || !env.admin.password) {
    console.error('✖ Define ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env');
    process.exit(1);
  }
  await conectarDB(env.mongoUri);

  const admin = await asegurarUsuario({ nombre: env.admin.nombre, email: env.admin.email, password: env.admin.password, rol: 'admin' });
  const personal = await asegurarUsuario({
    nombre: 'Laura Martínez (Coordinación)',
    email: process.env.PERSONAL_EMAIL || 'coordinacion@colegiotesla.mx',
    password: process.env.PERSONAL_PASSWORD || 'Coordinacion2026',
    rol: 'personal',
  });

  if ((await Aviso.countDocuments()) === 0) {
    const avisos = avisosEjemplo(admin._id, personal._id);
    // createdAt escalonado para que el orden "recientes" sea realista
    await Aviso.insertMany(avisos.map((a, i) => ({ ...a, createdAt: new Date(Date.now() - i * 36e5 * 20) })));
    console.log(`✔ ${avisos.length} avisos de ejemplo creados.`);
  } else {
    console.log('• Ya hay avisos; no se agregaron ejemplos.');
  }

  if ((await Solicitud.countDocuments()) === 0) {
    await Solicitud.insertMany(solicitudesEjemplo);
    console.log(`✔ ${solicitudesEjemplo.length} solicitudes de ejemplo creadas.`);
  }

  await desconectarDB();
};

sembrar().catch(async (error) => {
  console.error('✖ Error al sembrar datos:', error.message);
  await desconectarDB();
  process.exit(1);
});
