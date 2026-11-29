/* Íconos de clima (según el campo "icono" que entrega el backend) */
const Sol = () => <><circle cx="24" cy="24" r="8" fill="#ffc93c" /><g stroke="#f5a524" strokeWidth="3" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((g) => <line key={g} x1="24" y1="7" x2="24" y2="11" transform={`rotate(${g} 24 24)`} />)}</g></>;
const Nube = ({ x = 0, y = 0, color = '#c9d4e5' }) => <path transform={`translate(${x} ${y})`} d="M14 36h20a7 7 0 000-14 10 10 0 00-19-2 7.5 7.5 0 00-1 16z" fill={color} />;
const Gotas = ({ color = '#3b82c4' }) => <g stroke={color} strokeWidth="3" strokeLinecap="round"><line x1="18" y1="40" x2="16" y2="45" /><line x1="26" y1="40" x2="24" y2="45" /><line x1="34" y1="40" x2="32" y2="45" /></g>;

const DIBUJOS = {
  despejado: <Sol />,
  'nublado-parcial': <><g transform="translate(-6 -6)"><Sol /></g><Nube x={4} y={4} /></>,
  nublado: <><Nube x={-6} y={-6} color="#dde4ef" /><Nube x={2} y={0} /></>,
  niebla: <><Nube y={-6} /><g stroke="#9aa8bd" strokeWidth="3" strokeLinecap="round"><line x1="10" y1="38" x2="38" y2="38" /><line x1="14" y1="44" x2="34" y2="44" /></g></>,
  llovizna: <><Nube y={-6} /><Gotas color="#6aa6d8" /></>,
  lluvia: <><Nube y={-6} color="#aab8cc" /><Gotas /></>,
  tormenta: <><Nube y={-6} color="#8796ad" /><path d="M25 32l-5 8h5l-3 7 8-10h-5l3-5z" fill="#ffc93c" /></>,
  nieve: <><Nube y={-6} /><g fill="#9cc3e6"><circle cx="17" cy="42" r="2" /><circle cx="25" cy="44" r="2" /><circle cx="33" cy="42" r="2" /></g></>,
  desconocido: <Nube />,
};

export default function IconoClima({ icono, tamano = 48, descripcion }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 48 48" role="img" aria-label={descripcion || icono}>
      {DIBUJOS[icono] || DIBUJOS.desconocido}
    </svg>
  );
}
