import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useNotificar } from '../../components/Notificaciones';
import Campo, { erroresPorCampo } from '../../components/Campo';
import PronosticoEvento from '../../components/PronosticoEvento';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje } from '../../components/Estados';
import SinPermiso from './SinPermiso';
import { CATEGORIAS, hoyLocal, soloFecha } from '../../utils/formato';

const VACIO = { titulo: '', contenido: '', categoria: 'general', fechaEvento: '', fijado: false };

/**
 * Formulario para crear (/panel/avisos/nuevo) y editar (/panel/avisos/:id/editar).
 * Es una ruta dinámica: el parámetro :id indica qué aviso cargar.
 */
export default function AvisoFormulario() {
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const notificar = useNotificar();
  const { usuario, puede } = useAuth();

  const [form, setForm] = useState(VACIO);
  const [errores, setErrores] = useState({});
  const [estado, setEstado] = useState({ cargando: editando, error: null, prohibido: false });
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!editando) return undefined;
    const control = new AbortController();
    api.aviso(id, control.signal)
      .then(({ data }) => {
        const esMio = data.autor?._id === usuario._id;
        const permitido = puede('avisos:editar-todos') || (esMio && puede('avisos:editar-propios'));
        setForm({
          titulo: data.titulo,
          contenido: data.contenido,
          categoria: data.categoria,
          fechaEvento: soloFecha(data.fechaEvento),
          fijado: data.fijado,
        });
        setEstado({ cargando: false, error: null, prohibido: !permitido });
      })
      .catch((error) => { if (error.name !== 'AbortError') setEstado({ cargando: false, error, prohibido: false }); });
    return () => control.abort();
  }, [id, editando]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (campo) => (e) => {
    const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [campo]: valor }));
    if (errores[campo]) setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    const locales = {};
    if (form.titulo.trim().length < 3) locales.titulo = 'El título debe tener al menos 3 caracteres.';
    if (form.contenido.trim().length < 10) locales.contenido = 'El contenido debe tener al menos 10 caracteres.';
    setErrores(locales);
    if (Object.keys(locales).length) return;

    const datos = {
      titulo: form.titulo.trim(),
      contenido: form.contenido.trim(),
      categoria: form.categoria,
      fechaEvento: form.fechaEvento || null,
      fijado: form.fijado,
    };

    setGuardando(true);
    try {
      if (editando) await api.actualizarAviso(id, datos);
      else await api.crearAviso(datos);
      notificar(editando ? 'Aviso actualizado.' : 'Aviso publicado.');
      navegar('/panel/avisos');
    } catch (error) {
      setErrores(erroresPorCampo(error));
      notificar(error.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  if (estado.cargando) return <Cargando />;
  if (estado.error) return <ErrorMensaje error={estado.error} />;
  if (estado.prohibido) return <SinPermiso />;

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <Link to="/panel/avisos" className="volver"><Icono nombre="flechaIzq" tamano={16} /> Avisos</Link>
          <h1>{editando ? 'Editar aviso' : 'Nuevo aviso'}</h1>
        </div>
      </header>

      <form className="tarjeta formulario formulario-aviso" onSubmit={guardar} noValidate>
        <Campo id="titulo" etiqueta="Título" error={errores.titulo}>
          {(p) => <input {...p} value={form.titulo} onChange={cambiar('titulo')} maxLength={120} />}
        </Campo>
        <Campo id="contenido" etiqueta="Contenido" error={errores.contenido} ayuda={`${form.contenido.length}/2000`}>
          {(p) => <textarea {...p} rows={6} value={form.contenido} onChange={cambiar('contenido')} maxLength={2000} />}
        </Campo>
        <div className="dos-columnas">
          <Campo id="categoria" etiqueta="Categoría" error={errores.categoria}>
            {(p) => (
              <select {...p} value={form.categoria} onChange={cambiar('categoria')}>
                {Object.entries(CATEGORIAS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            )}
          </Campo>
          <Campo id="fechaEvento" etiqueta="Fecha del evento (opcional)" error={errores.fechaEvento}>
            {(p) => <input {...p} type="date" value={form.fechaEvento} min={editando ? undefined : hoyLocal()} onChange={cambiar('fechaEvento')} />}
          </Campo>
        </div>

        {form.fechaEvento && <PronosticoEvento fecha={`${form.fechaEvento}T00:00:00Z`} compacto />}

        <label className="casilla">
          <input type="checkbox" checked={form.fijado} onChange={cambiar('fijado')} />
          <span>Fijar al inicio de la lista</span>
        </label>

        <div className="formulario-acciones">
          <Link to="/panel/avisos" className="btn btn-secundario">Cancelar</Link>
          <button type="submit" className="btn btn-primario" disabled={guardando}>
            {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Publicar aviso'}
          </button>
        </div>
      </form>
    </>
  );
}
