/**
 * Punto de entrada scoped del Capturador de Previews.
 *
 * Aislamiento:
 * - Todo el CSS vive en `CapturadorPreviewsPage.css` bajo el prefijo `.cap-v1`.
 * - Este archivo es lo único que el router exterior importa; el resto de la
 *   carpeta es interno y no debe ser referenciado desde fuera.
 * - Ruta: /hub/capturador-previews (montada fuera del Layout de marca).
 */
export { default } from './CapturadorPreviewsPage.jsx';
