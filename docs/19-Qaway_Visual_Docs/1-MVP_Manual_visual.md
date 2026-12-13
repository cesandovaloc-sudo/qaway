# Qaway Visual Docs — MVP de instructivos visuales

**Fecha:** 2026-12-13
**Alcance:** herramienta local aislada. No modifica código, rutas ni datos de la aplicación documentada.
**Estado:** **[VALIDADO]** — recorrido real, manual HTML/PDF/DOCX y actualización incremental comprobados.

## 1. Aplicación y módulo elegidos

- **Aplicación:** Qaway Hub (`/hub`).
- **Módulo:** Biblioteca (`/hub/biblioteca`), ruta pública sin autenticación.
- **Procedimiento:** "Buscar un ítem y abrir su ficha técnica" — 5 pasos reproducibles.

## 2. Ubicación y archivos

Todo vive en `scripts/visual-docs/` (no entra en `src/`, no se rutea, no se compila a `dist/`).

| Archivo | Función |
|---|---|
| `procedures/biblioteca.json` | Definición del procedimiento: URL, pasos, acción, selector, valor, título y descripción. |
| `runner.py` | Ejecuta el flujo con Playwright, captura los pasos, calcula hashes y decide qué recapturar. |
| `render.py` | Genera `manual.html` (Jinja2), `manual.pdf` (Playwright `page.pdf`) y `manual.docx` (python-docx). |
| `media.py` | Convierte la grabación WEBM a `tutorial.mp4` con FFmpeg (H.264, yuv420p). |
| `build.py` | Orquesta ejecución, render y video. CLI del MVP. |
| `templates/manual.html.j2` | Plantilla del manual. |
| `server.py` | Interfaz local en `http://127.0.0.1:4321` (stdlib). |
| `ui/` | Biblioteca, editor y vista previa del manual. |
| `output/biblioteca/` | Artefactos generados (ignorados por git). |

## 3. Comandos

```bash
# interfaz visual
python scripts/visual-docs/server.py

# generación completa (solo captura lo que cambió)
python scripts/visual-docs/build.py --procedure biblioteca

# recaptura total
python scripts/visual-docs/build.py --procedure biblioteca --force
```

Requiere el dev server del proyecto en `http://127.0.0.1:4100` (`npm run dev`).

## 4. Cómo funciona la actualización incremental

Cada paso guarda dos huellas en `manifest.json`:

- **`flow_sha`**: acción, URL, selector, valor y espera. Si cambia, el paso y los siguientes se recapturan (el estado del navegador depende del paso).
- **`content_sha`**: título, descripción y anotación. Si cambia, solo se regenera el documento; no se abre captura nueva.

El video se rehace únicamente cuando hubo recaptura o cuando falta el MP4. Un cambio de texto conserva el video.

El flujo igual se ejecuta en cada corrida para verificar que los selectores siguen vivos; las capturas sin cambios no se sobrescriben.

## 5. Resultados comprobados

| Prueba | Resultado |
|---|---|
| Recorrido real de 5 pasos | Capturas 1440×900 de las pantallas reales en `output/biblioteca/capturas/`. |
| Manual HTML | `manual.html` con portada, objetivo y los 5 pasos numerados. |
| PDF | `manual.pdf` de 5 páginas; texto extraído con pypdf correctamente. |
| DOCX | `manual.docx` editable con 5 imágenes incrustadas. |
| MP4 | `tutorial.mp4` H.264 1440×900, 16 s, generado desde la grabación real de Playwright. |
| Cambio de texto (título del paso 03) | `recaptured: []`, `kept: 01..05`, `content_changed: ["03"]`. Los PNG y el MP4 conservaron su fecha; el HTML/PDF/DOCX mostraron el texto nuevo. |
| Cambio de flujo (valor del paso 02: `BIB-002` → `BIB-014`) | `kept: ["01"]`, `recaptured: ["02","03","04","05"]` y video regenerado. |
| Reejecución desde la interfaz | `/api/run` respondió `ok` sin recapturas; video conservado. |

## 6. Dependencias usadas

Solo lo ya instalado: Playwright 1.59.0 (Python) con Chromium del caché, Jinja2, python-docx, Pillow (lectura de capturas) y FFmpeg 8.1.1. La interfaz usa `http.server` de la biblioteca estándar. No se instaló nada nuevo.

## 7. Problemas encontrados

- El banner de cookies tapaba la zona baja de cada captura. Se resolvió fijando `qaway_cookie_consent=declined` en `localStorage` antes de navegar; solo afecta al contexto de Playwright.
- El primer intento de video falló: `page.video.save_as()` no está disponible con la página abierta. Se obtiene la ruta con `page.video.path()` después de cerrar el contexto.
- El video no muestra el cursor real del sistema. Se añadió un cursor y un recuadro de resaltado inyectados por CSS; son solo visuales y no tocan la app.
- Sin sesión, el alcance se limita a rutas públicas. Documentar módulos con login exige reutilizar el perfil de Chrome del Capturador o un `storageState`.

## 8. Recomendación

El MVP demuestra que la combinación Playwright + Jinja2 + python-docx + FFmpeg cubre el ciclo completo sin IA ni servicios externos. Vale la pena convertirlo en motor compartido, pero antes conviene:

1. Resolver autenticación con `storageState` para los módulos privados.
2. Añadir subtítulos SRT y zoom por paso.
3. Definir un catálogo de procedimientos por app y un comando único de regeneración.
4. Mantenerlo fuera de `src/`: es herramienta de documentación, no runtime.
