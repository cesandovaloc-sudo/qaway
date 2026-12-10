# 3. Cambios y Validación — Flujo Permanente de Capturas

## Cambios aplicados
1. **[capture-previews.mjs](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs):**
   - `userDataDir` movido a `path.join(os.homedir(), '.qaway-preview-profile')` y habilitado en todas las ejecuciones.
   - Agregado flag `--pause` con `waitForEnter()` para evitar cierres automáticos durante login o navegación manual.
   - Lista `HUB_APPS` actualizada a `.webp` con las apps aprobadas: `agentes`, `agenda`, `crm`, `inventario`, `gestor-proyectos`, `blog-editor`, `creative-studio`, `rag`, `clinica` y `academy`.
2. **[HubPage.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/5-qaway-hub/HubPage.jsx), [HubPanelPage.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/5-qaway-hub/0-panel/HubPanelPage.jsx) y [HubV2Page.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/14-web-v2/hub/HubV2Page.jsx):**
   - Retiradas las entradas `/hub/notificaciones`, `/hub/biblioteca` y el duplicado `/hub/creador-contenido`.
   - Mantenido únicamente `/hub/creative-studio` como entrada de creación.
   - Agregadas `/hub/rag` y `/hub/clinica`.
   - En `HubV2Page.jsx` (`/v2/hub`), actualizada la portada de Academy a `/assets/hub-previews/preview-academy.webp` (manteniendo los previews actuales en las demás apps hasta capturar sus portadas).

## Validación
- `node --check src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs` → **OK (exit 0)**.
- `npm run typecheck` (`tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.crm.json`) → **OK (exit 0)**.

## Flujo operativo paso a paso (0 tokens LLM)
1. **Terminal 1 (servidor local en puerto 4100):**
   ```powershell
   npm run dev
   ```
2. **Terminal 2 (primera vez o cuando quieras renovar sesión, marcando "Recordarme"):**
   ```powershell
   node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --route /academy/app/cursos --out preview-academy.webp --webp --pause
   ```
3. **Capturar todas las portadas del Hub en lote (headless, 0 tokens):**
   ```powershell
   node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --all --webp
   ```
