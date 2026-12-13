import { useEffect, useState } from 'react'
import { Clapperboard, Download } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { artifactUrl, formatBytes, formatDate } from '../../services/visualDocsApi'
import { EngineOffline } from '../../shared/components/StatusPill'

export default function VideosPage() {
  const { procedures, online, error, refresh, loading } = useEngine()
  const [selectedId, setSelectedId] = useState('')

  useEffect(() => {
    if (!selectedId && procedures.length) setSelectedId(procedures[0].procedure.id)
  }, [procedures, selectedId])

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  const withVideo = procedures.filter((entry) => entry.artifacts?.mp4)
  const selected = procedures.find((entry) => entry.procedure.id === selectedId) || withVideo[0] || procedures[0]
  const url = artifactUrl(selected?.artifacts?.mp4)
  const meta = selected?.files?.mp4
  const manifest = selected?.manifest?.last_run

  return (
    <div className="qvd-manuals-stack">
      <section className="qvd-panel qvd-video-panel">
        <div className="qvd-panel-head">
          <div>
            <h2>Tutorial del procedimiento</h2>
            <p className="qvd-muted">Grabación real del recorrido, convertida a MP4 con FFmpeg.</p>
          </div>
          <label className="qvd-field qvd-field-inline">
            <span>Procedimiento</span>
            <select value={selected?.procedure.id || ''} onChange={(event) => setSelectedId(event.target.value)}>
              {procedures.map((entry) => (
                <option key={entry.procedure.id} value={entry.procedure.id}>{entry.procedure.name}</option>
              ))}
            </select>
          </label>
        </div>

        {url ? (
          <video className="qvd-video" src={url} controls preload="metadata" />
        ) : (
          <div className="qvd-capture-empty qvd-capture-empty-large">
            <Clapperboard size={26} />
            <span>Este procedimiento todavía no tiene video. Ejecuta el procedimiento para generarlo.</span>
          </div>
        )}

        <div className="qvd-capture-foot">
          <div>
            <strong>{selected?.procedure.name}</strong>
            <p className="qvd-muted">
              {meta ? `${formatBytes(meta.bytes)} · ${formatDate(meta.modified)}` : 'Sin archivo MP4'}
              {manifest ? ` · última ejecución ${formatDate(manifest.at)}` : ''}
            </p>
          </div>
          <div className="qvd-capture-actions">
            {url && <a className="qvd-text-button" href={url} download><Download size={14} /> Descargar MP4</a>}
          </div>
        </div>
      </section>

      <section className="qvd-panel qvd-module-panel">
        <div className="qvd-panel-head">
          <div><h2>Videos disponibles</h2><p className="qvd-muted">Solo aparecen los archivos que existen en el motor.</p></div>
          <span className="qvd-count">{withVideo.length}</span>
        </div>
        <div className="qvd-video-grid">
          {withVideo.length === 0 && <p className="qvd-footnote qvd-footnote-left">Ningún procedimiento tiene video generado.</p>}
          {withVideo.map((entry) => (
            <button
              type="button"
              key={entry.procedure.id}
              className={`qvd-video-card ${selected?.procedure.id === entry.procedure.id ? 'active' : ''}`}
              onClick={() => setSelectedId(entry.procedure.id)}
            >
              <span className="qvd-video-card-icon"><Clapperboard size={20} /></span>
              <span><strong>{entry.procedure.name}</strong><small>{formatBytes(entry.files?.mp4?.bytes)} · {formatDate(entry.files?.mp4?.modified)}</small></span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
