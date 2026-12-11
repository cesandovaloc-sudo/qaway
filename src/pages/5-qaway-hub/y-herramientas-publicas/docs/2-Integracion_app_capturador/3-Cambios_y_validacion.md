# 3. Cambios y Validación — Integración `3.1-app_capturador`

> Documento de registro progresivo. El agente integrador debe completar cada sección conforme termine y valide cada parte.

## Parte 1 — Motor y endpoints dev (`/__local/capturador/*`)
- **Estado:** Completada y validada (2026-12-11)
- **Archivos tocados:**
  - `3.1-app_capturador/server/capturadorEngine.mjs` (nuevo): motor único con `getSessionStatus`, `launchLoginSession`, `clearSession`, `capturePreview`, `listHistory`, `savePreviewAsset`, `shutdownEngine` + soporte CLI (`--all`, `--route`, `--out`, `--webp`, `--full`, `--auth`, `--pause`).
  - `3.1-app_capturador/server/viteCapturadorPlugin.mjs` (nuevo): plugin `apply: 'serve'` que monta `/__local/capturador/*` en `configureServer`. El motor se importa en runtime (ruta absoluta), por lo que `build` nunca carga Puppeteer/Sharp.
  - `vite.config.js`: registra `qawayCapturadorDevPlugin()` dentro de `plugins`.
- **Reglas respetadas:** perfil persistente en `~/.qaway-preview-profile`; `hideFloatingNoise` protege `<aside>`, `<nav>`, sus descendientes y `rect.height > vh * 0.5`; destinos de guardado restringidos (`public/assets/hub-previews/`, `public/assets/previews/`, `Descargas`) con saneamiento de nombre y bloqueo de path traversal.
- **Validación:**
  - `node --check` en ambos `.mjs` → exit 0.
  - Import real del motor: `getSessionStatus()` → `active: true`; `listHistory()` → 13 archivos con dimensiones y peso reales.
  - Servidor de prueba en 4199 (Vite dev, PORT=4199):
    - `GET /__local/capturador/session` → 200 con `profilePath` y `hasCookies: true`.
    - `GET /__local/capturador/history` → 200 con 13 items.
    - `POST /__local/capturador/capture` (`/hub`, 1200×800, WebP q80) → 200; `1200×800`, `48 994 bytes`, `redirectedToLogin: false`, `durationMs: 11 192`; imagen WebP verificada con Sharp (contenido no vacío: stdev 115/80/32).
    - `POST /__local/capturador/save` → 200, archivo escrito en `Descargas` y eliminado tras la prueba.
    - Endpoint desconocido → 404 JSON (no cae al fallback HTML de la SPA).
  - El dev server de 4100 recargó la configuración y responde los endpoints (`active: true`).
  - `vite build` no se ejecutó (prohibido). El middleware vive solo en `configureServer` y el plugin declara `apply: 'serve'`.

## Parte 2 — Conexión UI (`CapturadorPreviewsPage.jsx`)
- **Estado:** Completada y validada (2026-12-11)
- **Archivos tocados:**
  - `3.1-app_capturador/CapturadorPreviewsPage.jsx`: la UI dejó de usar mocks y ahora consume el motor real.
    - `apiRequest()` + `API_BASE = "/__local/capturador"` con mensajes claros si el motor no está disponible (fuera de `npm run dev`).
    - Al montar: `GET /session` + `GET /history` reales (badge de sesión, "Actualizada hace X", historial real).
    - `Iniciar / Renovar Login` → `POST /session/login`; `Eliminar sesión` → `DELETE /session`.
    - `Buscar y Previsualizar` y `Capturar y Optimizar` → `POST /capture` (WebP real, dimensiones y peso reales).
    - `Guardar y Exportar` → `POST /save` (dataUrl real al destino elegido) y refresco de historial.
    - `Descargar` → descarga local del dataUrl capturado, sin tocar el servidor.
    - `Historial`: miniaturas reales (`<img>`), peso/dimensiones reales y apertura en "Revisión Final".
    - Metadatos reales: peso, dimensiones y ahorro calculado desde `sourceSizeBytes` que ahora devuelve el motor.
    - Aviso de `/login` con checklist en estado `is-warn` si la captura cae en el login.
  - `3.1-app_capturador/server/capturadorEngine.mjs`: añadido `sourceSizeBytes` (peso del PNG previo a WebP) al resultado de `capturePreview`.
  - `3.1-app_capturador/CapturadorPreviewsPage.css`: clases nuevas bajo `.cap-v1` (`.cap-real-preview`, `.cap-real-shot`, `.cap-review-alert`, `.checklist .is-warn`, `.cap-history-thumb img`).
