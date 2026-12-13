# Plan de acción — Integración de la interfaz React con el motor

Fecha: 2026-12-13
Alcance: app específica. Aprobado por el dueño con tres precisiones: crear otros procedimientos, formatos reales sin falsa independencia y vista previa prioritaria.

## 1. Puente local sin CORS

- Proxy de Vite solo en desarrollo: `/__local/visual-docs` → `http://127.0.0.1:4321`.
- No entra en `dist`: si el motor no está encendido, la interfaz muestra "Motor local no conectado".
- No se expone el motor a la red: sigue escuchando en `127.0.0.1`.
- La interfaz nunca envía comandos: solo id de procedimiento y campos de texto validados.

## 2. Ruta aislada y modularización

- `lazy()` en `AppRouter.jsx`: `/hub/visual-docs/*`, fuera del Layout, como Biblioteca y Capturador.
- Navegación interna relativa (`inicio`, `manuales`, `flujos`, `capturas`, `videos`, `plantillas`, `configuracion`).
- Vistas separadas en `src/modules/<slug>/`; servicios en `src/services/visualDocsApi.js`; shell en `src/shared/layout/`.
- Se conserva el CSS y la jerarquía visual. Solo se quita `@import "tailwindcss"` porque la app no usa clases Tailwind y el import filtraría preflight al Hub.

## 3. Conexión por pantalla

| Pantalla | Conexión real |
|---|---|
| Inicio | Estado del motor, procedimientos reales, plan pendiente, ejecución con `/api/run` y resultado real |
| Manuales | Artefactos reales por procedimiento: HTML, PDF, DOCX, MP4, capturas |
| Flujos y pasos | Edición y guardado de pasos con `/api/save`; creación de procedimientos nuevos |
| Capturas | PNG reales del manifest con visor de panel lateral |
| Videos | `<video>` real con rangos HTTP |
| Plantillas | Plantilla activa `manual.html.j2`, solo lectura |
| Configuración | Estado del motor, rutas resueltas por el servidor, pendientes explícitos |

## 4. Cambios aditivos al motor (`server.py`)

- `save`: acepta `app`, `module`, `base_url`, `viewport`, `video` y creación de procedimientos con identificador validado.
- `state`: artefactos como URLs relativas, tamaño y fecha, capturas del manifest, plantillas y estado de los motores.
- `/api/docx-preview`: extrae párrafos e imágenes del DOCX para verlo en la interfaz.
- `/output/*`: soporte de `Range` para MP4 y PDF.
- `/api/run`: rechaza procedimientos sin pasos con un error claro.

`runner.py`, `render.py` y `media.py` no se tocan. La UI anterior de `ui/` sigue funcionando con el mismo contrato.

## 5. Vista previa (prioridad)

- PDF: se abre en pestaña nueva y se muestra tamaño y fecha del archivo.
- DOCX: se lee y se muestra el contenido real en la interfaz (párrafos e imágenes).
- MP4: reproductor real con controles.
- Capturas: imagen completa con datos del paso y navegación anterior/siguiente.
- HTML: se abre el manual generado.

## 6. Pendientes que se muestran como pendientes

- Añadir o eliminar pasos.
- Editar la plantilla Jinja desde la interfaz.
- Rutas privadas del Hub (requieren `storageState`).
- Subtítulos SRT.

## 7. Validación

1. `typecheck` del repo.
2. Motor encendido y consulta de `/api/state` a través del puente.
3. Ejecución real del procedimiento de Biblioteca.
4. Revisión visual de las 7 vistas con capturas.
5. Reproducción del MP4 y lectura del DOCX.
6. Confirmación de que Biblioteca y el motor anterior siguen funcionando.
