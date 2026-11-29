import { Link } from 'react-router';
import Icono from './Icono';
import { CATEGORIAS, cuandoEs, fechaEvento } from '../utils/formato';

export default function AvisoTarjeta({ aviso, pronostico }) {
  const esEvento = Boolean(aviso.fechaEvento);
  return (
    <article className={`tarjeta aviso-tarjeta cat-${aviso.categoria}`}>
      <div className="aviso-cabecera">
        <span className={`insignia insignia-${aviso.categoria}`}>{CATEGORIAS[aviso.categoria]}</span>
        {aviso.fijado && <span className="fijado"><Icono nombre="pin" tamano={15} /> Fijado</span>}
      </div>
      <h3><Link to={`/avisos/${aviso._id}`} className="enlace-tarjeta">{aviso.titulo}</Link></h3>
      <p className="aviso-extracto">{aviso.contenido}</p>
      {esEvento && (
        <p className="aviso-fecha">
          <Icono nombre="calendario" tamano={16} />
          <span><strong>{cuandoEs(aviso.fechaEvento)}</strong> · {fechaEvento(aviso.fechaEvento)}</span>
        </p>
      )}
      {pronostico && (
        <p className="aviso-clima">
          <Icono nombre="gota" tamano={15} /> {pronostico.descripcion}, {pronostico.max}° / {pronostico.min}° · lluvia {pronostico.probLluvia}%
        </p>
      )}
    </article>
  );
}
