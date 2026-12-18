import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  createVideoCheckpoint,
  deleteVideoCheckpoint,
  formatSeconds,
  getLessonCheckpoints,
  updateVideoCheckpoint,
} from '@/lib/services/checkpoints'
import type { VideoCheckpoint, VideoCheckpointInput } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

const lessonCheckpointsCache = new Map<string, VideoCheckpoint[]>()

function parseTimeToSeconds(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (/^\d+$/.test(trimmed)) {
    const val = Number(trimmed)
    return Number.isFinite(val) && val >= 0 ? Math.floor(val) : null
  }
  const parts = trimmed.split(':').map((p) => p.trim())
  if (parts.length === 2 || parts.length === 3) {
    if (parts.some((p) => !/^\d+$/.test(p))) return null
    const nums = parts.map(Number)
    if (parts.length === 2) {
      const [mm, ss] = nums
      if (ss >= 60) return null
      return mm * 60 + ss
    }
    const [hh, mm, ss] = nums
    if (mm >= 60 || ss >= 60) return null
    return hh * 3600 + mm * 60 + ss
  }
  return null
}

function InlineError({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-700"
    >
      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
      <span className="min-w-0 flex-1 font-medium">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
        aria-label="Cerrar error"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  )
}

interface VideoCheckpointsEditorProps {
  lessonId: string
  hasVideo: boolean
  defaultCollapsed?: boolean
}

