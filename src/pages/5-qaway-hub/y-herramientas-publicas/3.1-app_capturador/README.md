# Capturador de Previews & WebP Studio — app local scoped

Herramienta de captura/edición de previews del Hub. Vive **aislada** en esta carpeta.

## Cómo se abre

- Ruta: **http://localhost:4100/hub/capturador-previews**
- Montada en `src/router/AppRouter.jsx` **fuera del `<Layout />`** de marca
  (sin navbar/footer del sitio, igual que Biblioteca o CRM).
- El router exterior solo importa `index.jsx`; no conoce los internos.

## Reglas de aislamiento

1. **CSS 100 % scoped**: todos los selectores de `CapturadorPreviewsPage.css`
   viven bajo `.cap-v1`. No agregar selectores globales (`body`, `*`, `:root`,
   clases sin prefijo) porque afectarían al resto de la web.
2. **Sin imports hacia afuera**: nada fuera de esta carpeta debe importar
   `CapturadorPreviewsPage.jsx` directamente; el único punto de entrada es
   `index.jsx`.
3. **Sin dependencias del exterior**: la página solo usa `react`, `react-dom`,
   `lucide-react` y la API local `/__local/capturador/*`. No importa
   componentes, estilos ni servicios de otras páginas.
4. **Excluida del escáner de rutas**: `src/config/routesRegistry.js` ignora
   `3.1-app_capturador/**`, así el auto-detectado no genera tarjetas ni la
   empaqueta por su cuenta.
5. **Prohibido `<iframe>`**: la vista previa real se muestra con `<img>` sobre
   el dataUrl devuelto por el motor.

## Motor real (Puppeteer + Sharp)

La lógica de captura y optimización vive **únicamente** en esta carpeta:

- `server/capturadorEngine.mjs`: motor puro con `getSessionStatus`,
  `launchLoginSession`, `clearSession`, `capturePreview`, `listHistory`,
  `savePreviewAsset` y `shutdownEngine`. Mantiene soporte CLI:
  ```bash
  node src/pages/5-qaway-hub/y-herramientas-publicas/3.1-app_capturador/server/capturadorEngine.mjs --all
  node .../capturadorEngine.mjs --route /academy/app/panel --out preview-academy.webp --webp
  ```
- `server/viteCapturadorPlugin.mjs`: plugin Vite **solo dev** (`apply: 'serve'`)
  que monta `/__local/capturador/*` en `configureServer`. El motor se importa en
  runtime con ruta absoluta, así que `vite build` nunca carga Puppeteer/Sharp ni
  publica estos endpoints en `dist/`.

### Endpoints (solo con `npm run dev`)

| Método | Ruta | Función |
| :--- | :--- | :--- |
| `GET` | `/__local/capturador/session` | Estado del perfil `~/.qaway-preview-profile` |
| `POST` | `/__local/capturador/session/login` | Abre Chrome visible para login/renovación |
| `DELETE` | `/__local/capturador/session` | Elimina el perfil persistente |
| `POST` | `/__local/capturador/capture` | Captura + optimización WebP (sin guardar) |
| `POST` | `/__local/capturador/save` | Guarda un dataUrl en un destino permitido |
| `GET` | `/__local/capturador/history` | Lista capturas reales con peso y dimensiones |

### Destinos permitidos

`public/assets/hub-previews/`, `public/assets/previews/` y `Descargas`
(`~/Downloads`). Cualquier otro destino cae al valor por defecto; el nombre se
sanea y se bloquea path traversal.

### Reglas del motor

- Perfil persistente siempre en `path.join(os.homedir(), '.qaway-preview-profile')`.
- `hideFloatingNoise()` protege `<aside>`, `<nav>`, sus descendientes y
  contenedores altos (`rect.height > vh * 0.5`) antes de ocultar ruido.
- `sharp.cache({ files: 0 })` para liberar handles en Windows y no bloquear
  los `.webp` recién escritos.

## Flujo

1. `Iniciar / Renovar Login` → Chrome visible con el perfil persistente.
2. `Buscar y Previsualizar` / `Capturar y Optimizar` → captura real WebP.
3. `Guardar y Exportar` → escribe en el destino elegido y refresca historial.
4. `Descargar` → guarda el dataUrl en el equipo del usuario.
