import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import Campo, { erroresPorCampo } from '../../components/Campo';
import Icono from '../../components/Icono';

export default function Login() {
  const { iniciarSesion, autenticado, aviso } = useAuth();
  const navegar = useNavigate();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [verPassword, setVerPassword] = useState(false);

  // Después de iniciar sesión, regresa a la página que se quería abrir
  const destino = state?.desde || '/panel';
  if (autenticado) return <Navigate to={destino} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    const locales = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) locales.email = 'Escribe un correo electrónico válido.';
    if (!form.password) locales.password = 'Escribe tu contraseña.';
    setErrores(locales);
    if (Object.keys(locales).length) return;

    setEnviando(true);
    setError('');
    try {
      await iniciarSesion(form.email.trim(), form.password);
      navegar(destino, { replace: true });
    } catch (err) {
      setErrores(erroresPorCampo(err));
      setError(err.message);
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login">
      <div className="login-tarjeta tarjeta">
        <Link to="/" className="marca login-marca"><img src="/logo-tesla.png" alt="" width="84" height="57" /></Link>
        <h1>Acceso para el personal</h1>
        <p className="login-sub">Inicia sesión para publicar avisos y atender solicitudes.</p>

        {aviso && !error && <div className="alerta alerta-info" role="status"><Icono nombre="escudo" /> {aviso}</div>}
        {error && <div className="alerta alerta-error" role="alert"><Icono nombre="alerta" /> {error}</div>}

        <form onSubmit={enviar} noValidate className="formulario">
          <Campo id="email" etiqueta="Correo electrónico" error={errores.email}>
            {(p) => <input {...p} type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoFocus />}
          </Campo>
          <Campo id="password" etiqueta="Contraseña" error={errores.password}>
            {(p) => (
              <div className="campo-password">
                <input {...p} type={verPassword ? 'text' : 'password'} autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" className="btn-ver" onClick={() => setVerPassword((v) => !v)} aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={verPassword}>
                  <Icono nombre="ojo" tamano={18} />
                </button>
              </div>
            )}
          </Campo>
          <button type="submit" className="btn btn-primario btn-bloque" disabled={enviando}>
            {enviando ? 'Verificando…' : 'Iniciar sesión'}
          </button>
        </form>
        <Link to="/" className="volver login-volver"><Icono nombre="flechaIzq" tamano={16} /> Volver al sitio</Link>
      </div>
    </div>
  );
}