export default function VideoCheckpointsEditor({
  lessonId,
  hasVideo,
  defaultCollapsed = false,
}: VideoCheckpointsEditorProps) {
  const [checkpoints, setCheckpoints] = useState<VideoCheckpoint[]>(
    () => lessonCheckpointsCache.get(lessonId) ?? [],
  )
  const [loading, setLoading] = useState(() => !lessonCheckpointsCache.has(lessonId))
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Form fields
  const [timeInput, setTimeInput] = useState('00:30')
  const [kind, setKind] = useState<'question' | 'note'>('question')
  const [prompt, setPrompt] = useState('')
  const [options, setOptions] = useState<string[]>(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState<number>(0)
  const [explanation, setExplanation] = useState('')
  const [isRequired, setIsRequired] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)

  const [dialogLoading, setDialogLoading] = useState(false)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    title: string
    message: string
    variant: 'primary' | 'danger' | 'info'
    confirmLabel?: string
    onConfirm?: () => Promise<void> | void
  }>({ open: false, title: '', message: '', variant: 'primary' })

  useEffect(() => {
    setCollapsed(defaultCollapsed)
  }, [defaultCollapsed, lessonId])

  useEffect(() => {
    setFormOpen(false)
    setEditingId(null)
    setFormError(null)
    setActionError(null)
    setSuccessMsg(null)
  }, [lessonId])

  useEffect(() => {
    if (!successMsg) return
    const timer = window.setTimeout(() => setSuccessMsg(null), 4000)
    return () => window.clearTimeout(timer)
  }, [successMsg])

  const loadCheckpoints = useCallback(async () => {
    const cached = lessonCheckpointsCache.get(lessonId)
    if (cached !== undefined) {
      setCheckpoints(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    try {
      const rows = await getLessonCheckpoints(lessonId)
      lessonCheckpointsCache.set(lessonId, rows)
      setCheckpoints(rows)
      setActionError(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setActionError('Error al cargar pausas: ' + message)
    } finally {
      setLoading(false)
    }
  }, [lessonId])

  useEffect(() => {
    if (!lessonId) return
    void loadCheckpoints()
  }, [lessonId, loadCheckpoints])

  function sortCheckpoints(list: VideoCheckpoint[]): VideoCheckpoint[] {
    return [...list].sort(
      (a, b) => a.at_second - b.at_second || (a.sort_order ?? 0) - (b.sort_order ?? 0),
    )
  }

  function resetForm() {
    setFormOpen(false)
    setEditingId(null)
    setTimeInput('00:30')
    setKind('question')
    setPrompt('')
    setOptions(['', '', '', ''])
    setCorrectIndex(0)
    setExplanation('')
    setIsRequired(true)
    setFormError(null)
  }

  function startAdd() {
    setSuccessMsg(null)
    setActionError(null)
    setEditingId(null)
    setTimeInput('00:30')
    setKind('question')
    setPrompt('')
    setOptions(['', '', '', ''])
    setCorrectIndex(0)
    setExplanation('')
    setIsRequired(true)
    setFormError(null)
    setCollapsed(false)
    setFormOpen(true)
  }

  function startEdit(cp: VideoCheckpoint) {
    setSuccessMsg(null)
    setActionError(null)
    setEditingId(cp.id)
    setTimeInput(formatSeconds(cp.at_second))
    setKind(cp.kind)
    setPrompt(cp.prompt)
    const baseOpts = [...(cp.options || ['', ''])]
    while (baseOpts.length < 4) baseOpts.push('')
    setOptions(baseOpts.slice(0, 4))
    setCorrectIndex(cp.correct_index ?? 0)
    setExplanation(cp.explanation || '')
    setIsRequired(Boolean(cp.is_required))
    setFormError(null)
    setCollapsed(false)
    setFormOpen(true)
  }

  function handleOptionChange(idx: number, value: string) {
    setOptions((prev) => {
      const next = [...prev]
      next[idx] = value
      return next
    })
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setFormError(null)

    const seconds = parseTimeToSeconds(timeInput)
    if (seconds === null) {
      setFormError('Ingresa un tiempo válido en segundos (ej. 90) o en formato MM:SS (ej. 01:30).')
      return
    }
    const cleanPrompt = prompt.trim()
    if (!cleanPrompt) {
      setFormError(kind === 'question' ? 'Escribe la pregunta rápida.' : 'Escribe el aviso o nota.')
      return
    }

    let payload: VideoCheckpointInput
    if (kind === 'question') {
      const trimmedOptions = options.map((o) => o.trim()).filter((o) => o.length > 0)
      if (trimmedOptions.length < 2) {
        setFormError('Agrega al menos 2 opciones de respuesta.')
        return
      }
      if (!options[correctIndex]?.trim()) {
        setFormError('Selecciona como correcta una opción que no esté vacía.')
        return
      }
      const mappedCorrectIndex = options
        .slice(0, correctIndex)
        .filter((o) => o.trim().length > 0).length

      payload = {
        at_second: seconds,
        kind: 'question',
        prompt: cleanPrompt,
        options: trimmedOptions,
        correct_index: mappedCorrectIndex,
        explanation: explanation.trim() || null,
        is_required: isRequired,
        sort_order: editingId
          ? checkpoints.find((c) => c.id === editingId)?.sort_order ?? 0
          : checkpoints.length,
      }
    } else {
      payload = {
        at_second: seconds,
        kind: 'note',
        prompt: cleanPrompt,
        options: null,
        correct_index: null,
        explanation: null,
        is_required: false,
        sort_order: editingId
          ? checkpoints.find((c) => c.id === editingId)?.sort_order ?? 0
          : checkpoints.length,
      }
    }

    setSaving(true)
    try {
      if (editingId) {
        const updated = await updateVideoCheckpoint(editingId, payload)
        setCheckpoints((prev) => {
          const next = sortCheckpoints(prev.map((c) => (c.id === editingId ? updated : c)))
          lessonCheckpointsCache.set(lessonId, next)
          return next
        })
        setSuccessMsg('Pausa actualizada correctamente')
      } else {
        const created = await createVideoCheckpoint(lessonId, payload)
        setCheckpoints((prev) => {
          const next = sortCheckpoints([...prev, created])
          lessonCheckpointsCache.set(lessonId, next)
          return next
        })
        setSuccessMsg('Pausa agregada correctamente')
      }
      resetForm()
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
      setFormError('No se pudo guardar la pausa: ' + message)
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(cp: VideoCheckpoint) {
    setDialogState({
      open: true,
      title: 'Eliminar pausa',
      message: `¿Eliminar la pausa en ${formatSeconds(cp.at_second)}?`,
      variant: 'danger',
      confirmLabel: 'Eliminar',
      onConfirm: async () => {
        setActionError(null)
        setSuccessMsg(null)
        try {
          await deleteVideoCheckpoint(cp.id)
          setCheckpoints((prev) => {
            const next = prev.filter((c) => c.id !== cp.id)
            lessonCheckpointsCache.set(lessonId, next)
            return next
          })
          if (editingId === cp.id) resetForm()
          setSuccessMsg('Pausa eliminada')
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err) || 'Error desconocido'
          setActionError('Error al eliminar pausa: ' + message)
          setDialogState((prev) => ({ ...prev, open: false }))
        }
      },
    })
  }

  async function handleDialogConfirm() {
    if (!dialogState.onConfirm) {
      setDialogState((prev) => ({ ...prev, open: false }))
      return
    }
    setDialogLoading(true)
    try {
      await dialogState.onConfirm()
    } finally {
      setDialogLoading(false)
    }
  }

  if (loading) {
    return <div className="mt-2 text-[13px] text-surface-400">Cargando pausas en video...</div>
  }

  const hasBody = checkpoints.length > 0 || formOpen || !hasVideo

  return (
    <div className="acad-section-card">
      <div
        className={`acad-section-header ${!collapsed && hasBody ? 'is-open' : ''}`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="acad-section-toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir pausas en video' : 'Contraer pausas en video'}
          >
            {collapsed ? (
              <ChevronDown className="acad-section-chevron" />
            ) : (
              <ChevronUp className="acad-section-chevron" />
            )}
            <Clock className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="truncate">Pausas en video ({checkpoints.length})</span>
          </button>
          {successMsg && (
            <span
              role="status"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              {successMsg}
            </span>
          )}
        </div>
        <div className="acad-section-actions">
          {!formOpen && (
            <button
              type="button"
              onClick={startAdd}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar pausa
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="px-3.5 pt-2.5 pb-1">
          <InlineError message={actionError} onClose={() => setActionError(null)} />
        </div>
      )}

      {!collapsed && !hasVideo && (
        <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50/70 px-3.5 py-2 text-[13px] text-amber-800">
          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>Las pausas solo se activan cuando la lección tiene un video configurado.</span>
        </div>
      )}

      {!collapsed && checkpoints.length > 0 && (
        <div className="divide-y divide-surface-100">
          {checkpoints.map((cp) => (
            <div key={cp.id} className="acad-section-item">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge tabular-nums">{formatSeconds(cp.at_second)}</span>
                  <p className="acad-item-title truncate">{cp.prompt}</p>
                </div>
                <p className="mt-1 text-[13px] text-surface-500">
                  {cp.kind === 'question' ? 'Pregunta rápida' : 'Nota / aviso'}
                  {cp.kind === 'question' && cp.is_required ? ' · Obligatoria' : ''}
                  {cp.kind === 'question' && cp.options?.length
                    ? ` · ${cp.options.length} opciones`
                    : ''}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(cp)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-surface-400 transition-colors hover:bg-primary-50 hover:text-primary-600"
                  data-tooltip="Editar pausa"
                  aria-label="Editar pausa"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cp)}
                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-surface-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  data-tooltip="Eliminar pausa"
                  aria-label="Eliminar pausa"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!collapsed && formOpen && (
        <form
          onSubmit={handleSave}
          className={`space-y-3 bg-surface-100/60 p-3.5 ${checkpoints.length > 0 ? 'border-t border-surface-100' : ''}`}
        >
          <p className="text-[13px] font-semibold text-surface-700">
            {editingId ? 'Editar pausa en video' : 'Nueva pausa en video'}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-field mb-1 block text-xs">Tiempo (MM:SS o segundos)</label>
              <input
                type="text"
                value={timeInput}
                onChange={(e) => setTimeInput(e.target.value)}
                placeholder="Ej: 01:30 o 90"
                className="input-field text-[13px] py-1.5"
              />
            </div>
            <div>
              <label className="label-field mb-1 block text-xs">Tipo de pausa</label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value === 'note' ? 'note' : 'question')}
                className="input-field text-[13px] py-1.5"
              >
                <option value="question">Pregunta rápida</option>
                <option value="note">Nota / aviso</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label-field mb-1 block text-xs">
              {kind === 'question' ? 'Pregunta' : 'Mensaje / aviso'}
            </label>
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                kind === 'question'
                  ? '¿Qué concepto se acaba de explicar?'
                  : 'Recuerda descargar la plantilla antes de continuar.'
              }
              className="input-field text-[13px] py-1.5"
            />
          </div>

          {kind === 'question' && (
            <>
              <div className="space-y-1.5">
                <label className="label-field block text-xs">Opciones (2 a 4, marca la correcta)</label>
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="checkpoint-correct"
                      checked={correctIndex === idx}
                      onChange={() => setCorrectIndex(idx)}
                      aria-label={`Marcar opción ${idx + 1} como correcta`}
                      className="h-4 w-4 shrink-0 border-surface-300 text-primary-600 focus:ring-primary-500 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => handleOptionChange(idx, e.target.value)}
                      placeholder={`Opción ${String.fromCharCode(65 + idx)}${idx >= 2 ? ' (opcional)' : ''}`}
                      className="input-field flex-1 text-[13px] py-1.5"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="label-field mb-1 block text-xs">Explicación (opcional)</label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Se muestra al estudiante después de responder"
                  className="input-field text-[13px] py-1.5"
                />
              </div>
              <label className="flex items-center gap-2 text-[13px] font-medium text-surface-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                  className="h-4 w-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
                />
                Obligatoria para continuar
              </label>
            </>
          )}

          {formError && <InlineError message={formError} onClose={() => setFormError(null)} />}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={resetForm}
              className="btn-secondary btn-sm"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary btn-sm">
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Guardando…
                </>
              ) : (
                'Guardar pausa'
              )}
            </button>
          </div>
        </form>
      )}

      {!collapsed && checkpoints.length === 0 && !formOpen && hasVideo && (
        <p className="px-3.5 py-3 text-center text-[13px] text-surface-400">
          Sin pausas aún. Usa «+ Agregar pausa» para añadir una pregunta o aviso en el video.
        </p>
      )}

      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        loading={dialogLoading}
        onConfirm={handleDialogConfirm}
        onCancel={() => !dialogLoading && setDialogState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
