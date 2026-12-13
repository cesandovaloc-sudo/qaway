# Cambios y validación — Integración de la interfaz React con el motor

Fecha: 2026-12-13
Alcance: app específica. No toca BD compartida, autenticación ni la app de Biblioteca.

## 1. Archivos creados

Interfaz (`src/pages/5-qaway-hub/16-Creador de Isntructivos/src/`):

- `VisualDocsAppPage.jsx` — punto de entrada que monta la app y carga su CSS.
- `app/App.jsx` — shell, navegación relativa y rutas internas.
- `services/visualDocsApi.js` — única capa de contacto con el motor.
- `services/EngineProvider.jsx` — estado compartido y refresco tras guardar o ejecutar.
- `shared/layout/Sidebar.jsx`, `shared/layout/Topbar.jsx`.
- `shared/components/StatusPill.jsx`, `shared/components/ProcedureTable.jsx`.
- `modules/dashboard/DashboardPage.jsx`, `modules/manuals/ManualsPage.jsx`, `modules/flows/FlowsPage.jsx`, `modules/captures/CapturesPage.jsx`, `modules/videos/VideosPage.jsx`, `modules/templates/TemplatesPage.jsx`, `modules/settings/SettingsPage.jsx`.

Documentación del módulo:

- `docs/1-Integracion_React_motor/1-Diagnostico.md`, `2-Plan_de_accion.md`, `3-Cambios_y_validacion.md`.

## 2. Archivos modificados

- `src/router/AppRouter.jsx` — `lazy()` y dos rutas: `/hub/visual-docs/*` y `hub/visual-docs/*`, fuera del Layout.
- `vite.config.js` — proxy solo de desarrollo `/__local/visual-docs` → `127.0.0.1:4321`.
- `scripts/visual-docs/server.py` — cambios aditivos (ver abajo).
- `src/pages/5-qaway-hub/16-Creador de Isntructivos/src/styles.css` — se quitó `@import "tailwindcss"` y se añadieron estilos nuevos bajo `.qvd-app`.
- `docs/0-INDICE-Y-BITACORA.md` — fila 7.
- `README.md` del módulo — estado real de la integración.

No se tocaron `runner.py`, `render.py`, `media.py`, `build.py`, la app de Biblioteca ni sus selectores.

## 3. Cambios en el motor (`server.py`, aditivos)

- `GET /api/state` devuelve artefactos como URLs relativas, tamaño y fecha, capturas del manifest, plantillas y estado de los motores. Ya no expone rutas absolutas del equipo.
- `POST /api/save` acepta `app`, `module`, `base_url`, `viewport`, `video` y `create: true` con identificador validado (`^[a-z0-9][a-z0-9_-]{0,48}$`). Las acciones se limitan a `goto`, `fill`, `click` y `press`.
- `POST /api/run` rechaza procedimientos sin pasos con un error claro.
- `GET /api/docx-preview?procedure=<id>` extrae párrafos e imágenes del DOCX (solo lectura).
- `GET /output/*` responde `Range` para MP4 y PDF.
- La interfaz anterior (`ui/`) sigue funcionando con el mismo contrato.

## 4. Conexiones implementadas

| Vista | Conexión |
|---|---|
| Inicio | Estado del motor, procedimientos reales, plan pendiente, captura real del paso, ejecución y resultado real |
| Manuales | Lista real, artefactos con enlace y contenido DOCX leído del archivo |
| Flujos y pasos | Edición y guardado real; creación de procedimientos nuevos |
| Capturas | PNG reales con visor y navegación |
| Videos | MP4 real en `<video>` con rangos HTTP |
| Plantillas | `manual.html.j2` real, solo lectura |
| Configuración | Motores, puente, rutas resueltas por el servidor y pendientes |

## 5. Pruebas realizadas y resultado

| Prueba | Resultado |
|---|---|
| `npm run typecheck` | exit 0, sin errores |
| `GET /api/state` por el puente `:4100` | 200, 1 procedimiento, 4 artefactos, 5 capturas |
| `GET /api/docx-preview` | 12 bloques y 5 imágenes |
| `Range: bytes=0-1023` en el MP4 | 206 con `Content-Range` |
| Ejecución desde la interfaz (botón de Inicio) | "Ejecución completada en 12.5 s. Recapturados: ninguno. Conservados: 01-05. Texto actualizado: ninguno." |
| Cambio de descripción del paso 03 desde la interfaz | `save` OK, estado "texto pendiente", `content_changed: ["03"]` |
| Ejecución tras el cambio de texto | `recaptured: []`, `kept: 01-05`, `content_changed: ["03"]`, video no regenerado, PNG con fecha intacta |
| Restauración del texto original y ejecución | estado "al dia", `content_changed: []` |
| Creación de procedimiento nuevo (`tmp-prueba-ui`) | creado con 0 pasos, estado "sin pasos"; `run` rechazado con mensaje explícito; archivo de prueba eliminado |
| MP4 en la vista Videos | `readyState: 4`, duración 16.8 s, 1440×900, sin error; búsqueda a 2 s correcta |
| Consola | Sin errores de la app; solo avisos de GoTrueClient del Hub |
| Biblioteca (`/hub/biblioteca`) | Sigue funcionando igual |
| UI anterior del motor (`:4321/`) | Responde 200 |
| Aislamiento CSS | `styles.css` no tiene selectores fuera de `.qvd-app` |

## 6. Funcionalidades pendientes (mostradas como pendientes)

- Añadir y eliminar pasos desde la interfaz.
- Editar la plantilla Jinja desde la interfaz.
- Rutas privadas del Hub (requieren `storageState`).
- Subtítulos SRT.

## 7. Cómo ejecutar

1. Servidor de la app: `npm run dev` (puerto 4100).
2. Motor: `python scripts/visual-docs/server.py` (127.0.0.1:4321).
3. Abrir `http://127.0.0.1:4100/hub/visual-docs/inicio`.

Sin el motor encendido, la interfaz muestra "Motor local no conectado" y no inventa datos.

## 8. Observaciones

- El proxy existe solo en desarrollo. Un build estático no puede hablar con el motor local; para producción hace falta un servicio de escritorio o un host local empaquetado. Queda fuera de esta integración.
- El PDF se abre en pestaña nueva porque el proyecto prohíbe `<iframe>`. El DOCX se muestra con contenido real extraído por el servidor.
- `core/data/seed.js` se conserva sin uso; ninguna vista muestra datos de demostración.

## 9. Revisión técnica final (2026-12-13)

Se realizó una revisión técnica final con los siguientes resultados:

- **Persistencia:** procedimientos y artefactos persisten tras reiniciar el motor (almacenamiento en disco, servidor stateless).
- **Seguridad:** endpoints de archivos solo permiten acceso a `output/` y `ui/`; path traversal bloqueado (9 rutas probadas, todas 404).
- **Errores y recuperación:** procedimientos sin pasos, IDs inválidos y procedimientos inexistentes devuelven errores claros. El motor se recupera tras interrupción.
- **Arquitectura fuera de Vite:** documentada en `4-Revision_tecnica_final.md` (sección 4). Requiere hacer `API_BASE` configurable, CORS en el motor y empaquetado de Python + Playwright + ffmpeg.
- **Inventario qaway-app-bootstrap:** 0 hallazgos después de corregir 1 comentario.
- **Funcionalidades pendientes** registradas como siguiente fase: añadir/eliminar/reordenar pasos, editar plantillas Jinja, rutas privadas, subtítulos SRT.
