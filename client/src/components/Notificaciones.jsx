import { createContext, useCallback, useContext, useState } from 'react';
import Icono from './Icono';

/* Mensajes breves (toasts) para confirmar acciones */
const Contexto = createContext(() => {});

export function NotificacionesProvider({ children }) {
  const [lista, setLista] = useState([]);

  const notificar = useCallback((mensaje, tipo = 'exito') => {
    const id = crypto.randomUUID?.() || String(Math.random());
    setLista((l) => [...l, { id, mensaje, tipo }]);
    setTimeout(() => setLista((l) => l.filter((n) => n.id !== id)), 4000);
  }, []);

  return (
    <Contexto.Provider value={notificar}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {lista.map((n) => (
          <div key={n.id} className={`toast toast-${n.tipo}`}>
            <Icono nombre={n.tipo === 'error' ? 'alerta' : 'check'} tamano={18} />
            {n.mensaje}
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export const useNotificar = () => useContext(Contexto);
