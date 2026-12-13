# Diagnóstico — Integración de la interfaz React con el motor

Fecha: 2026-12-13
Alcance: app específica `src/pages/5-qaway-hub/16-Creador de Isntructivos/` + ruta `/hub/visual-docs` + cambios aditivos en `scripts/visual-docs/server.py`. No toca BD compartida, autenticación ni la app de Biblioteca.

## 1. Estado de la maqueta React

- Proyecto Vite independiente dentro de `src/pages/5-qaway-hub/16-Creador de Isntructivos/`, sin `node_modules`.
- Toda la interfaz vive en un solo `src/app/App.jsx` (7 vistas), con datos falsos en `src/core/data/seed.js` y `localStorage`.
- `src/styles.css` importa Tailwind y el resto del CSS está bajo `.qvd-app` (aislamiento correcto).
- No está montada en el router del Hub y no habla con ningún backend.

## 2. Estado del motor real (`scripts/visual-docs/`)

| Archivo | Función |
|---|---|
| `runner.py` | Playwright, overlay de cursor y resaltado, hashes `flow_sha` / `content_sha`, plan incremental |
| `render.py` | `manual.html` (Jinja2), `manual.pdf` (Playwright), `manual.docx` (python-docx) |
| `media.py` | WEBM → MP4 con FFmpeg |
| `build.py` | Orquesta run + render + video |
| `server.py` | UI/API local en `127.0.0.1:4321` |
| `procedures/biblioteca.json` | Procedimiento real de 5 pasos |
| `output/biblioteca/` | `manual.html`, `manual.pdf`, `manual.docx`, `tutorial.mp4`, `capturas/01-05.png`, `manifest.json` |

Endpoints existentes: `GET /api/state`, `POST /api/save`, `POST /api/run`, `GET /output/*`, más la UI estática de `ui/`.

## 3. Mapa de correspondencia (maqueta → motor)

| Pantalla React | Dato real disponible | Grieta |
|---|---|---|
| Inicio | `GET /api/state` (estado, plan pendiente, artefactos) | La vista usa `seed.js`; los formatos se marcan como si fueran opcionales |
| Manuales | Artefactos y manifest por procedimiento | No hay listado real ni enlaces |
| Flujos y pasos | `procedure.steps`, `POST /api/save` | No permite crear procedimientos; el guardado no cubre `base_url`, `viewport`, `video` |
| Capturas | `capturas/NN.png` + manifest | La maqueta muestra placeholders |
| Videos | `tutorial.mp4` | El servidor no soporta `Range` (el `<video>` no puede buscar) |
| Plantillas | `templates/manual.html.j2` | No hay endpoint de lectura |
| Configuración | Estado del motor | La maqueta muestra texto fijo de la auditoría |

## 4. Grietas técnicas

1. **Sin puente de red.** React corre en `:4100` y el motor en `:4321`. El navegador no puede llamar al motor por CORS y por la diferencia de origen.
2. **Rutas absolutas.** `/api/state` devuelve rutas del disco del usuario (`C:\...`). El navegador no debe depender de rutas locales.
3. **Guardado parcial.** `save` ignora `app`, `module`, `base_url`, `viewport` y `video`; no existe creación de procedimientos.
4. **Sin vista previa de documentos.** No hay forma de leer el DOCX ni de saber el tamaño de los artefactos; el PDF solo se descarga.
5. **Video sin rangos.** `SimpleHTTPRequestHandler` no implementa `Range`, necesario para reproducir y avanzar en MP4 y PDF.
6. **Datos de demostración mezclados.** `seed.js` y `localStorage` presentan manuales que no existen.

## 5. Restricciones respetadas

- No se modifica `runner.py`, `render.py` ni `media.py`.
- No se modifica la app de Biblioteca ni sus selectores.
- No se agregan dependencias: el stack React del repo ya incluye `react`, `react-router-dom` y `lucide-react`.
- El CSS se mantiene bajo `.qvd-app`.
