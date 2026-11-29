import { useEffect, useRef } from 'react';

/* Diálogo de confirmación accesible (usa <dialog> nativo) */
export default function Confirmar({ abierto, titulo, children, textoConfirmar = 'Eliminar', peligro = true, alConfirmar, alCancelar, ocupado }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog ref={ref} className="dialogo" onCancel={(e) => { e.preventDefault(); alCancelar(); }}>
      <h2>{titulo}</h2>
      <div className="dialogo-cuerpo">{children}</div>
      <div className="dialogo-acciones">
        <button type="button" className="btn btn-secundario" onClick={alCancelar} disabled={ocupado}>Cancelar</button>
        <button type="button" className={`btn ${peligro ? 'btn-peligro' : 'btn-primario'}`} onClick={alConfirmar} disabled={ocupado}>
          {ocupado ? 'Procesando…' : textoConfirmar}
        </button>
      </div>
    </dialog>
  );
}
