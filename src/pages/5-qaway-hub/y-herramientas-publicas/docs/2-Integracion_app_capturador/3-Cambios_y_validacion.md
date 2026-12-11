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
- **Estado:** Pendiente
- **Archivos tocados:**
- **Validación (`npm run typecheck` + prueba en `/hub/capturador-previews`):**

## Parte 3 — Retiro de `3-capturador-previews/` y limpieza
- **Estado:** Pendiente
- **Validación final:**
