import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Guarda los filtros y la página en la URL (?categoria=evento&pagina=2).
 * Así se pueden compartir enlaces, recargar sin perder los filtros y usar
 * los botones atrás/adelante del navegador.
 */
export function useFiltrosURL(claves) {
  const [params, setParams] = useSearchParams();

  const filtros = useMemo(
    () => Object.fromEntries(claves.map((c) => [c, params.get(c) || ''])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params]
  );

  const cambiar = useCallback((cambios, { reiniciarPagina = true } = {}) => {
    setParams((actual) => {
      const nuevo = new URLSearchParams(actual);
      Object.entries(cambios).forEach(([c, v]) => (v ? nuevo.set(c, v) : nuevo.delete(c)));
      if (reiniciarPagina && !('pagina' in cambios)) nuevo.delete('pagina');
      return nuevo;
    }, { replace: false });
  }, [setParams]);

  const limpiar = useCallback(() => setParams({}), [setParams]);

  return { filtros, cambiar, limpiar, pagina: Number(params.get('pagina')) || 1 };
}
