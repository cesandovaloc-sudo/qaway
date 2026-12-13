import { BookOpen, Clapperboard, Workflow } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { formatBytes, formatDate } from '../../services/visualDocsApi'
import { EngineOffline } from '../../shared/components/StatusPill'

const DOCUMENT_TYPES = [
  { name: 'Manual de usuario', description: 'HTML, PDF y DOCX con portada, pasos y capturas. Se genera con la plantilla Jinja activa.', icon: BookOpen },
  { name: 'Procedimiento operativo', description: 'Mismo contenido del manual, ordenado como instructivo breve.', icon: Workflow },
  { name: 'Tutorial en video', description: 'MP4 del recorrido real con cursor y resaltado, convertido con FFmpeg.', icon: Clapperboard },
]

export default function TemplatesPage() {
  const { templates, online, error, refresh, loading } = useEngine()

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  return (
    <div className="qvd-manuals-stack">
      <section className="qvd-panel qvd-module-panel">
        <div className="qvd-panel-head">
          <div><h2>Plantilla activa</h2><p className="qvd-muted">Se lee del directorio `templates/` del motor. La edición queda pendiente.</p></div>
          <span className="qvd-count">{templates.length}</span>
        </div>
        <div className="qvd-template-list">
          {templates.length === 0 && <p className="qvd-footnote qvd-footnote-left">El motor no reporta plantillas.</p>}
          {templates.map((template) => (
            <div className="qvd-setting-row" key={template.name}>
              <span>{template.name}</span>
              <strong>{formatBytes(template.files.bytes)} · {formatDate(template.files.modified)}</strong>
            </div>
          ))}
        </div>
        <div className="qvd-template-vars">
          <strong>Variables que recibe la plantilla</strong>
          <code>procedure</code>
          <code>steps</code>
          <code>generated_at</code>
        </div>
        <p className="qvd-footnote qvd-footnote-left">
          La plantilla no se puede editar desde la interfaz. Para cambiarla, edita el archivo en `scripts/visual-docs/templates/`.
        </p>
      </section>

      <div className="qvd-template-grid">
        {DOCUMENT_TYPES.map((type) => (
          <section className="qvd-panel qvd-template-card" key={type.name}>
            <div className="qvd-template-icon"><type.icon size={22} /></div>
            <h2>{type.name}</h2>
            <p>{type.description}</p>
            <span className="qvd-status neutral">Generado por el motor</span>
          </section>
        ))}
      </div>
    </div>
  )
}
