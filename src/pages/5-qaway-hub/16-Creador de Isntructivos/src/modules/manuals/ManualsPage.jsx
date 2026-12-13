import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Download, FileText, Plus, Search } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { artifactUrl, fetchDocxPreview, formatBytes, formatDate, FORMAT_LABELS } from '../../services/visualDocsApi'
import { EngineOffline, StatusPill } from '../../shared/components/StatusPill'
import { FormatIcon, ProcedureTable } from '../../shared/components/ProcedureTable'

export default function ManualsPage() {
  const { procedures, online, error, refresh, loading } = useEngine()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [docx, setDocx] = useState({ status: 'idle', blocks: [], error: '' })

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return procedures
    return procedures.filter((entry) => {
      const procedure = entry.procedure
      return `${procedure.app} ${procedure.module} ${procedure.name} ${procedure.id}`.toLowerCase().includes(term)
    })
  }, [procedures, query])

  const selected = procedures.find((entry) => entry.procedure.id === selectedId) || filtered[0] || procedures[0]

  useEffect(() => {
    if (!selectedId && procedures.length) setSelectedId(procedures[0].procedure.id)
  }, [procedures, selectedId])

  useEffect(() => {
    if (!selected?.artifacts?.docx) {
      setDocx({ status: 'empty', blocks: [], error: '' })
      return
    }
    let alive = true
    setDocx({ status: 'loading', blocks: [], error: '' })
    fetchDocxPreview(selected.procedure.id)
      .then((data) => { if (alive) setDocx({ status: 'ready', blocks: data.blocks, error: '', images: data.images }) })
      .catch((cause) => { if (alive) setDocx({ status: 'error', blocks: [], error: cause.message }) })
    return () => { alive = false }
  }, [selected?.procedure.id, selected?.artifacts?.docx])

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  return (
    <div className="qvd-manuals-stack">
      <section className="qvd-panel qvd-module-panel">
        <div className="qvd-toolbar">
          <div className="qvd-search">
            <Search size={17} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar manuales..." />
          </div>
          <Link className="qvd-primary-button small" to="../flujos"><Plus size={16} /> Nuevo manual</Link>
        </div>
        {filtered.length ? (
          <ProcedureTable entries={filtered} activeId={selected?.procedure.id} onOpen={setSelectedId} />
        ) : (
          <p className="qvd-footnote qvd-footnote-left">Ningún procedimiento coincide con la búsqueda.</p>
        )}
      </section>

      {selected && (
        <section className="qvd-panel qvd-manual-detail">
          <div className="qvd-panel-head">
            <div>
              <h2>{selected.procedure.name}</h2>
              <p className="qvd-muted">{selected.procedure.app} · {selected.procedure.module} · {selected.procedure.steps?.length || 0} pasos</p>
            </div>
            <StatusPill status={selected.status} />
          </div>

          <div className="qvd-artifact-grid">
            {['html', 'pdf', 'docx', 'mp4'].map((key) => {
              const meta = selected.files?.[key]
              const url = artifactUrl(selected.artifacts?.[key])
              return (
                <div className={`qvd-artifact-card ${url ? 'ready' : ''}`} key={key}>
                  <div className="qvd-artifact-head"><FormatIcon format={key} /> <strong>{FORMAT_LABELS[key]}</strong></div>
                  <span className="qvd-artifact-meta">{meta ? `${formatBytes(meta.bytes)} · ${formatDate(meta.modified)}` : 'Todavía no generado'}</span>
                  <div className="qvd-artifact-actions">
                    {url && <a className="qvd-text-button" href={url} target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> Abrir</a>}
                    {url && key !== 'html' && <a className="qvd-text-button" href={url} download><Download size={14} /> Descargar</a>}
                    {!url && <span className="qvd-format-off">Pendiente de ejecución</span>}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="qvd-docx-section">
            <div className="qvd-docx-head">
              <FileText size={17} className="format-doc" />
              <strong>Contenido del DOCX</strong>
              {docx.status === 'ready' && <span className="qvd-muted">{docx.blocks.length} bloques · {docx.images} imágenes</span>}
            </div>
            {docx.status === 'loading' && <p className="qvd-footnote qvd-footnote-left">Leyendo el documento…</p>}
            {docx.status === 'empty' && <p className="qvd-footnote qvd-footnote-left">Ejecuta el procedimiento para generar el DOCX.</p>}
            {docx.status === 'error' && <p className="qvd-notice error">{docx.error}</p>}
            {docx.status === 'ready' && (
              <div className="qvd-docx-view">
                {docx.blocks.map((block, index) => {
                  const className = block.style.includes('Title') ? 'title' : block.style.includes('Heading 1') ? 'h1' : 'text'
                  if (className === 'title') return <h3 key={index}>{block.text}</h3>
                  if (className === 'h1') return <h4 key={index}>{block.text}</h4>
                  return <p key={index}>{block.text}</p>
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
