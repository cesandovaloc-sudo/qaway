import App from './app/App.jsx'
import './styles.css'

/**
 * Punto de entrada de Qaway Visual Docs dentro del Hub.
 *
 * Ruta: montada en AppRouter.jsx como lazy, fuera del Layout (ver router).
 * Todo el CSS vive bajo `.qvd-app`; el estado viene del motor local a través
 * del puente `/__local/visual-docs`.
 */
export default function VisualDocsAppPage() {
  return <App />
}
