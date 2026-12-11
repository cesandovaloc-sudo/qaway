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
3. **Sin dependencias del exterior**: la página solo usa `react`, `react-dom`
   y `lucide-react` (ya presentes en la web). No importa componentes, estilos
   ni servicios de otras páginas.
4. **Excluida del escáner de rutas**: `src/config/routesRegistry.js` ignora
   `3.1-app_capturador/**`, así el auto-detectado no genera tarjetas ni la
   empaqueta por su cuenta.

## Estado actual

Los botones de captura, autenticación, limpieza, optimización y guardado son
estados demostrativos (mock). La integración real con backend/Puppeteer queda
como punto de extensión.
