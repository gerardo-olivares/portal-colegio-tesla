import { Link } from 'react-router';
import Icono from '../../components/Icono';

export default function SinPermiso() {
  return (
    <div className="pagina-error">
      <p className="codigo-error"><Icono nombre="escudo" tamano={56} /></p>
      <h1>No tienes permiso para esta sección</h1>
      <p>Tu rol no incluye acceso a esta parte del panel. Si crees que es un error, habla con la administración.</p>
      <Link to="/panel" className="btn btn-primario">Volver al resumen</Link>
    </div>
  );
}
