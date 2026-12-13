import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle, ArrowUpRight, Camera, CheckCircle2, ChevronRight, Download, Eye,
  Monitor, Sparkles, SlidersHorizontal,
} from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { artifactUrl, formatBytes, formatDate, FORMAT_LABELS } from '../../services/visualDocsApi'
import { EngineOffline, EmptyList, StatusPill } from '../../shared/components/StatusPill'
import { FormatIcon, ProcedureTable } from '../../shared/components/ProcedureTable'

const FORMATS = ['html', 'pdf', 'docx', 'mp4']

export default function DashboardPage() {
  const { procedures, engine, online, error, loading, refresh, run, job } = useEngine()
  const [selectedId, setSelectedId] = useState('')
  const [activeStep, setActiveStep] = useState(0)
  const [result, setResult] = useState(null)
  const [actionError, setActionError] = useState('')

  const selected = useMemo(
    () => procedures.find((entry) => entry.procedure.id === selectedId) || procedures[0],
    [procedures, selectedId],
  )
  const apps = useMemo(
    () => [...new Set(procedures.map((entry) => entry.procedure.app || 'Sin aplicación'))],
    [procedures],
  )
  const currentApp = selected?.procedure.app || 'Sin aplicación'
  const appProcedures = procedures.filter((entry) => (entry.procedure.app || 'Sin aplicación') === currentApp)

  useEffect(() => {
    if (!selectedId && procedures.length) setSelectedId(procedures[0].procedure.id)
  }, [procedures, selectedId])

  useEffect(() => {
    setActiveStep(0)
    setResult(null)
    setActionError('')
  }, [selectedId])

  if (loading && !procedures.length) {
    return <section className="qvd-panel qvd-empty-state"><p>Cargando estado del motor local…</p></section>
  }
  if (!online) return <EngineOffline error={error} onRetry={refresh} />

  const procedure = selected?.procedure
  const steps = procedure?.steps || []
  const captures = selected?.captures || []
  const capture = captures[Math.min(activeStep, Math.max(captures.length - 1, 0))]
  const pending = new Set((selected?.pending || []).map((item) => item.id))
  const changed = new Set(selected?.content_changed || [])
  const running = job?.id === procedure?.id

  const execute = async (force) => {
    setActionError('')
    setResult(null)
    try {
      const data = await run(procedure.id, force)
      setResult(data)
    } catch (cause) {
      setActionError(cause.message)
    }
  }

  const done = (selected?.manifest?.last_run?.recaptured || []).length === 0

  return (
    <>
      <div className="qvd-workspace-grid">
        <section className="qvd-panel qvd-builder">
          <div className="qvd-panel-head">
            <div><h2>Procedimiento real</h2><p className="qvd-muted">Ejecutado por Playwright en la aplicación documentada.</p></div>
            <span className="qvd-step-indicator">{steps.length} PASOS</span>
          </div>

          <div className="qvd-fields">
            <label className="qvd-field">
              <span>Aplicación</span>
              <select
                value={currentApp}
                onChange={(event) => {
                  const next = procedures.find((entry) => (entry.procedure.app || 'Sin aplicación') === event.target.value)
                  if (next) setSelectedId(next.procedure.id)
                }}
              >
                {apps.map((app) => <option key={app} value={app}>{app}</option>)}
              </select>
            </label>
            <label className="qvd-field">
              <span>Flujo (procedimiento)</span>
              <select value={procedure?.id || ''} onChange={(event) => setSelectedId(event.target.value)}>
                {appProcedures.map((entry) => (
                  <option key={entry.procedure.id} value={entry.procedure.id}>{entry.procedure.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="qvd-steps-head">
            <h3>Pasos del flujo <span>({steps.length})</span></h3>
            <Link to="flujos" className="qvd-text-button"><SlidersHorizontal size={15} /> Editar flujo</Link>
          </div>

          <div className="qvd-step-list">
            {steps.length === 0 && <EmptyList title="Este procedimiento no tiene pasos" description="La creación de pasos queda pendiente en esta integración." />}
            {steps.map((step, index) => {
              const flag = pending.has(step.id) ? 'recaptura' : changed.has(step.id) ? 'texto' : ''
              return (
                <button
                  type="button"
                  key={step.id}
                  className={`qvd-step-row ${activeStep === index ? 'selected' : ''}`}
                  onClick={() => setActiveStep(index)}
                >
                  <span className="qvd-step-number">{index + 1}</span>
                  <span className="qvd-step-name">{step.title}</span>
                  {flag && <span className={`qvd-flag ${flag}`}>{flag}</span>}
                  <span className="qvd-mini-thumb">
                    {capture && index === activeStep ? <Eye size={16} /> : <Monitor size={17} />}
                  </span>
                </button>
              )
            })}
          </div>

          <p className="qvd-footnote qvd-footnote-left">
            Añadir o eliminar pasos queda pendiente. La edición de pasos existentes funciona en Flujos y pasos.
          </p>
        </section>

        <div className="qvd-right-stack">
          <section className="qvd-panel qvd-preview-panel">
            <div className="qvd-panel-head">
              <div><h2>Vista previa del paso</h2><p className="qvd-muted">Captura real tomada por Playwright.</p></div>
              <div className="qvd-preview-controls">
                <button type="button" onClick={() => setActiveStep(Math.max(0, activeStep - 1))} disabled={activeStep === 0}><ChevronRight className="qvd-prev-icon" size={16} /></button>
                <span>Paso {steps.length ? activeStep + 1 : 0} de {steps.length}</span>
                <button type="button" onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))} disabled={activeStep >= steps.length - 1}><ChevronRight size={16} /></button>
              </div>
            </div>

            {capture?.url ? (
              <a className="qvd-preview-shot" href={artifactUrl(capture.url)} target="_blank" rel="noreferrer" title="Abrir captura completa">
                <img src={artifactUrl(capture.url)} alt={`Captura del paso ${capture.id}`} />
              </a>
            ) : (
              <div className="qvd-screen-preview qvd-capture-empty">
                <Camera size={26} />
                <span>Sin captura. Ejecuta el procedimiento para generarla.</span>
              </div>
            )}

            <div className="qvd-preview-caption">
              <span className="qvd-step-number">{capture?.id || '—'}</span>
              <strong>{capture?.title || 'Sin paso seleccionado'}</strong>
              <span>{capture?.captured_at ? formatDate(capture.captured_at) : 'Sin fecha de captura'}</span>
            </div>
          </section>

          <section className="qvd-panel qvd-export-panel">
            <div className="qvd-panel-head compact">
              <div><h2>Archivos generados</h2><p className="qvd-muted">El motor genera los cuatro formatos en cada ejecución.</p></div>
              <StatusPill status={selected?.status} />
            </div>
            <div className="qvd-format-list qvd-format-rows">
              {FORMATS.map((key) => {
                const meta = selected?.files?.[key]
                const url = artifactUrl(selected?.artifacts?.[key])
                return (
                  <div className={`qvd-format-row ${meta ? 'ready' : ''}`} key={key}>
                    <FormatIcon format={key} />
                    <span className="qvd-format-name">{FORMAT_LABELS[key]}</span>
                    <span className="qvd-format-meta">{meta ? `${formatBytes(meta.bytes)} · ${formatDate(meta.modified)}` : 'No generado'}</span>
                    {url ? (
                      <>
                        <a className="qvd-text-button" href={url} target="_blank" rel="noreferrer"><ArrowUpRight size={14} /> Abrir</a>
                        {key !== 'html' && <a className="qvd-text-button" href={url} download><Download size={14} /> Descargar</a>}
                      </>
                    ) : (
                      <span className="qvd-format-off">Pendiente</span>
                    )}
                  </div>
                )
              })}
            </div>
            <div className="qvd-action-row">
              <button type="button" className="qvd-primary-button" onClick={() => execute(false)} disabled={running || !steps.length}>
                <Sparkles size={17} /> {running ? 'Ejecutando Playwright…' : 'Ejecutar y generar'}
              </button>
              <button type="button" className="qvd-outline-button" onClick={() => execute(true)} disabled={running || !steps.length}>
                Recapturar todo
              </button>
            </div>
            {!done && (
              <p className="qvd-footnote">
                La última ejecución recapturó pasos. Revisa el resultado y el manifest.
              </p>
            )}
            {actionError && <div className="qvd-notice error"><AlertCircle size={15} />{actionError}</div>}
            {result && (
              <div className={result.ok ? 'qvd-notice ok' : 'qvd-notice error'}>
                {result.ok ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                <span>
                  {result.ok
                    ? `Ejecución completada en ${result.result?.run?.duration_s ?? '—'} s. Recapturados: ${(result.result?.run?.recaptured || []).join(', ') || 'ninguno'}. Conservados: ${(result.result?.run?.kept || []).join(', ') || '—'}. Texto actualizado: ${(result.result?.run?.content_changed || []).join(', ') || 'ninguno'}.`
                    : result.error || 'La ejecución falló. Revisa el registro.'}
                </span>
              </div>
            )}
            {result && !result.ok && result.log && <pre className="qvd-log">{result.log}</pre>}
            <p className="qvd-footnote">
              Puente local: {engine?.python ? `Python ${engine.python}` : 'motor'} · FFmpeg {engine?.ffmpeg ? 'disponible' : 'no encontrado'}
            </p>
          </section>
        </div>
      </div>

      <section className="qvd-panel qvd-recent-panel">
        <div className="qvd-panel-head">
          <div><h2>Procedimientos registrados</h2><p className="qvd-muted">Leídos del motor local, sin datos de demostración.</p></div>
          <Link to="manuales" className="qvd-link">Ver biblioteca <ArrowUpRight size={15} /></Link>
        </div>
        <ProcedureTable entries={procedures} limit={4} />
      </section>
    </>
  )
}
