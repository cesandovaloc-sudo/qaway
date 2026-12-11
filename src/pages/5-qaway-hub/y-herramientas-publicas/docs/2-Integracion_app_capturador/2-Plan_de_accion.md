# 2. Plan de Acción (Por Partes) — Integración Real en `3.1-app_capturador`

Ejecutar estrictamente **por partes**, validando cada etapa antes de pasar a la siguiente.

---

## Parte 1 — Motor compartido y endpoints locales en `dev` (sin UI todavía)
1. Mover la lógica reutilizable de `3-capturador-previews/capture-previews.mjs` a `3.1-app_capturador/server/capturadorEngine.mjs` (exportando funciones puras: `getSessionStatus`, `launchLoginSession`, `clearSession`, `capturePreview`, `listHistory`, `savePreviewAsset`, manteniendo también soporte CLI).
2. Exponer endpoints locales **únicamente en desarrollo (`configureServer` en `vite.config.js` o plugin Vite dev-only)** bajo `/__local/capturador/*`:
   - `GET /__local/capturador/session` → verifica existencia de `~/.qaway-preview-profile`.
   - `POST /__local/capturador/session/login` → abre Chrome visible con `userDataDir = ~/.qaway-preview-profile` para iniciar/renovar login con "Recordarme".
   - `DELETE /__local/capturador/session` → elimina `~/.qaway-preview-profile`.
   - `POST /__local/capturador/capture` → recibe `{ url, width, height, fullPage, hideCookies, hideChats, hideScroll, autoScroll, format, quality, filename, saveToDisk, destination }`, ejecuta Puppeteer + Sharp y devuelve `{ ok, dataUrl, filePath, sizeBytes, width, height, redirectedToLogin, durationMs }`.
   - `GET /__local/capturador/history` → lista las capturas reales en `public/assets/hub-previews/`.
3. **Validación Parte 1:** probar con `node --check` y verificar que `vite.config.js` solo registre el middleware en `serve` (`configureServer`), sin afectar `build`.

---

## Parte 2 — Conectar `CapturadorPreviewsPage.jsx` a los endpoints reales
1. Reemplazar los mocks en `3.1-app_capturador/CapturadorPreviewsPage.jsx` (sin alterar el diseño visual `.cap-v1` ni agregar `<iframe>`):
   - Al montar: consultar `GET /__local/capturador/session` y `GET /__local/capturador/history`.
   - Botones `Iniciar / Renovar Login` y `Eliminar sesión` → conectados a `POST /session/login` y `DELETE /session`.
   - `runPreview` ("Buscar y Previsualizar") → llama a `/capture` con `saveToDisk: false` para mostrar la vista real en la pestaña **Selector / Encuadre** (reemplazando `PreviewSite` mock cuando haya captura real).
   - `capture` ("Capturar y Optimizar") → llama a `/capture` con las opciones reales (`preset`, `customWidth`, `customHeight`, `fullPage`, `showCookies`, `hideChats`, `hideScroll`, `autoScroll`, `format`, `quality`, `filename`) y muestra la imagen real en **Revisión Final** con peso real en KB, dimensiones reales y alertas si cayó en `/login`.
   - `exportFile` ("Guardar en public/assets/hub-previews/" y "Descargar") → guarda en disco o descarga el archivo real.
2. **Validación Parte 2:** `npm run typecheck` sin errores y prueba real desde `/hub/capturador-previews`.

---

## Parte 3 — Retiro de `3-capturador-previews/` y cierre documental
1. Verificar que nada en el repo importe desde `3-capturador-previews/`.
2. Eliminar `src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/` para evitar duplicados (todo vive en `3.1-app_capturador/`).
3. Actualizar `src/pages/5-qaway-hub/y-herramientas-publicas/README.md` y documentar resultados finales en `3-Cambios_y_validacion.md`.
4. **Validación final:** `npm run typecheck` + prueba de captura real verificada.
