import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, Plus, Workflow, X } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'
import { formatDate } from '../../services/visualDocsApi'
import { EngineOffline, StatusPill } from '../../shared/components/StatusPill'

const EMPTY_CREATE = { id: '', app: '', module: '', name: '', objective: '', base_url: 'http://127.0.0.1:4100' }

export default function FlowsPage() {
  const { procedures, online, error, refresh, loading, save } = useEngine()
  const [activeId, setActiveId] = useState('')
  const [draft, setDraft] = useState(null)
  const [steps, setSteps] = useState([])
  const [creating, setCreating] = useState(false)
  const [createForm, setCreateForm] = useState(EMPTY_CREATE)
  const [notice, setNotice] = useState({ tone: '', text: '' })
  const [busy, setBusy] = useState(false)

  const selected = procedures.find((entry) => entry.procedure.id === activeId) || procedures[0]

  useEffect(() => {
    if (!activeId && procedures.length) setActiveId(procedures[0].procedure.id)
  }, [procedures, activeId])

  useEffect(() => {
    if (!selected) return
    const procedure = selected.procedure
    setDraft({
      name: procedure.name || '',
      objective: procedure.objective || '',
      app: procedure.app || '',
      module: procedure.module || '',
      base_url: procedure.base_url || '',
    })
    setSteps((procedure.steps || []).map((step) => ({
      id: step.id,
      title: step.title || '',
      description: step.description || '',
      action: step.action || 'click',
      selector: step.selector || '',
      value: step.value || '',
    })))
  }, [selected?.procedure.id, selected?.procedure.steps])

  if (!online && !loading) return <EngineOffline error={error} onRetry={refresh} />

  const updateStep = (id, field, value) => {
    setSteps((current) => current.map((step) => (step.id === id ? { ...step, [field]: value } : step)))
  }

  const persist = async () => {
    if (!selected) return
    setBusy(true)
    setNotice({ tone: '', text: '' })
    try {
      await save({ id: selected.procedure.id, ...draft, steps })
      setNotice({ tone: 'ok', text: 'Procedimiento guardado. El plan incremental ya refleja los cambios.' })
    } catch (cause) {
      setNotice({ tone: 'error', text: cause.message })
    } finally {
      setBusy(false)
    }
  }

  const create = async (event) => {
    event.preventDefault()
    setBusy(true)
    setNotice({ tone: '', text: '' })
    try {
      await save({ ...createForm, create: true })
      setActiveId(createForm.id)
      setCreating(false)
      setCreateForm(EMPTY_CREATE)
      setNotice({ tone: 'ok', text: 'Procedimiento creado. Añade pasos queda pendiente: puedes documentar metadatos y ejecutar cuando tenga pasos.' })
    } catch (cause) {
      setNotice({ tone: 'error', text: cause.message })
    } finally {
      setBusy(false)
    }
  }

  const pending = new Set((selected?.pending || []).map((item) => item.id))
  const changed = new Set(selected?.content_changed || [])

  return (
    <div className="qvd-module-grid">
      <section className="qvd-panel qvd-list-panel">
        <div className="qvd-panel-head">
          <h2>Procedimientos</h2>
          <span className="qvd-count">{procedures.length}</span>
        </div>
        {procedures.map((entry) => (
          <button
            type="button"
            key={entry.procedure.id}
            onClick={() => setActiveId(entry.procedure.id)}
            className={`qvd-flow-option ${selected?.procedure.id === entry.procedure.id ? 'active' : ''}`}
          >
            <Workflow size={18} />
            <span>
              <strong>{entry.procedure.name || entry.procedure.id}</strong>
              <small>{entry.procedure.app || 'Sin aplicación'} · {entry.procedure.steps?.length || 0} pasos</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}

        {creating ? (
          <form className="qvd-create-form" onSubmit={create}>
            <label className="qvd-field"><span>Identificador</span>
              <input value={createForm.id} onChange={(event) => setCreateForm({ ...createForm, id: event.target.value.toLowerCase() })} placeholder="mi-procedimiento" required />
            </label>
            <label className="qvd-field"><span>Aplicación</span>
              <input value={createForm.app} onChange={(event) => setCreateForm({ ...createForm, app: event.target.value })} placeholder="Qaway Hub" />
            </label>
            <label className="qvd-field"><span>Módulo</span>
              <input value={createForm.module} onChange={(event) => setCreateForm({ ...createForm, module: event.target.value })} placeholder="Biblioteca" />
            </label>
            <label className="qvd-field"><span>Nombre</span>
              <input value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} placeholder="Nombre del procedimiento" required />
            </label>
            <label className="qvd-field"><span>Objetivo</span>
              <textarea rows={2} value={createForm.objective} onChange={(event) => setCreateForm({ ...createForm, objective: event.target.value })} />
            </label>
            <label className="qvd-field"><span>URL base</span>
              <input value={createForm.base_url} onChange={(event) => setCreateForm({ ...createForm, base_url: event.target.value })} />
            </label>
            <div className="qvd-create-actions">
              <button type="submit" className="qvd-primary-button small" disabled={busy}>{busy ? 'Creando…' : 'Crear procedimiento'}</button>
              <button type="button" className="qvd-outline-button" onClick={() => setCreating(false)}><X size={14} /> Cancelar</button>
            </div>
          </form>
        ) : (
          <button type="button" className="qvd-outline-button" onClick={() => setCreating(true)}><Plus size={16} /> Nuevo procedimiento</button>
        )}

        <p className="qvd-footnote qvd-footnote-left">
          Los pasos nuevos se configuran por ahora en el JSON del procedimiento. Añadir o eliminar pasos desde la interfaz queda pendiente.
        </p>
      </section>

      {selected && draft && (
        <section className="qvd-panel qvd-detail-panel">
          <div className="qvd-panel-head">
            <div>
              <h2>{selected.procedure.name || selected.procedure.id}</h2>
              <p className="qvd-muted">
                {selected.procedure.app || 'Sin aplicación'} · {selected.procedure.steps?.length || 0} pasos
                {selected.manifest?.last_run?.at ? ` · última ejecución ${formatDate(selected.manifest.last_run.at)}` : ''}
              </p>
            </div>
            <StatusPill status={selected.status} />
          </div>

          <div className="qvd-fields qvd-fields-2">
            <label className="qvd-field"><span>Nombre</span>
              <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </label>
            <label className="qvd-field"><span>Aplicación</span>
              <input value={draft.app} onChange={(event) => setDraft({ ...draft, app: event.target.value })} />
            </label>
            <label className="qvd-field"><span>Módulo</span>
              <input value={draft.module} onChange={(event) => setDraft({ ...draft, module: event.target.value })} />
            </label>
            <label className="qvd-field"><span>URL base</span>
              <input value={draft.base_url} onChange={(event) => setDraft({ ...draft, base_url: event.target.value })} />
            </label>
          </div>
          <label className="qvd-field qvd-field-block"><span>Objetivo</span>
            <textarea rows={2} value={draft.objective} onChange={(event) => setDraft({ ...draft, objective: event.target.value })} />
          </label>

          <div className="qvd-step-editor">
            {steps.map((step, index) => {
              const flag = pending.has(step.id) ? 'recaptura' : changed.has(step.id) ? 'texto' : 'ok'
              return (
                <article className="qvd-editor-card" key={step.id}>
                  <div className="qvd-editor-card-head">
                    <span className="qvd-step-number">{index + 1}</span>
                    <strong>{step.id}</strong>
                    <span className={`qvd-flag ${flag}`}>{flag === 'ok' ? 'sin cambios' : flag}</span>
                  </div>
                  <div className="qvd-editor-grid">
                    <label className="qvd-field qvd-field-full"><span>Título</span>
                      <input value={step.title} onChange={(event) => updateStep(step.id, 'title', event.target.value)} />
                    </label>
                    <label className="qvd-field qvd-field-full"><span>Descripción</span>
                      <textarea rows={2} value={step.description} onChange={(event) => updateStep(step.id, 'description', event.target.value)} />
                    </label>
                    <label className="qvd-field"><span>Acción</span>
                      <select value={step.action} onChange={(event) => updateStep(step.id, 'action', event.target.value)}>
                        {['goto', 'fill', 'click', 'press'].map((action) => <option key={action} value={action}>{action}</option>)}
                      </select>
                    </label>
                    <label className="qvd-field"><span>Selector</span>
                      <input value={step.selector} onChange={(event) => updateStep(step.id, 'selector', event.target.value)} />
                    </label>
                    <label className="qvd-field qvd-field-full"><span>Valor</span>
                      <input value={step.value} onChange={(event) => updateStep(step.id, 'value', event.target.value)} />
                    </label>
                  </div>
                </article>
              )
            })}
            {steps.length === 0 && (
              <p className="qvd-footnote qvd-footnote-left">Este procedimiento no tiene pasos. Añadirlos desde la interfaz queda pendiente.</p>
            )}
          </div>

          <div className="qvd-action-row">
            <button type="button" className="qvd-primary-button" onClick={persist} disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
          {notice.text && (
            <p className={notice.tone === 'ok' ? 'qvd-success-note' : 'qvd-notice error'}>
              {notice.tone === 'ok' && <CheckCircle2 size={15} />} {notice.text}
            </p>
          )}
          <p className="qvd-footnote qvd-footnote-left">
            Un cambio de título o descripción solo regenera los documentos. Un cambio de acción, selector o valor recaptura ese paso y los siguientes.
          </p>
        </section>
      )}
    </div>
  )
}
