import { useCallback, useEffect, useState } from 'react';

/**
 * Ejecuta una petición a la API y maneja cargando / error / datos.
 * Cancela la petición anterior si cambian las dependencias (AbortController),
 * para que una respuesta lenta no sobrescriba a una más nueva.
 */
export function useConsulta(funcion, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, error: null, cargando: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setEstado((e) => ({ ...e, cargando: true, error: null }));
    funcion(control.signal)
      .then((datos) => setEstado({ datos, error: null, cargando: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setEstado({ datos: null, error, cargando: false });
      });
    return () => control.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);
  return { ...estado, recargar };
}
