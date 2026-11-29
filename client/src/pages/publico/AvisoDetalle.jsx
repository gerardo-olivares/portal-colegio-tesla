import { Link, useLoaderData } from 'react-router';
import { api } from '../../api/cliente';
import Icono from '../../components/Icono';
import PronosticoEvento from '../../components/PronosticoEvento';
import { CATEGORIAS, cuandoEs, fechaEvento, fechaHora } from '../../utils/formato';

/**
 * Ruta dinámica /avisos/:id
 * El "loader" de React Router carga el aviso ANTES de mostrar la página;
 * si el id no existe (404) o es inválido (400), se muestra el errorElement.
 */
export async function cargarAviso({ params, request }) {
  const { data } = await api.aviso(params.id, request.signal);
  return data;
}

export default function AvisoDetalle() {
  const aviso = useLoaderData();

  return (
    <div className="contenedor seccion detalle">
      <Link to="/avisos" className="volver"><Icono nombre="flechaIzq" tamano={18} /> Todos los avisos</Link>
      <article className="tarjeta detalle-tarjeta">
        <div className="aviso-cabecera">
          <span className={`insignia insignia-${aviso.categoria}`}>{CATEGORIAS[aviso.categoria]}</span>
          {aviso.fijado && <span className="fijado"><Icono nombre="pin" tamano={15} /> Fijado</span>}
        </div>
        <h1>{aviso.titulo}</h1>
        <p className="detalle-meta">
          Publicado el {fechaHora(aviso.createdAt)}{aviso.autor?.nombre && ` por ${aviso.autor.nombre}`}
        </p>

        {aviso.fechaEvento && (
          <div className="detalle-evento">
            <p className="aviso-fecha">
              <Icono nombre="calendario" />
              <span><strong>{cuandoEs(aviso.fechaEvento)}</strong> · {fechaEvento(aviso.fechaEvento, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            </p>
            <PronosticoEvento fecha={aviso.fechaEvento} />
          </div>
        )}

        <div className="detalle-contenido">
          {aviso.contenido.split('\n').map((parrafo, i) => <p key={i}>{parrafo}</p>)}
        </div>
      </article>
      <aside className="detalle-cta tarjeta">
        <h2>¿Tienes dudas?</h2>
        <p>Escríbenos y el personal del colegio te contactará.</p>
        <Link to="/contacto" className="btn btn-primario">Solicitar informes</Link>
      </aside>
    </div>
  );
}
