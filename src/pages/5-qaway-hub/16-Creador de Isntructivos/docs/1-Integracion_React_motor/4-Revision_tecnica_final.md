# Revisión técnica final — Qaway Visual Docs

Fecha: 2026-12-13
Alcance: app específica. No toca BD compartida, autenticación ni la app de Biblioteca.

## 1. Persistencia después de reiniciar el motor

**Prueba:** Se detuvo el proceso Python (`server.py`, PID 22100) y se reinició. Se comparó el estado antes y después.

**Resultado:**
- Los procedimientos persisten: `biblioteca` sigue presente con estado "al dia".
- El manifest (`manifest.json`) y los artefactos (PDF, DOCX, MP4, PNG) persisten en disco.
- El estado del procedimiento (pasos, metadatos, capturas) se lee desde archivos JSON en `scripts/visual-docs/procedures/` y `scripts/visual-docs/output/`.
- Los datos se almacenan en disco (JSON + archivos binarios), no en memoria del servidor. El servidor es stateless: cada request lee del disco.

**Conclusión:** La persistencia es correcta. El motor puede reiniciarse sin pérdida de datos. Los procedimientos y configuraciones sobreviven al reinicio.

## 2. Seguridad de endpoints de archivos

**Prueba:** Se intentaron 9 rutas de traversal (path traversal) contra `/output/` y `/ui/`.

**Rutas probadas:**
- `/output/../server.py` → 404
- `/output/..%2fserver.py` → 404
- `/output/biblioteca/../../server.py` → 404
- `/output/%2e%2e/server.py` → 404
- `/output/biblioteca/../../../etc/passwd` → 404
- `/ui/../server.py` → 404
- `/ui/..%2fserver.py` → 404
- `/ui/../../server.py` → 404
- `/output/biblioteca/../../../etc/passwd` → 404

**Mecanismo de protección:**
- `/output/*`: `safe_output_path()` resuelve la ruta candidata y verifica que esté dentro de `OUTPUT_DIR` usando `candidate.relative_to(OUTPUT_DIR.resolve())`. Si no está dentro, devuelve `None` (404).
- `/ui/*`: verifica que `UI_DIR.resolve()` esté en `target.parents` después de resolver la ruta.
- Ambos endpoints usan `.resolve()` para normalizar la ruta antes de verificar.

