# 4. Lecciones Aprendidas y Reglas para Capturas del Hub

Registro obligatorio de errores cometidos durante esta iteración para no repetirlos en ninguna captura futura.

## Errores cometidos y su corrección definitiva

| # | Error cometido | Impacto | Corrección aplicada / Regla obligatoria |
| :--- | :--- | :--- | :--- |
| 1 | **Poner al usuario a ejecutar capturas manuales** en lugar de lanzar Vite + `capture-previews.mjs` directamente. | Iteraciones innecesarias y pérdida de tiempo. | Cuando la sesión ya existe en `~/.qaway-preview-profile`, el agente **ejecuta directamente** la captura en local (`Start-Process npm.cmd run dev` + `capture-previews.mjs` + `Stop-Process`). |
| 2 | **Capturar la ruta pública (`/academy/app/cursos`) en lugar del panel interno (`/academy/app/panel`).** | La portada no coincidía con el estándar visual del Hub (`preview-agentes.webp`: dashboard autenticado + sidebar oscuro). | Toda portada de app SaaS del Hub debe capturarse en su **vista de panel/dashboard interno con sidebar visible**, nunca en su landing pública. |
| 3 | **Bug en `hideFloatingNoise()` de `capture-previews.mjs`:** `isBottomCorner` ocultaba cualquier elemento `fixed` que tocara la esquina inferior izquierda sin filtrar tamaño ni etiqueta. | Ocultó por completo `<aside class="acad-sidebar">` en Academy. | En `hideFloatingNoise()`, ignorar `<aside>`, `<nav>` y cualquier elemento con `rect.height > vh * 0.5`. Solo ocultar widgets flotantes pequeños (`rect.height < 260 && rect.width < 420`). |
| 4 | **No validar el `.webp` generado antes de responder** en la primera entrega. | Se entregó una captura sin sidebar o de la vista equivocada. | **Obligatorio:** abrir el `.webp` resultante con `read_file` y comprobar visualmente: (a) sidebar visible, (b) datos cargados, (c) sin cookies ni flotantes, antes de dar por cerrada la captura. |
| 5 | **Perfil de sesión en `%TEMP%` (`os.tmpdir()`) cargado solo con `--auth`.** | La sesión se perdía entre ejecuciones o si no se pasaba `--auth`. | `userDataDir` fijado permanentemente en `~/.qaway-preview-profile` y cargado siempre en todas las capturas. |
| 6 | **`--auth` cerraba Chrome si la ruta no contenía `/login` en la URL.** | Imposibilitaba loguearse manualmente cuando la ruta era pública o redirigía distinto. | Agregado `--pause` (`waitForEnter`) para sesiones manuales; marcar siempre **"Recordarme"** al loguear para persistir en `localStorage`. |

## Checklist rápido antes de entregar cualquier portada nueva
1. Confirmar la ruta interna del panel/dashboard (ej. `/academy/app/panel`, `/hub/agentes`).
2. Capturar en `.webp` (`1440×900`) con `capture-previews.mjs`.
3. Inspeccionar el `.webp` generado y verificar: **sidebar visible + datos reales + cero cookies/flotantes**.
4. Actualizar `HUB_APPS` y las vistas del Hub (`HubPage.jsx`, `HubPanelPage.jsx`, `HubV2Page.jsx`) + `npm run typecheck`.
