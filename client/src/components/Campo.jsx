/* Campo de formulario con etiqueta y mensaje de error accesible */
export default function Campo({ id, etiqueta, error, ayuda, children }) {
  const idError = `${id}-error`;
  const idAyuda = `${id}-ayuda`;
  return (
    <div className={`campo ${error ? 'con-error' : ''}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': [error && idError, ayuda && idAyuda].filter(Boolean).join(' ') || undefined,
      })}
      {ayuda && !error && <p id={idAyuda} className="campo-ayuda">{ayuda}</p>}
      {error && <p id={idError} className="campo-error">{error}</p>}
    </div>
  );
}

/* Convierte los "detalles" de un ErrorApi en { campo: mensaje } */
export const erroresPorCampo = (error) =>
  Object.fromEntries((error?.detalles || []).map((d) => [d.campo, d.mensaje]));
