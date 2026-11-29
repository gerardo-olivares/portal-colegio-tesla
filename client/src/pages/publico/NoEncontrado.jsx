import { Link, isRouteErrorResponse, useRouteError } from 'react-router';

export default function NoEncontrado() {
  return (
    <div className="contenedor seccion pagina-error">
      <p className="codigo-error">404</p>
      <h1>No encontramos esta página</h1>
      <p>Es posible que el enlace esté mal escrito o que la página ya no exista.</p>
      <Link to="/" className="btn btn-primario">Ir al inicio</Link>
    </div>
  );
}

/* errorElement: errores de los loaders (p. ej. aviso inexistente) */
export function ErrorRuta() {
  const error = useRouteError();
  const status = error?.status || (isRouteErrorResponse(error) ? error.status : 500);
  const titulo = status === 404 ? 'Este aviso no existe o fue eliminado'
    : status === 400 ? 'El enlace no es válido'
      : 'Algo salió mal';
  return (
    <div className="contenedor seccion pagina-error">
      <p className="codigo-error">{status || '!'}</p>
      <h1>{titulo}</h1>
      <p>{error?.message && status !== 404 ? error.message : 'Revisa el enlace o vuelve a la lista de avisos.'}</p>
      <Link to="/avisos" className="btn btn-primario">Ver avisos</Link>
    </div>
  );
}
