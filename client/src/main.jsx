import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './styles/app.css';
import { router } from './router';
import { AuthProvider } from './context/AuthContext';
import { NotificacionesProvider } from './components/Notificaciones';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <NotificacionesProvider>
        <RouterProvider router={router} />
      </NotificacionesProvider>
    </AuthProvider>
  </StrictMode>
);
