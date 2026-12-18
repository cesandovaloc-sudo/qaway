import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Download,
  KeyRound,
  Loader2,
  Paperclip,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import {
  MAX_TASK_ATTACHMENT_BYTES,
  createLessonTaskWithAttachment,
  deleteLessonTaskWithAttachment,
  getLessonTasks,
  getTaskSolutionDownload,
  removeTaskAttachment,
  removeTaskSolution,
  updateLessonTask,
  updateLessonTaskWithAttachment,
  uploadTaskSolution,
  type TaskItem,
} from '@/lib/services/tasks'
import type { SolutionVisibility } from '@/lib/types'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

const lessonTasksCache = new Map<string, TaskItem[]>()

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

interface TaskEditorProps {
  lessonId: string
  courseId: string
  defaultCollapsed?: boolean
}

export default function TaskEditor({ lessonId, courseId, defaultCollapsed = false }: TaskEditorProps) {
  const [tasks, setTasks] = useState<TaskItem[]>(() => lessonTasksCache.get(lessonId) ?? [])
  const [loading, setLoading] = useState(() => !lessonTasksCache.has(lessonId))
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDays, setDueDays] = useState('')
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null)
  const [solutionVisibility, setSolutionVisibility] = useState<SolutionVisibility>('after_review')
  const [solutionFile, setSolutionFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [formVersion, setFormVersion] = useState(0)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const solutionInputRef = useRef<HTMLInputElement | null>(null)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const descriptionId = `${baseId}-description`
  const dueDaysId = `${baseId}-due-days`
  const attachmentId = `${baseId}-attachment`
  const solutionId = `${baseId}-solution`
  const solutionVisibilityId = `${baseId}-solution-visibility`
  const [dialogLoading, setDialogLoading] = useState(false)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    title: string
    message: string
    variant: 'primary' | 'danger' | 'info'
    confirmLabel?: string
    hideCancel?: boolean
    onConfirm?: () => Promise<void> | void
  }>({ open: false, title: '', message: '', variant: 'primary' })

  const editingTask = tasks.find((task) => task.id === editingId) ?? null

  function showAlert(alertTitle: string, message: string, variant: 'primary' | 'danger' | 'info' = 'danger') {
    setDialogState({
      open: true,
      title: alertTitle,
      message,
      variant,
      confirmLabel: 'Entendido',
      hideCancel: true,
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

  useEffect(() => {
    setCollapsed(defaultCollapsed)
  }, [defaultCollapsed, lessonId])

  useEffect(() => {
    if (!successMsg) return
    const timer = window.setTimeout(() => setSuccessMsg(null), 4000)
    return () => window.clearTimeout(timer)
  }, [successMsg])

  useEffect(() => {
    let active = true
    const cached = lessonTasksCache.get(lessonId)
    if (cached) {
      setTasks(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    getLessonTasks(lessonId)
      .then((rows) => {
        lessonTasksCache.set(lessonId, rows)
        if (active) setTasks(rows)
      })
      .catch((err) => console.error('Error cargando tareas de la lección:', err))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [lessonId])

  function clearSelectedFile() {
    setAttachmentFile(null)
    setFileError(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function clearSelectedSolutionFile() {
    setSolutionFile(null)
    if (solutionInputRef.current) solutionInputRef.current.value = ''
  }

  function handleSolutionFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setFileError(null)
    if (!file) {
      setSolutionFile(null)
      return
    }
    if (file.size > MAX_TASK_ATTACHMENT_BYTES) {
      setSolutionFile(null)
      setFileError(`El solucionario supera el límite de 20 MB (${formatFileSize(file.size)}).`)
      e.target.value = ''
      return
    }
    setSolutionFile(file)
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    setFileError(null)
    if (!file) {
      setAttachmentFile(null)
      return
    }
    if (file.size > MAX_TASK_ATTACHMENT_BYTES) {
      setAttachmentFile(null)
      setFileError(`El archivo supera el límite de 20 MB (${formatFileSize(file.size)}).`)
      e.target.value = ''
      return
    }
    setAttachmentFile(file)
  }

  function resetForm() {
    setAdding(false)
    setEditingId(null)
    setTitle('')
    setDescription('')
    setDueDays('')
    setSolutionVisibility('after_review')
    clearSelectedFile()
    clearSelectedSolutionFile()
    setFormVersion((version) => version + 1)
  }

  function startEdit(task: TaskItem) {
    setSuccessMsg(null)
    setEditingId(task.id)
    setTitle(task.title)
    setDescription(task.description || '')
    setDueDays(task.due_days != null ? String(task.due_days) : '')
    setSolutionVisibility(task.solution_visibility ?? 'after_review')
    clearSelectedFile()
    clearSelectedSolutionFile()
    setAdding(true)
    setCollapsed(false)
    setFormVersion((version) => version + 1)
  }

  function applyTask(next: TaskItem, taskId?: string) {
    setTasks((prev) => {
      const updated = taskId ? prev.map((task) => (task.id === taskId ? { ...task, ...next } : task)) : [...prev, next]
      lessonTasksCache.set(lessonId, updated)
      return updated
    })
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    let parsedDueDays: number | null = null
    if (dueDays.trim() !== '') {
      const parsed = Number(dueDays)
      if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
        setFileError('El plazo debe ser un número entero de días mayor o igual a 0.')
        return
      }
      parsedDueDays = parsed
    }
    const hadAttachment = Boolean(attachmentFile || solutionFile)
    setFileError(null)
    setSuccessMsg(null)
    setSaving(true)
    try {
      if (editingId) {
        let saved = await updateLessonTaskWithAttachment({
          courseId,
          taskId: editingId,
          title: cleanTitle,
          description,
          dueDays: parsedDueDays,
          solutionVisibility,
          file: attachmentFile,
          previousPath: editingTask?.attachment_path,
        })
        if (solutionFile) {
          await uploadTaskSolution(courseId, editingId, solutionFile)
          saved = { ...saved, has_solution: true, solution_visibility: solutionVisibility }
        }
        applyTask(saved, editingId)
      } else {
        let saved = await createLessonTaskWithAttachment(
          lessonId,
          courseId,
          { title: cleanTitle, description, due_days: parsedDueDays },
          attachmentFile,
        )
        if (saved.solution_visibility !== solutionVisibility) {
          saved = await updateLessonTask(saved.id, {
            title: cleanTitle,
            description,
            due_days: parsedDueDays,
            solution_visibility: solutionVisibility,
          })
        }
        if (solutionFile) {
          await uploadTaskSolution(courseId, saved.id, solutionFile)
          saved = { ...saved, has_solution: true, solution_visibility: solutionVisibility }
        }
        applyTask(saved)
      }
      resetForm()
      setSuccessMsg(hadAttachment ? 'Tarea y archivo subidos correctamente' : 'Tarea guardada')
    } catch (err) {
      setFileError('Error al guardar tarea: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  async function handleDownloadSolution(task: TaskItem) {
    try {
      const result = await getTaskSolutionDownload(task.id)
      if (!result?.url) {
        showAlert('Solucionario no disponible', 'No se pudo obtener el enlace de descarga del solucionario.')
        return
      }
      window.open(result.url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      showAlert(
        'Error al descargar solucionario',
        'No se pudo descargar el solucionario: ' + (err instanceof Error ? err.message : String(err)),
      )
    }
  }

  function handleRemoveSolution(task: TaskItem) {
    setDialogState({
      open: true,
      title: 'Quitar solucionario',
      message: '¿Eliminar el solucionario modelo de esta tarea?',
      variant: 'danger',
      confirmLabel: 'Quitar',
      hideCancel: false,
      onConfirm: async () => {
        setSaving(true)
        try {
          await removeTaskSolution(task.id)
          applyTask({ ...task, has_solution: false }, task.id)
          setSuccessMsg('Solucionario eliminado')
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert(
            'Error al quitar solucionario',
            'No se pudo quitar el solucionario: ' + (err instanceof Error ? err.message : String(err)),
          )
        } finally {
          setSaving(false)
        }
      },
    })
  }

  async function handleRemoveAttachment(task: TaskItem) {
    setSaving(true)
    try {
      const updated = await removeTaskAttachment(task.id, task.attachment_path)
      applyTask(updated, task.id)
    } catch (err) {
      showAlert('Error al quitar archivo', 'No se pudo quitar el archivo: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(task: TaskItem) {
    setDialogState({
      open: true,
      title: 'Eliminar tarea',
      message: '¿Eliminar esta tarea?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        try {
          await deleteLessonTaskWithAttachment(task.id, task.attachment_path)
          setTasks((prev) => {
            const updated = prev.filter((item) => item.id !== task.id)
            lessonTasksCache.set(lessonId, updated)
            return updated
          })
          if (editingId === task.id) resetForm()
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert('Error al eliminar tarea', 'Error al eliminar tarea: ' + (err instanceof Error ? err.message : String(err)))
        }
      },
    })
  }

  if (loading) {
    return <div className="mt-2 text-[13px] text-surface-400">Cargando tareas...</div>
  }

  const hasBody = tasks.length > 0 || adding

  return (
    <div className="acad-section-card">
      <div
        className={`acad-section-header acad-section-header--tasks ${
          !collapsed && hasBody ? 'is-open' : ''
        }`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="acad-section-toggle"
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expandir tareas' : 'Contraer tareas'}
          >
            {collapsed ? (
              <ChevronDown className="acad-section-chevron" />
            ) : (
              <ChevronUp className="acad-section-chevron" />
            )}
            <ClipboardCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">Tareas ({tasks.length})</span>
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
          {!adding && (
            <button
              type="button"
              onClick={() => {
                setSuccessMsg(null)
                resetForm()
                setCollapsed(false)
                setAdding(true)
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-primary-600 hover:bg-primary-50/50 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Crear tarea
            </button>
          )}
        </div>
      </div>

      {!collapsed && tasks.length > 0 && (
        <div className="divide-y divide-surface-100">
          {tasks.map((t) => (
            <div key={t.id} className="acad-section-item">
              <div className="min-w-0">
                <p className="acad-item-title truncate">{t.title}</p>
                {t.description && (
                  <p className="acad-item-desc-preview">{t.description}</p>
                )}
                {(t.due_days ?? 0) > 0 && (
                  <p className="content-meta mt-1">
                    Plazo sugerido: {t.due_days} {t.due_days === 1 ? 'día' : 'días'}
                  </p>
                )}
                {t.attachment_name && (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-surface-400" />
                    {t.attachment_url ? (
                      <a
                        href={t.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-[13px] font-medium text-primary-600 hover:underline"
                      >
                        {t.attachment_name}
                      </a>
                    ) : (
                      <span className="truncate text-[13px] text-surface-500">{t.attachment_name} · no disponible</span>
                    )}
                  </div>
                )}
                {t.has_solution && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="badge-success inline-flex items-center gap-1">
                      <KeyRound className="h-3 w-3 shrink-0" />
                      Solucionario cargado
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDownloadSolution(t)}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-primary-600 hover:underline cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" />
                      Descargar
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleRemoveSolution(t)}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-red-600 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      Quitar
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="badge-primary">Tarea</span>
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-primary-50 hover:text-primary-600 transition-colors cursor-pointer"
                  data-tooltip="Editar tarea"
                  aria-label="Editar tarea"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-surface-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                  data-tooltip="Eliminar tarea"
                  aria-label="Eliminar tarea"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!collapsed && adding && (
        <form
          key={formVersion}
          onSubmit={handleSave}
          className={`space-y-3 bg-surface-100/60 p-3.5 ${tasks.length > 0 ? 'border-t border-surface-100' : ''}`}
        >
          {/* Bloque 1 — Datos de la tarea */}
          <div className="space-y-2.5">
            <div>
              <label htmlFor={titleId} className="label-field">
                Título de la tarea *
              </label>
              <input
                id={titleId}
                type="text"
                required
                placeholder="Título de la tarea..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor={descriptionId} className="label-field">
                Instrucciones para el estudiante (opcional)
              </label>
              <textarea
                id={descriptionId}
                rows={4}
                placeholder="Describe qué debe entregar el estudiante..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-field acad-desc-textarea"
              />
            </div>
            <div>
              <label htmlFor={dueDaysId} className="label-field">
                Plazo de entrega en días (opcional)
              </label>
              <input
                id={dueDaysId}
                type="number"
                min={0}
                step={1}
                placeholder="Ej: 7"
                value={dueDays}
                onChange={(e) => setDueDays(e.target.value)}
                className="input-field w-32"
              />
              <p className="content-meta mt-1">Vacío o 0 = sin plazo sugerido.</p>
            </div>
          </div>

          {/* Bloque 2 — Material y archivos */}
          <div className="card-soft p-3 space-y-3">
            {/* 2A. Archivo de la tarea */}
            <div className="space-y-2">
              <label htmlFor={attachmentId} className="label-field">
                {editingId ? 'Reemplazar archivo de la tarea (opcional)' : 'Archivo de la tarea (opcional, máx. 20 MB)'}
              </label>
              {editingTask?.attachment_name && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-white px-2.5 py-1.5">
                  <span className="truncate text-xs text-surface-600">
                    Archivo actual: {editingTask.attachment_name}
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleRemoveAttachment(editingTask)}
                    className="shrink-0 text-xs font-semibold text-red-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Quitar
                  </button>
                </div>
              )}
              <input
                id={attachmentId}
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                className="acad-file-input w-full"
              />
              {attachmentFile && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[13px] text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {attachmentFile.name}
                  </span>
                  <span className="shrink-0 text-xs text-emerald-600/80">
                    ({formatFileSize(attachmentFile.size)})
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={clearSelectedFile}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-surface-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                    aria-label="Quitar archivo seleccionado"
                    title="Quitar archivo seleccionado"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* 2B. Solucionario modelo + regla de visibilidad */}
            <div className="border-t border-surface-200 pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={solutionId} className="label-field mb-0">
                  Solucionario modelo (opcional, ej. Excel resuelto, máx. 20 MB)
                </label>
                {editingTask?.has_solution && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemoveSolution(editingTask)}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Quitar solucionario actual
                  </button>
                )}
              </div>
              <input
                id={solutionId}
                ref={solutionInputRef}
                type="file"
                onChange={handleSolutionFileChange}
                className="acad-file-input w-full"
              />
              {solutionFile && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[13px] text-emerald-700">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {solutionFile.name}
                  </span>
                  <span className="shrink-0 text-xs text-emerald-600/80">
                    ({formatFileSize(solutionFile.size)})
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={clearSelectedSolutionFile}
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-surface-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer disabled:opacity-50"
                    aria-label="Quitar solucionario seleccionado"
                    title="Quitar solucionario seleccionado"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div>
                <label htmlFor={solutionVisibilityId} className="label-field mt-2">
                  Mostrar solucionario
                </label>
                <select
                  id={solutionVisibilityId}
                  value={solutionVisibility}
                  onChange={(e) => setSolutionVisibility(e.target.value as SolutionVisibility)}
                  className="input-field"
                >
                  <option value="after_submit">Al entregar la tarea</option>
                  <option value="after_review">Tras revisión docente</option>
                </select>
                <p className="content-meta mt-1">
                  Solo aplica si la tarea tiene un solucionario cargado.
                </p>
              </div>
            </div>
          </div>

          {/* Bloque 3 — Alerta de error global */}
          {fileError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-700"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
              <span className="min-w-0 flex-1 font-medium">{fileError}</span>
              <button
                type="button"
                onClick={() => setFileError(null)}
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-red-600 hover:bg-red-100 transition-colors cursor-pointer"
                aria-label="Cerrar error"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          {/* Bloque 4 — Acciones */}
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
                  {attachmentFile || solutionFile ? 'Subiendo archivo…' : 'Guardando…'}
                </>
              ) : editingId ? (
                'Guardar cambios'
              ) : (
                'Guardar tarea'
              )}
            </button>
          </div>
        </form>
      )}
      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        hideCancel={dialogState.hideCancel}
        loading={dialogLoading}
        onConfirm={handleDialogConfirm}
        onCancel={() => !dialogLoading && setDialogState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
