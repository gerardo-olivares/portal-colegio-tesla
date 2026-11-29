import { useState } from 'react';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useNotificar } from '../../components/Notificaciones';
import Campo, { erroresPorCampo } from '../../components/Campo';
import { ROLES } from '../../utils/formato';

const NOMBRES_PERMISOS = {
  'avisos:crear': 'Publicar avisos',
  'avisos:editar-todos': 'Editar cualquier aviso',
  'avisos:editar-propios': 'Editar tus avisos',
  'avisos:eliminar-todos': 'Eliminar cualquier aviso',
  'avisos:eliminar-propios': 'Eliminar tus avisos',
  'solicitudes:ver': 'Ver solicitudes de informes',
  'solicitudes:actualizar': 'Dar seguimiento a solicitudes',
  'solicitudes:eliminar': 'Eliminar solicitudes',
  'usuarios:gestionar': 'Administrar usuarios',
};

export default function MiCuenta() {
  const { usuario, permisos, actualizarToken } = useAuth();
  const notificar = useNotificar();
  const [form, setForm] = useState({ actual: '', nueva: '', confirmar: '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    if (form.nueva !== form.confirmar) {
      setErrores({ confirmar: 'Las contraseñas no coinciden.' });
      return;
    }
    setGuardando(true);
    setErrores({});
    try {
      const { data, mensaje } = await api.cambiarPassword(form.actual, form.nueva);
      actualizarToken(data.token);        // el token anterior ya no sirve
      setForm({ actual: '', nueva: '', confirmar: '' });
      notificar(mensaje);
    } catch (err) {
      setErrores(erroresPorCampo(err));
      notificar(err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <header className="panel-cabecera"><div><h1>Mi cuenta</h1></div></header>
      <div className="resumen-rejilla">
        <section className="tarjeta">
          <h2 className="tarjeta-titulo">{usuario.nombre}</h2>
          <p>{usuario.email}</p>
          <p><span className={`usuario-rol rol-${usuario.rol}`}>{ROLES[usuario.rol]}</span></p>
          <h3 className="subtitulo">Lo que tu rol puede hacer</h3>
          <ul className="lista-permisos">
            {permisos.map((p) => <li key={p}>{NOMBRES_PERMISOS[p] || p}</li>)}
          </ul>
        </section>

        <form className="tarjeta formulario" onSubmit={enviar} noValidate>
          <h2 className="tarjeta-titulo">Cambiar contraseña</h2>
          <Campo id="actual" etiqueta="Contraseña actual" error={errores.actual}>
            {(p) => <input {...p} type="password" autoComplete="current-password" value={form.actual} onChange={(e) => setForm({ ...form, actual: e.target.value })} />}
          </Campo>
          <Campo id="nueva" etiqueta="Nueva contraseña" error={errores.nueva} ayuda="Mínimo 8 caracteres, con letras y números.">
            {(p) => <input {...p} type="password" autoComplete="new-password" value={form.nueva} onChange={(e) => setForm({ ...form, nueva: e.target.value })} />}
          </Campo>
          <Campo id="confirmar" etiqueta="Confirmar nueva contraseña" error={errores.confirmar}>
            {(p) => <input {...p} type="password" autoComplete="new-password" value={form.confirmar} onChange={(e) => setForm({ ...form, confirmar: e.target.value })} />}
          </Campo>
          <button type="submit" className="btn btn-primario" disabled={guardando || !form.actual || !form.nueva}>
            {guardando ? 'Guardando…' : 'Actualizar contraseña'}
          </button>
          <p className="campo-ayuda">Al cambiarla, las sesiones abiertas en otros dispositivos se cierran.</p>
        </form>
      </div>
    </>
  );
}
