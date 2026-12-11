# 1. Diagnóstico — Integración de `3.1-app_capturador` con `3-capturador-previews`

## Alcance
- **Origen de lógica actual:** `src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs`
- **Destino definitivo (carátula + lógica):** `src/pages/5-qaway-hub/y-herramientas-publicas/3.1-app_capturador/`
- **Regla de cierre:** al completar la integración y validación, `3-capturador-previews/` debe quedar retirado para que todo viva únicamente en `3.1-app_capturador/` sin duplicados.

## Estado actual observado en código
1. **Motor CLI funcional (`capture-previews.mjs`):**
   - Usa `puppeteer` + `sharp` (0 tokens LLM).
   - Perfil persistente en `path.join(os.homedir(), '.qaway-preview-profile')`.
   - Soporta `--route`, `--all`, `--out`, `--webp` (`quality: 86`), `--width`, `--height`, `--full` (`autoScrollPage`), `--auth` y `--pause`.
   - `hideFloatingNoise()` oculta banners de cookies, chats flotantes, scrollbars y protege `<aside>`, `<nav>` y contenedores `rect.height > vh * 0.5`.
2. **Carátula visual aislada (`3.1-app_capturador/`):**
   - `CapturadorPreviewsPage.jsx` + `CapturadorPreviewsPage.css` (CSS 100% scoped bajo `.cap-v1`, sin `<iframe>`, montada en `/hub/capturador-previews` vía `index.jsx`).
   - Actualmente todos los handlers (`runPreview`, `capture`, `exportFile`, `openHistory`, botones de sesión e `INITIAL_HISTORY`) son estados locales mock.
3. **Reglas del repositorio que deben respetarse:**
   - **No contaminar producción:** el puente Puppeteer + Sharp solo debe correr en desarrollo local (`vite dev` middleware / plugin de desarrollo), nunca en `vite build` ni empaquetarse dentro de `dist/`.
   - **Aislamiento de `3.1-app_capturador/`:** `index.jsx` es el único punto de entrada; `routesRegistry.js` excluye `3.1-app_capturador/**`.
   - **No usar `<iframe>`:** el visualizador trabaja exclusivamente con imágenes/canvas generados por el motor local.
