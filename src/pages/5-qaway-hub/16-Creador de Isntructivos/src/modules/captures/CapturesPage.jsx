import { useEffect, useState } from 'react'
import { ArrowUpRight, Camera, ChevronRight, Download } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { artifactUrl, formatBytes, formatDate } from '../../services/visualDocsApi'
import { EngineOffline } from '../../shared/components/StatusPill'

export default function CapturesPage() {
  const { procedures, online, error, refresh, loading } = useEngine()
  const [selectedId, setSelectedId] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (!selectedId && procedures.length) setSelectedId(procedures[0].procedure.id)
  }, [procedures, selectedId])

  useEffect(() => { setActiveIndex(0) }, [selectedId])

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  const selected = procedures.find((entry) => entry.procedure.id === selectedId) || procedures[0]
  const captures = selected?.captures || []
  const withImage = captures.filter((item) => item.url)
  const current = captures[Math.min(activeIndex, Math.max(captures.length - 1, 0))]

  return (
    <div className="qvd-capture-layout">
      <section className="qvd-panel qvd-capture-list">
        <div className="qvd-panel-head">
          <div><h2>Capturas</h2><p className="qvd-muted">PNG reales del último recorrido.</p></div>
          <span className="qvd-count">{withImage.length}/{captures.length}</span>
        </div>
        <label className="qvd-field qvd-field-block">
          <span>Procedimiento</span>
          <select value={selected?.procedure.id || ''} onChange={(event) => setSelectedId(event.target.value)}>
            {procedures.map((entry) => (
              <option key={entry.procedure.id} value={entry.procedure.id}>{entry.procedure.name}</option>
            ))}
          </select>
        </label>
        <div className="qvd-capture-thumbs">
          {captures.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={`qvd-capture-thumb ${activeIndex === index ? 'active' : ''}`}
              onClick={() => setActiveIndex(index)}
            >
              {item.url ? <img src={artifactUrl(item.url)} alt={`Paso ${item.id}`} /> : <span className="qvd-capture-thumb-empty"><Camera size={18} /></span>}
              <span>{item.id}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="qvd-panel qvd-capture-viewer">
        <div className="qvd-panel-head">
          <div>
            <h2>{current ? `${current.id}. ${current.title}` : 'Sin capturas'}</h2>
            <p className="qvd-muted">{current?.captured_at ? `${formatDate(current.captured_at)} · ${current.status || ''}` : 'Ejecuta el procedimiento para capturar.'}</p>
          </div>
          <div className="qvd-preview-controls">
            <button type="button" onClick={() => setActiveIndex(Math.max(0, activeIndex - 1))} disabled={activeIndex === 0}><ChevronRight className="qvd-prev-icon" size={16} /></button>
            <span>{captures.length ? activeIndex + 1 : 0} de {captures.length}</span>
            <button type="button" onClick={() => setActiveIndex(Math.min(captures.length - 1, activeIndex + 1))} disabled={activeIndex >= captures.length - 1}><ChevronRight size={16} /></button>
          </div>
        </div>

        {current?.url ? (
          <a className="qvd-capture-full" href={artifactUrl(current.url)} target="_blank" rel="noreferrer" title="Abrir captura completa">
            <img src={artifactUrl(current.url)} alt={`Captura del paso ${current.id}`} />
          </a>
        ) : (
          <div className="qvd-capture-empty qvd-capture-empty-large">
            <Camera size={26} />
            <span>Sin captura para este paso.</span>
          </div>
        )}

        <div className="qvd-capture-foot">
          <p>{current?.description || ''}</p>
          <div className="qvd-capture-actions">
            {current?.files && <span className="qvd-muted">{formatBytes(current.files.bytes)}</span>}
            {current?.url && <a className="qvd-text-button" href={artifactUrl(current.url)} target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> Abrir</a>}
            {current?.url && <a className="qvd-text-button" href={artifactUrl(current.url)} download><Download size={14} /> Descargar</a>}
          </div>
        </div>
      </section>
    </div>
  )
}
