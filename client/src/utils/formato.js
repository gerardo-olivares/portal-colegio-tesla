export const CATEGORIAS = {
  general: 'General',
  preescolar: 'Preescolar',
  primaria: 'Primaria',
  evento: 'Evento',
  administrativo: 'Administrativo',
};

export const NIVELES = { preescolar: 'Preescolar', primaria: 'Primaria', 'sin-definir': 'Sin definir' };
export const ESTADOS = { nueva: 'Nueva', contactada: 'Contactada', cerrada: 'Cerrada' };
export const ROLES = { admin: 'Administrador', personal: 'Personal' };

/* fechaEvento llega como medianoche UTC: se formatea en UTC para no "perder" un día */
export const fechaEvento = (iso, opciones = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  iso ? new Intl.DateTimeFormat('es-MX', { ...opciones, timeZone: 'UTC' }).format(new Date(iso)) : '';

export const fechaCorta = (iso) =>
  new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

export const fechaHora = (iso) =>
  new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

/* AAAA-MM-DD (para inputs type=date y para /api/clima/:fecha) */
export const soloFecha = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

export const diaSemana = (aaaammdd) =>
  new Intl.DateTimeFormat('es-MX', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${aaaammdd}T00:00:00Z`)).replace('.', '');

export const hoyLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const diasHasta = (iso) => {
  const hoy = new Date(`${hoyLocal()}T00:00:00Z`);
  return Math.round((new Date(iso) - hoy) / 86400000);
};

export const cuandoEs = (iso) => {
  const n = diasHasta(iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n > 1) return `En ${n} días`;
  if (n === -1) return 'Ayer';
  return `Hace ${-n} días`;
};
