import { Activity, Server, ShieldCheck } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { API_BASE, formatDate } from '../../services/visualDocsApi'
import { EngineOffline } from '../../shared/components/StatusPill'

const PENDING = [
  'Añadir y eliminar pasos desde la interfaz.',
  'Editar la plantilla Jinja desde la interfaz.',
  'Documentar rutas privadas del Hub (requiere storageState).',
  'Subtítulos SRT para los videos.',
]

export default function SettingsPage() {
  const { engine, templates, procedures, online, error, refresh, loading, state } = useEngine()

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  const engines = [
    { name: 'Playwright', description: 'Navegación, interacción, captura y grabación.', state: 'Usado en cada ejecución' },
    { name: 'FFmpeg', description: 'Convierte la grabación WEBM a MP4.', state: engine?.ffmpeg ? 'Disponible' : 'No encontrado' },
    { name: `Python ${engine?.python || ''}`.trim(), description: 'Ejecuta el motor y genera documentos.', state: 'Conectado' },
    { name: 'Jinja2 / python-docx', description: 'Plantillas HTML y documentos editables.', state: `${templates.length} plantilla(s)` },
  ]

  return (
    <div className="qvd-settings-layout">
      <section className="qvd-panel">
        <div className="qvd-panel-head">
          <div><h2>Motores locales</h2><p className="qvd-muted">Estado real reportado por el servidor local.</p></div>
          <span className="qvd-status success">Conectado</span>
        </div>
        {engines.map((item) => (
          <div className="qvd-engine-setting" key={item.name}>
            <div className="qvd-engine-setting-icon"><Activity size={19} /></div>
            <div><strong>{item.name}</strong><small>{item.description}</small></div>
            <span className="qvd-status success">{item.state}</span>
          </div>
        ))}
      </section>

      <section className="qvd-panel">
        <div className="qvd-panel-head">
          <div><h2>Conexión y rutas</h2><p className="qvd-muted">Las rutas las resuelve el servidor, no el navegador.</p></div>
          <Server size={19} className="format-html" />
        </div>
        <div className="qvd-setting-row"><span>Puente de desarrollo</span><strong>{API_BASE}</strong></div>
        <div className="qvd-setting-row"><span>Servidor del motor</span><strong>http://127.0.0.1:4321</strong></div>
        <div className="qvd-setting-row"><span>Salida</span><strong>{engine?.output_dir || 'output'}/&lt;procedimiento&gt;</strong></div>
        <div className="qvd-setting-row"><span>Procedimientos</span><strong>{procedures.length}</strong></div>
        <div className="qvd-setting-row"><span>Última lectura</span><strong>{formatDate(engine?.checked_at || state?.engine?.checked_at)}</strong></div>
        <p className="qvd-footnote qvd-footnote-left">
          Para usar la aplicación, enciende el motor con `python scripts/visual-docs/server.py`. El servidor escucha solo en 127.0.0.1.
        </p>
      </section>

      <section className="qvd-panel">
        <div className="qvd-panel-head">
          <div><h2>Alcance y seguridad</h2><p className="qvd-muted">La interfaz no ejecuta comandos del sistema.</p></div>
          <ShieldCheck size={19} className="format-html" />
        </div>
        <div className="qvd-setting-row"><span>Operaciones permitidas</span><strong>Leer estado, guardar texto y ejecutar un id validado</strong></div>
        <div className="qvd-setting-row"><span>Comandos arbitrarios</span><strong>No permitidos</strong></div>
        <div className="qvd-setting-row"><span>Acceso de red</span><strong>Solo 127.0.0.1</strong></div>
        <div className="qvd-setting-row"><span>Persistencia</span><strong>Archivos JSON en `procedures/`</strong></div>
      </section>

      <section className="qvd-panel">
        <div className="qvd-panel-head">
          <div><h2>Pendientes de esta integración</h2><p className="qvd-muted">Se muestran como pendientes, sin simular resultados.</p></div>
        </div>
        {PENDING.map((item) => (
          <div className="qvd-setting-row" key={item}><span>{item}</span><span className="qvd-status warning">Pendiente</span></div>
        ))}
      </section>
    </div>
  )
}