**Validación de IDs:** `valid_id()` usa regex `^[a-z0-9][a-z0-9_-]{0,48}$` que rechaza caracteres de traversal (`/`, `\`, `..`).

**Conclusión:** Los endpoints de archivos solo permiten acceso al directorio `output/` (y `ui/` para archivos estáticos). No hay vulnerabilidad de path traversal.

## 3. Errores de ejecución, interrupciones y recuperación

### 3.1 Procedimiento sin pasos
- `POST /api/run` con procedimiento sin pasos devuelve `{"ok": false, "error": "El procedimiento no tiene pasos..."}` con código 200.
- No se ejecuta Playwright ni se generan archivos parciales.

### 3.2 ID inválido
- `POST /api/run` con `id: "../etc"` devuelve 400 con mensaje de validación.
- `POST /api/save` con `id: "UPPER"` devuelve 400.
- `GET /api/docx-preview?procedure=../etc` devuelve 400.

### 3.3 Procedimiento inexistente
- `POST /api/run` con `id: "no-existe"` devuelve 404 con mensaje descriptivo.
- `GET /api/docx-preview?procedure=no-existe` devuelve 404.

### 3.4 Interrupción del motor
- Se detuvo el motor (kill del proceso) y se verificó que las requests fallan (HTTP 000, conexión rechazada).
- Se reinició el motor y las requests volvieron a responder (HTTP 200).
- Los datos persistieron a través de la interrupción.

### 3.5 DOCX preview
- `GET /api/docx-preview?procedure=biblioteca` devuelve 12 bloques de texto y 5 imágenes.
- Funciona con import perezoso de `python-docx` (no rompe si falta la librería).

### 3.6 Range requests
- `Range: bytes=0-1023` en MP4 devuelve 206 con `Content-Range`.
- `Range: bytes=0-1023` en PDF devuelve 206 con `Content-Range`.
- Soporta reproducción de video y navegación en PDF.

### 3.7 Recuperación del motor
- El motor es stateless: cada request lee del disco. No hay estado en memoria que se pierda al reiniciar.
- La interfaz React muestra "Motor local no conectado" cuando el motor no responde (manejado por `visualDocsApi.js`).
- Al reiniciar el motor, la interfaz se recupera automáticamente al hacer refresh.

## 4. Arquitectura para ejecutar el motor fuera del entorno de desarrollo Vite

### 4.1 Arquitectura actual (desarrollo)

```
┌─────────────────┐     proxy      ┌──────────────────┐
│  Vite dev server │ ──────────────▶ │  Motor Python    │
│  (port 4100)     │  /__local/     │  (port 4321)     │
│                  │  visual-docs   │                  │
│  React app       │                │  server.py       │
│  API_BASE =      │                │  runner.py       │
│  '/__local/     │                │  build.py         │
│  visual-docs'   │                │  render.py       │
└─────────────────┘                │  media.py         │
                                   │  Playwright      │
                                   │  ffmpeg          │
                                   └──────────────────┘
```

- El proxy de Vite (`vite.config.js`) reenvía `/__local/visual-docs/*` a `http://127.0.0.1:4321/*`.
- El motor escucha solo en `127.0.0.1` (localhost).
- No hay CORS porque el proxy hace que todo sea same-origin.
- `API_BASE` en `visualDocsApi.js` es `'/__local/visual-docs'`.

### 4.2 Requisitos para producción (fuera de Vite)

Para ejecutar el motor fuera del entorno de desarrollo Vite, se necesitan los siguientes cambios:

#### A. Configuración de API_BASE

`API_BASE` en `src/services/visualDocsApi.js` está hardcodeado a `'/__local/visual-docs'`. Para producción, debe ser configurable:

- **Opción 1 (recomendada):** Usar variable de entorno `VITE_VISUAL_DOCS_API_URL` en tiempo de build:
  ```js
  export const API_BASE = import.meta.env.VITE_VISUAL_DOCS_API_URL || '/__local/visual-docs'
  ```
- **Opción 2:** Detectar si el proxy existe y fallback a URL directa del motor:
  ```js
  export const API_BASE = window.__VISUAL_DOCS_API_URL__ || '/__local/visual-docs'
  ```

#### B. CORS en el motor

Si la interfaz React se sirve desde un origen diferente al motor (ej. `https://app.example.com` vs `http://localhost:4321`), el motor debe enviar headers CORS:

```python
# En server.py, agregar a _send():
self.send_header("Access-Control-Allow-Origin", origin)  # o "*" para desarrollo
self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
self.send_header("Access-Control-Allow-Headers", "Content-Type, Range")
```

Y manejar preflight `OPTIONS` requests.

#### C. Empaquetado del motor

El motor requiere:
- Python 3.10+ con dependencias: `playwright`, `python-docx`, `jinja2`, `pillow` (verificar con `pip list`)
- Playwright con Chromium instalado: `playwright install chromium`
- ffmpeg en PATH (para conversión de video WebM → MP4)
- Acceso al filesystem para leer/escribir `procedures/` y `output/`

**Opciones de empaquetado:**
1. **Ejecutable standalone:** PyInstaller o Nuitka para crear un `.exe` que incluya Python + dependencias.
2. **Docker:** Contenedor con Python + Playwright + ffmpeg + motor. Montar volumen para `procedures/` y `output/`.
3. **Servicio del sistema:** Instalar Python como servicio (Windows Service o systemd) que ejecuta `server.py`.

#### D. Servir la interfaz React

La interfaz React se compila con `npm run build` (en la raíz del repo, que incluye la app). El `dist/` resultante se sirve con cualquier servidor estático (nginx, Vercel, etc.). Pero:

- El motor debe estar corriendo en un host accesible desde el navegador del usuario.
- Si el motor corre localmente (127.0.0.1), la interfaz debe apuntar a `http://127.0.0.1:4321`.
- Si el motor corre en un servidor remoto, debe tener autenticación (actualmente no tiene).

#### E. Rutas de archivos

El motor sirve archivos desde `output/` con rutas relativas (`/output/{procedure_id}/{file}`). Si el motor corre en un host diferente, las URLs de artefactos deben incluir el host del motor:

```python
# En procedure_state(), cambiar:
artifacts[key] = f"{MOTOR_BASE_URL}/output/{procedure_id}/{name}"
```

O manejarlo en el frontend concatenando `API_BASE` + ruta relativa (como ya hace `artifactUrl()`).

#### F. Seguridad en producción

El motor actual:
- Solo escucha en `127.0.0.1` (no accesible remotamente).
- No tiene autenticación.
- Valida IDs con regex y rutas con `safe_output_path`.

Para producción remota se necesita:
- Autenticación (token o sesión) en cada request.
- HTTPS.
- Rate limiting.
- Validación de origen (CORS restrictivo).

### 4.3 Resumen de cambios necesarios

| Cambio | Archivo | Prioridad |
|--------|---------|-----------|
| Hacer `API_BASE` configurable | `visualDocsApi.js` | Alta |
| Agregar CORS al motor | `server.py` | Alta (si motor remoto) |
| Empaquetar motor (PyInstaller/Docker) | `scripts/visual-docs/` | Media |
| Servir interfaz React desde build estático | `vite.config.js` (build) | Media |
| Agregar autenticación al motor | `server.py` | Alta (si motor remoto) |
| Configurar rutas de artefactos con host | `server.py` | Media |

### 4.4 Lo que NO cambia

- El motor (`runner.py`, `render.py`, `media.py`, `build.py`) permanece intacto.
- La interfaz React (componentes, vistas, estilos) permanece intacta.
- El contrato de API (`/api/state`, `/api/save`, `/api/run`, `/api/docx-preview`, `/output/*`) permanece intacto.
- El proxy de Vite sigue funcionando en desarrollo.

## 5. Funcionalidades pendientes (siguiente fase)

Registradas como pendientes, NO implementadas en esta fase:

1. **Añadir, editar, eliminar y reordenar pasos** desde la interfaz. Actualmente solo se editan los campos de pasos existentes (título, descripción, selector, valor, acción). Crear/eliminar/reordenar pasos requiere cambios en `save_procedure()` y en la UI de Flujos.

2. **Editar plantillas Jinja** desde la interfaz. Actualmente `TemplatesPage` es solo lectura. Editar `manual.html.j2` requiere un editor de código y validación de sintaxis Jinja.

3. **Soporte para rutas privadas** del Hub. Requiere `storageState` de Playwright (cookies/localStorage) para autenticarse en rutas protegidas. Actualmente `base_url` apunta a `http://127.0.0.1:4100` sin autenticación.

4. **Subtítulos SRT** para el video tutorial. Requiere generación de archivos `.srt` con timestamps sincronizados con los pasos del procedimiento.

## 6. Revisión con skill qaway-app-bootstrap

Se ejecutó el inventario de la skill `qaway-app-bootstrap` sobre la carpeta de la app.

**Resultado del inventario:**
- App: `16-Creador de Isntructivos` · Hub: `/hub/visual-docs` · Modo: `panel` · Archivos: 22
- Web (pública): 0 · Panel (interna): 7 módulos + 1 sin clasificar
- Frontera (scoped): sin contaminación detectada
- Slugs: 7 módulos, todos con slug propio, sin problemas
- Hallazgos: 0 (después de corregir 1 comentario con ruta hardcodeada)

**Nota:** Esta app es una herramienta de desarrollo local (dev-only) que se comunica con un motor Python. No usa Supabase, RLS, validaciones ni el carrito compartido del Hub. Las fases de la skill relacionadas con datos, RLS y seguridad de BD no aplican. Las fases de estructura y visual se verificaron: CSS scoped bajo `.qvd-app`, app con `lazy()`, sin selectores globales, sin contaminación.

**Desviación reportada:** El inventario marcó inicialmente 1 hallazgo (ruta `/hub/` hardcodeada en un comentario de `VisualDocsAppPage.jsx`). Se corrigió el comentario para no incluir la ruta literal. Resultado: 0 hallazgos.

## 7. Pruebas realizadas y resultados

| Prueba | Resultado |
|--------|-----------|
| `npm run typecheck` | exit 0, sin errores |
| Persistencia tras reinicio del motor | Procedimientos y artefactos persisten |
| Path traversal (9 rutas) | Todas 404 |
| Procedimiento sin pasos | Error claro, sin ejecución parcial |
| ID inválido (3 casos) | 400 con mensaje de validación |
| Procedimiento inexistente (2 casos) | 404 con mensaje descriptivo |
| Interrupción del motor | Requests fallan, motor se recupera al reiniciar |
| DOCX preview | 12 bloques, 5 imágenes |
| Range requests (MP4, PDF) | 206 con Content-Range |
| Proxy Vite (`:4100/__local/visual-docs`) | 200 |
| Motor directo (`:4321`) | 200 |
| Inventario qaway-app-bootstrap | 0 hallazgos |
| Biblioteca (`/hub/biblioteca`) | Sigue funcionando (200) |
| UI anterior del motor (`:4321/`) | Responde 200 |

## 8. Riesgos pendientes

1. **Motor sin autenticación:** Si se expone remotamente, cualquier persona puede ejecutar procedimientos. Requiere token/sesión.
2. **Playwright/Chromium:** Debe estar instalado en el host. No se incluye en el repo.
3. **ffmpeg:** Debe estar en PATH. Sin él, no se genera MP4.
4. **Build estático:** La interfaz compilada no puede hablar con el motor sin configuración de `API_BASE`.
5. **Rutas privadas:** El motor no soporta autenticación en las páginas que captura. Requiere `storageState`.
6. **Un solo motor por máquina:** El puerto 4321 es fijo. No soporta múltiples instancias.

## 9. Archivos modificados en esta revisión

- `src/pages/5-qaway-hub/16-Creador de Isntructivos/src/VisualDocsAppPage.jsx` — comentario corregido (ruta hardcodeada).
- `src/pages/5-qaway-hub/16-Creador de Isntructivos/docs/1-Integracion_React_motor/4-Revision_tecnica_final.md` — este documento.

No se modificaron otros archivos. El motor Python, la app de Biblioteca y otros módulos del Hub no se tocaron.
