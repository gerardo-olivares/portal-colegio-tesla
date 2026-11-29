import Icono from './Icono';

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="estado estado-cargando" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}

export function ErrorMensaje({ error, alReintentar }) {
  if (!error) return null;
  return (
    <div className="estado estado-error" role="alert">
      <Icono nombre="alerta" />
      <p>{error.message || String(error)}</p>
      {alReintentar && <button type="button" className="btn btn-secundario btn-sm" onClick={alReintentar}>Reintentar</button>}
    </div>
  );
}

export function Vacio({ titulo, children }) {
  return (
    <div className="estado estado-vacio">
      <Icono nombre="bandeja" tamano={36} />
      <p className="estado-titulo">{titulo}</p>
      {children}
    </div>
  );
}
