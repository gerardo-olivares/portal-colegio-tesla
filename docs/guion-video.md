# Guion del video — Portal Colegio Tesla (5 a 7 minutos)

Antes de grabar:
- Abre https://portal-colegio-tesla.onrender.com unos minutos antes (Render tarda ~50 s en despertar).
- Ten creada la cuenta de personal (coordinacion@colegiotesla.mx / Coordinacion2026) y al menos 2 avisos con fecha de evento en los próximos días.
- Abre las herramientas de desarrollador (F12) en la pestaña **Network**, filtro **Fetch/XHR**.

| Tiempo | Qué mostrar | Qué decir |
|---|---|---|
| 0:00 | Portada del sitio | Presentación: nombre, materia, proyecto y tecnologías (React, Express, MongoDB, JWT, Open-Meteo, Render). |
| 0:30 | Inicio: widget del clima y próximos eventos | El clima viene de la API externa Open-Meteo a través del backend (`GET /api/clima` en Network). |
| 1:00 | /eventos → clic en un evento | Ruta dinámica `/avisos/:id`, pronóstico del día y recomendación. |
| 1:30 | /avisos: buscar, filtrar por categoría, cambiar de página | La URL guarda los filtros; en Network se ve `?categoria=…&pagina=2` y la respuesta con `paginacion`. |
| 2:00 | /contacto: enviar con un error y luego bien | Validación en el navegador y en el backend (400 con detalle por campo / 201). |
| 2:30 | Login como **personal** | El menú no tiene "Usuarios". Escribir /panel/usuarios → "sin permiso". |
| 3:00 | Panel → Avisos → Nuevo aviso con fecha | Aparece el pronóstico al elegir la fecha. Publicar. |
| 3:30 | Lista de avisos del panel | El personal solo puede editar los suyos; los del admin no tienen botones (la API respondería 403). |
| 4:00 | Cerrar sesión → login como **admin** | Solicitudes: pestañas por estado, filtros, abrir una (ruta dinámica), cambiar estado y agregar notas. |
| 4:45 | Usuarios | Crear una cuenta y desactivarla. |
| 5:15 | Backend: abrir `/api/avisos?pagina=2&limite=3` y `/api/health` en el navegador | Respuesta JSON de la API en producción. |
| 5:30 | VS Code: terminal con `npm test` | 97 pruebas: unitarias, funcionales y de seguridad. |
| 6:00 | Modo responsivo (Ctrl+Shift+M) | Menú móvil y tablas convertidas en tarjetas. |
| 6:30 | Cierre | Repositorio en GitHub y URL del despliegue. |
