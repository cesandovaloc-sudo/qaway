# Qaway Visual Docs

Panel de control del motor local de instructivos visuales de Qaway Lab.

## Stack
- React 19
- CSS aislado bajo `.qvd-app`
- Lucide React
- React Router (rutas internas relativas)

No instala dependencias nuevas: usa las del repo.

## Rutas

Dentro del Hub: `/hub/visual-docs/inicio`, `/manuales`, `/flujos`, `/capturas`, `/videos`, `/plantillas`, `/configuracion`.

En modo independiente (`npm run dev` en esta carpeta): las mismas rutas sin el prefijo `/hub/visual-docs`.

## Conexión con el motor

La interfaz habla con `scripts/visual-docs/server.py` a través del puente de desarrollo `/__local/visual-docs` definido en `vite.config.js` del repo. El motor escucha solo en `127.0.0.1:4321`.

1. `npm run dev` en la raíz del repo (puerto 4100).
2. `python scripts/visual-docs/server.py`.
3. Abrir `/hub/visual-docs/inicio`.

Si el motor no está encendido, la interfaz lo informa y no muestra datos falsos.

## Estado funcional

- Estado real del motor y de cada procedimiento.
- Ejecución real con Playwright, plan incremental y resultado del run.
- Edición y guardado de pasos existentes; creación de procedimientos nuevos.
- Capturas PNG, manual HTML, PDF, DOCX y MP4 reales.
- Vista del contenido del DOCX e reproducción del MP4.

## Revisión técnica final

Se realizó una revisión técnica final (ver `docs/1-Integracion_React_motor/4-Revision_tecnica_final.md`):

- **Persistencia:** procedimientos y artefactos persisten tras reiniciar el motor (almacenamiento en disco, servidor stateless).
- **Seguridad:** endpoints de archivos solo permiten acceso a `output/` y `ui/`; path traversal bloqueado (9 rutas probadas, todas 404).
- **Errores y recuperación:** procedimientos sin pasos, IDs inválidos y procedimientos inexistentes devuelven errores claros. El motor se recupera tras interrupción.
- **Arquitectura fuera de Vite:** documentada en el doc de revisión técnica (sección 4). Requiere hacer `API_BASE` configurable, CORS en el motor y empaquetado de Python + Playwright + ffmpeg.

## Pendiente (siguiente fase)

- Añadir, editar, eliminar y reordenar pasos desde la interfaz.
- Editar la plantilla Jinja desde la interfaz.
- Rutas privadas del Hub (`storageState`).
- Subtítulos SRT.

## Aislamiento

Todo el CSS está bajo `.qvd-app`. No se importan estilos de otras apps del Hub.