- **Validación (`npm run typecheck` + prueba en `/hub/capturador-previews`):**
  - `npm run typecheck` → exit 0.
  - Transformación Vite del JSX en dev → HTTP 200 (sin errores de sintaxis).
  - DOM renderizado en `http://localhost:4100/hub/capturador-previews`: `cap-topbar`/`cap-footer` presentes, "Sesión activa", "Historial reciente", `/assets/hub-previews/`; sin `qm-navbar`, `site-header`, "Algo salió mal", "Minified React error" ni `<iframe>`.
  - E2E real con Puppeteer sobre la UI (clicks reales en la página, no llamadas directas):
    - Montaje: sesión activa + historial real (13 assets).
    - `Capturar y Optimizar`: `POST /capture` → 200; captura WebP 1440 × 900, 65 KB, ahorro ≈ 82 % mostrado en "Revisión Final", sin alerta de `/login`.
    - `Buscar y Previsualizar`: imagen real (`data:image/webp;base64,…`) en el selector.
    - `Guardar y Exportar`: archivo real `public/assets/hub-previews/__e2e-ui.webp` creado; historial refrescado a 14; archivo de prueba eliminado después.
    - Historial: miniaturas reales (`/assets/hub-previews/...`), 3 ítems visibles y apertura en Revisión Final con nombre y URL correctos.
    - `pageerror` y `console.error`: 0.
  - `vite build` no se ejecutó (prohibido).

## Parte 3 — Retiro de `3-capturador-previews/` y limpieza
- **Estado:** Completada y validada (2026-12-11)
- **Archivos tocados:**
  - Retirada completa de `src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/` (`capture-previews.mjs` y `README.md`) con `git rm -r`.
  - `3.1-app_capturador/README.md`: documentado el motor real (`server/capturadorEngine.mjs`), el plugin dev-only, los endpoints `/__local/capturador/*`, destinos permitidos y reglas del motor (perfil persistente, protección de `<aside>/<nav>` y contenedores altos, `sharp.cache({ files: 0 })`).
  - `y-herramientas-publicas/README.md`: agregada `3.1-app_capturador/` a la tabla de contenido (entrada `index.jsx`, ruta `/hub/capturador-previews`, activa solo en dev).
- **Validación final:**
  - `git grep "3-capturador-previews"` y `git grep "capture-previews"` en código/config (excluyendo docs históricos) → 0 referencias. Nada importa la carpeta retirada.
  - Carpeta `3-capturador-previews/` ya no existe; todo vive únicamente en `3.1-app_capturador/`.
  - `npm run typecheck` → exit 0.
  - Ruta viva en 4100: `GET /hub/capturador-previews` → 200.
  - CLI del motor (soporte histórico conservado): `node .../capturadorEngine.mjs --route /hub --out <temp>.webp --webp --width 1200 --height 800` → exit 0; WebP real 1200 × 800, 58 252 bytes, contenido no vacío (Sharp stdev 115/81/32); archivo temporal eliminado.
  - E2E de UI ya validado en la Parte 2 (captura, preview, guardado con refresco de historial, apertura desde historial, 0 errores de consola/página).
  - `vite build` no se ejecutó (prohibido).
