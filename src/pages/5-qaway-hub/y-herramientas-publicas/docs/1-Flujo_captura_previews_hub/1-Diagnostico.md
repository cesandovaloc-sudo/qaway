# 1. Diagnóstico — Flujo de Captura de Previews del Hub

## Alcance
- **Nivel App / Herramienta local:** `src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs`.
- **No afecta** base de datos compartida ni código de producción (`public/assets/hub-previews/` son activos estáticos).

## Hallazgos
1. **Pérdida de sesión al cerrar el navegador:**
   - En `src/pages/auth/LoginPage.jsx` (`persistSession`), si no se marca **"Recordarme"**, el token se guarda solo en `sessionStorage`, el cual se destruye al ejecutar `browser.close()`.
   - `capture-previews.mjs` guardaba el perfil en `os.tmpdir()` (`%TEMP%\qaway-preview-profile`) y solo lo cargaba cuando se pasaba `--auth`.
2. **Cierre prematuro durante login:**
   - `--auth` solo esperaba si `page.url().includes('/login')` era verdadero inmediatamente después de `page.goto(...)`. Si la ruta redirigía después o requería interacción manual, el script capturaba y cerraba en ~1.6 s.
3. **Consumo de tokens:**
   - Al usar Puppeteer + Sharp en local (`1440×900`, `quality: 86`), la captura y conversión a `.webp` consumen **0 tokens LLM**.
