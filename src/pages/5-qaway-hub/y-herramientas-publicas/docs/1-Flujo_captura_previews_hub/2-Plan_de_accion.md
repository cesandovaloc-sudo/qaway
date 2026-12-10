# 2. Plan de Acción — Flujo Permanente de Capturas

1. **Perfil persistente permanente:**
   - Cambiar `userDataDir` en `capture-previews.mjs` de `os.tmpdir()` a `path.join(os.homedir(), '.qaway-preview-profile')` (fuera del repo y fuera de carpetas temporales de Windows).
   - Cargar `userDataDir` por defecto en todas las ejecuciones (tanto con navegador visible como headless).
2. **Modo pausa manual (`--pause`):**
   - Abrir Chrome visible (`headless: false`) y pausar la ejecución hasta que el usuario presione `ENTER` en PowerShell tras iniciar sesión (marcando **"Recordarme"**) y ubicarse en la vista deseada.
   - Al continuar, forzar viewport `1440×900`, ocultar banners de cookies, chats flotantes, copilots y scrollbars (`hideFloatingNoise`), y guardar directamente en `.webp`.
3. **Captura actual:**
   - Capturar primero `/academy/app/cursos` → `public/assets/hub-previews/preview-academy.webp`.
   - Posteriormente capturar el resto de apps aprobadas del Hub y actualizar `HubPage.jsx` / `HubPanelPage.jsx`.
