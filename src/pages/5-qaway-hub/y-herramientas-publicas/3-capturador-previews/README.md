# Capturador de Previews del Hub (`3-capturador-previews`)

Herramienta local basada en `puppeteer` + `sharp` (**0 consumo de tokens LLM**).  
Oculta automáticamente banners de cookies, chats flotantes, asistentes y modales antes de capturar la pantalla (`1440×900`).

## Comandos

```powershell
# Capturar todas las portadas del Hub en PNG
node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --all

# Capturar una ruta puntual optimizada directamente a WebP
node src/pages/5-qaway-hub/y-herramientas-publicas/3-capturador-previews/capture-previews.mjs --route /academy/app/cursos --out preview-academy.webp --webp
```
