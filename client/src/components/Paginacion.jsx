import Icono from './Icono';

/**
 * Controles de paginación. Recibe el objeto "paginacion" que devuelve la API
 * ({ pagina, paginas, total, tieneAnterior, tieneSiguiente }).
 */
export default function Paginacion({ paginacion, alCambiar, etiqueta = 'resultados' }) {
  if (!paginacion || paginacion.total === 0) return null;
  const { pagina, paginas, total, limite, tieneAnterior, tieneSiguiente } = paginacion;
  const desde = (pagina - 1) * limite + 1;
  const hasta = Math.min(pagina * limite, total);

  // Números visibles: primera, última y dos alrededor de la actual
  const numeros = [...new Set([1, pagina - 1, pagina, pagina + 1, paginas])]
    .filter((n) => n >= 1 && n <= paginas)
    .sort((a, b) => a - b);

  return (
    <nav className="paginacion" aria-label="Paginación">
      <p className="paginacion-info">
        {total > 0 ? `${desde}–${hasta} de ${total} ${etiqueta}` : `0 ${etiqueta}`}
      </p>
      {paginas > 1 && (
        <div className="paginacion-botones">
          <button type="button" className="pag-btn" onClick={() => alCambiar(pagina - 1)} disabled={!tieneAnterior} aria-label="Página anterior">
            <Icono nombre="flechaIzq" tamano={18} />
          </button>
          {numeros.map((n, i) => (
            <span key={n} className="pag-grupo">
              {i > 0 && n - numeros[i - 1] > 1 && <span className="pag-salto" aria-hidden="true">…</span>}
              <button
                type="button"
                className={`pag-btn ${n === pagina ? 'activa' : ''}`}
                onClick={() => alCambiar(n)}
                aria-current={n === pagina ? 'page' : undefined}
                aria-label={`Página ${n}`}
              >
                {n}
              </button>
            </span>
          ))}
          <button type="button" className="pag-btn" onClick={() => alCambiar(pagina + 1)} disabled={!tieneSiguiente} aria-label="Página siguiente">
            <Icono nombre="flechaDer" tamano={18} />
          </button>
        </div>
      )}
    </nav>
  );
}
