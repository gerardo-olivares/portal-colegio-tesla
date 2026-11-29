import { useState } from 'react';
import { api } from '../../api/cliente';
import Campo, { erroresPorCampo } from '../../components/Campo';
import Icono from '../../components/Icono';
import { NIVELES } from '../../utils/formato';

const VACIO = { nombre: '', email: '', telefono: '', nivel: 'sin-definir', mensaje: '' };

/* Validación en el navegador: da respuesta inmediata. El backend vuelve a validar todo. */
const validar = (f) => {
  const e = {};
  if (f.nombre.trim().length < 3) e.nombre = 'Escribe tu nombre completo (mínimo 3 caracteres).';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Escribe un correo electrónico válido.';
  if (f.telefono && !/^[\d\s+()-]{8,20}$/.test(f.telefono.trim())) e.telefono = 'El teléfono debe tener entre 8 y 20 dígitos.';
  if (f.mensaje.trim().length < 10) e.mensaje = 'Cuéntanos un poco más (mínimo 10 caracteres).';
  return e;
};

export default function Contacto() {
  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const actualizar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }));
    if (errores[campo]) setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  const enviar = async (e) => {
    e.preventDefault();
    const locales = validar(form);
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    setResultado(null);
    try {
      const { mensaje } = await api.enviarSolicitud({ ...form, telefono: form.telefono.trim() });
      setResultado({ tipo: 'exito', mensaje });
      setForm(VACIO);
    } catch (error) {
      setErrores(erroresPorCampo(error));
      setResultado({ tipo: 'error', mensaje: error.message });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor seccion contacto">
      <header className="pagina-cabecera">
        <h1>Solicitud de informes</h1>
        <p>¿Te interesa inscribir a tu hija o hijo en el Colegio Tesla? Déjanos tus datos y te contactamos.</p>
      </header>

      <div className="contacto-rejilla">
        <form className="tarjeta formulario" onSubmit={enviar} noValidate>
          {resultado && (
            <div className={`alerta alerta-${resultado.tipo}`} role={resultado.tipo === 'error' ? 'alert' : 'status'}>
              <Icono nombre={resultado.tipo === 'error' ? 'alerta' : 'check'} /> {resultado.mensaje}
            </div>
          )}
          <Campo id="nombre" etiqueta="Nombre de la madre, padre o tutor" error={errores.nombre}>
            {(p) => <input {...p} value={form.nombre} onChange={actualizar('nombre')} autoComplete="name" maxLength={80} />}
          </Campo>
          <div className="dos-columnas">
            <Campo id="email" etiqueta="Correo electrónico" error={errores.email}>
              {(p) => <input {...p} type="email" value={form.email} onChange={actualizar('email')} autoComplete="email" maxLength={120} />}
            </Campo>
            <Campo id="telefono" etiqueta="Teléfono (opcional)" error={errores.telefono}>
              {(p) => <input {...p} type="tel" value={form.telefono} onChange={actualizar('telefono')} autoComplete="tel" maxLength={20} />}
            </Campo>
          </div>
          <Campo id="nivel" etiqueta="Nivel de interés" error={errores.nivel}>
            {(p) => (
              <select {...p} value={form.nivel} onChange={actualizar('nivel')}>
                {Object.entries(NIVELES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            )}
          </Campo>
          <Campo id="mensaje" etiqueta="Mensaje" error={errores.mensaje} ayuda={`${form.mensaje.length}/1000`}>
            {(p) => <textarea {...p} rows={5} value={form.mensaje} onChange={actualizar('mensaje')} maxLength={1000} />}
          </Campo>
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar solicitud'}
          </button>
        </form>

        <aside className="tarjeta contacto-info">
          <h2>Colegio Tesla</h2>
          <p>Preescolar y primaria con grupos reducidos, inglés diario y talleres de ciencias, arte y deporte.</p>
          <ul>
            <li><Icono nombre="calendario" tamano={18} /> Lunes a viernes, 8:00 a 14:00</li>
            <li><Icono nombre="correo" tamano={18} /> Respuesta en 1 o 2 días hábiles</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
