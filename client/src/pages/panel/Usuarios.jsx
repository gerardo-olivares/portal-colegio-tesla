import { useState } from 'react';
import { api } from '../../api/cliente';
import { useAuth } from '../../context/AuthContext';
import { useConsulta } from '../../hooks/useConsulta';
import { useFiltrosURL } from '../../hooks/useFiltrosURL';
import { useNotificar } from '../../components/Notificaciones';
import Paginacion from '../../components/Paginacion';
import Confirmar from '../../components/Confirmar';
import Campo, { erroresPorCampo } from '../../components/Campo';
import Icono from '../../components/Icono';
import { Cargando, ErrorMensaje } from '../../components/Estados';
import { ROLES, fechaCorta } from '../../utils/formato';

const NUEVO = { nombre: '', email: '', password: '', rol: 'personal' };

/* Sección exclusiva del administrador (permiso usuarios:gestionar) */
export default function Usuarios() {
  const { usuario: yo } = useAuth();
  const notificar = useNotificar();
  const { filtros, cambiar, pagina } = useFiltrosURL(['q', 'rol', 'activo']);
  const params = { ...filtros, pagina, limite: 10 };
  const { datos, error, cargando, recargar } = useConsulta((s) => api.usuarios(params, s), [JSON.stringify(params)]);

  const [form, setForm] = useState(NUEVO);
  const [errores, setErrores] = useState({});
  const [creando, setCreando] = useState(false);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [porEliminar, setPorEliminar] = useState(null);

  const crear = async (e) => {
    e.preventDefault();
    setCreando(true);
    setErrores({});
    try {
      await api.crearUsuario(form);
      notificar(`Cuenta creada para ${form.nombre}.`);
      setForm(NUEVO);
      setMostrarForm(false);
      recargar();
    } catch (err) {
      setErrores(erroresPorCampo(err));
      notificar(err.message, 'error');
    } finally {
      setCreando(false);
    }
  };

  const actualizar = async (u, cambios, mensaje) => {
    try {
      await api.actualizarUsuario(u._id, cambios);
      notificar(mensaje);
      recargar();
    } catch (err) {
      notificar(err.message, 'error');
    }
  };

  const eliminar = async () => {
    try {
      await api.eliminarUsuario(porEliminar._id);
      notificar('Usuario eliminado.');
      setPorEliminar(null);
      recargar();
    } catch (err) {
      notificar(err.message, 'error');
    }
  };

  return (
    <>
      <header className="panel-cabecera">
        <div>
          <h1>Usuarios</h1>
          <p>Cuentas del personal con acceso al panel.</p>
        </div>
        <button type="button" className="btn btn-primario" onClick={() => setMostrarForm((v) => !v)} aria-expanded={mostrarForm}>
          <Icono nombre={mostrarForm ? 'cerrar' : 'mas'} /> {mostrarForm ? 'Cerrar' : 'Nueva cuenta'}
        </button>
      </header>

      {mostrarForm && (
        <form className="tarjeta formulario formulario-usuario" onSubmit={crear} noValidate>
          <h2 className="tarjeta-titulo">Nueva cuenta</h2>
          <div className="dos-columnas">
            <Campo id="u-nombre" etiqueta="Nombre" error={errores.nombre}>
              {(p) => <input {...p} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />}
            </Campo>
            <Campo id="u-email" etiqueta="Correo" error={errores.email}>
              {(p) => <input {...p} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}
            </Campo>
            <Campo id="u-password" etiqueta="Contraseña inicial" error={errores.password} ayuda="Mínimo 8 caracteres, con letras y números.">
              {(p) => <input {...p} type="text" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
            </Campo>
            <Campo id="u-rol" etiqueta="Rol" error={errores.rol}>
              {(p) => (
                <select {...p} value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })}>
                  <option value="personal">Personal: avisos propios y solicitudes</option>
                  <option value="admin">Administrador: acceso completo</option>
                </select>
              )}
            </Campo>
          </div>
          <div className="formulario-acciones">
            <button type="submit" className="btn btn-primario" disabled={creando}>{creando ? 'Creando…' : 'Crear cuenta'}</button>
          </div>
        </form>
      )}

      <div className="filtros">
        <label className="filtro-busqueda">
          <span className="sr-only">Buscar</span>
          <Icono nombre="buscar" tamano={18} />
          <input type="search" placeholder="Nombre o correo…" defaultValue={filtros.q} onKeyDown={(e) => e.key === 'Enter' && cambiar({ q: e.currentTarget.value.trim() })} onBlur={(e) => cambiar({ q: e.target.value.trim() })} />
        </label>
        <select aria-label="Rol" value={filtros.rol} onChange={(e) => cambiar({ rol: e.target.value })}>
          <option value="">Todos los roles</option>
          {Object.entries(ROLES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
        <select aria-label="Estado" value={filtros.activo} onChange={(e) => cambiar({ activo: e.target.value })}>
          <option value="">Activos e inactivos</option>
          <option value="true">Solo activos</option>
          <option value="false">Solo inactivos</option>
        </select>
      </div>

      <ErrorMensaje error={error} alReintentar={recargar} />
      {cargando && !datos && <Cargando />}
      {datos && (
        <div className={`tabla-contenedor ${cargando ? 'actualizando' : ''}`}>
          <table className="tabla">
            <thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {datos.data.map((u) => {
                const soyYo = u._id === yo._id;
                return (
                  <tr key={u._id} className={u.activo ? '' : 'inactivo'}>
                    <td data-titulo="Usuario">
                      <span className="tabla-principal">{u.nombre}{soyYo && <span className="tu"> (tú)</span>}</span>
                      <span className="tabla-secundario">{u.email}</span>
                    </td>
                    <td data-titulo="Rol">
                      <select aria-label={`Rol de ${u.nombre}`} value={u.rol} disabled={soyYo} onChange={(e) => actualizar(u, { rol: e.target.value }, 'Rol actualizado.')}>
                        {Object.entries(ROLES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select>
                    </td>
                    <td data-titulo="Estado">
                      <label className="interruptor">
                        <input type="checkbox" checked={u.activo} disabled={soyYo} onChange={(e) => actualizar(u, { activo: e.target.checked }, e.target.checked ? 'Cuenta activada.' : 'Cuenta desactivada.')} />
                        <span>{u.activo ? 'Activa' : 'Inactiva'}</span>
                      </label>
                    </td>
                    <td data-titulo="Último acceso">{u.ultimoAcceso ? fechaCorta(u.ultimoAcceso) : 'Nunca'}</td>
                    <td className="tabla-acciones">
                      {!soyYo && <button type="button" className="btn-icono peligro" onClick={() => setPorEliminar(u)} aria-label={`Eliminar a ${u.nombre}`}><Icono nombre="borrar" tamano={18} /></button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {datos && <Paginacion paginacion={datos.paginacion} etiqueta="usuarios" alCambiar={(n) => cambiar({ pagina: String(n) }, { reiniciarPagina: false })} />}

      <Confirmar abierto={Boolean(porEliminar)} titulo="¿Eliminar esta cuenta?" alCancelar={() => setPorEliminar(null)} alConfirmar={eliminar}>
        <p>{porEliminar?.nombre} ya no podrá entrar al panel. Si solo quieres quitarle el acceso temporalmente, mejor desactiva la cuenta.</p>
      </Confirmar>
    </>
  );
}
