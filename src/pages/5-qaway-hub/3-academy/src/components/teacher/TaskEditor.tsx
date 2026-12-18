import { useEffect, useState, type FormEvent } from 'react'
import { ChevronDown, ChevronUp, ClipboardCheck, GripVertical, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react'
import {
  createLessonTaskWithAttachment,
  deleteLessonTaskWithAttachment,
  getLessonTasks,
  removeTaskAttachment,
  updateLessonTaskWithAttachment,
  type TaskItem,
} from '@/lib/services/tasks'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

const lessonTasksCache = new Map<string, TaskItem[]>()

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
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null)
  const [formVersion, setFormVersion] = useState(0)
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

  function resetForm() {
    setAdding(false)
    setEditingId(null)
    setTitle('')
    setDescription('')
    setAttachmentFile(null)
    setFormVersion((version) => version + 1)
  }

  function startEdit(task: TaskItem) {
    setEditingId(task.id)
    setTitle(task.title)
    setDescription(task.description || '')
    setAttachmentFile(null)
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
    setSaving(true)
    try {
      if (editingId) {
        const saved = await updateLessonTaskWithAttachment({
          courseId,
          taskId: editingId,
          title: cleanTitle,
          description,
          file: attachmentFile,
          previousPath: editingTask?.attachment_path,
        })
        applyTask(saved, editingId)
      } else {
        const saved = await createLessonTaskWithAttachment(
          lessonId,
          courseId,
          { title: cleanTitle, description },
          attachmentFile,
        )
        applyTask(saved)
      }
      resetForm()
    } catch (err) {
      showAlert('Error al guardar tarea', 'Error al guardar tarea: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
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
    <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
      <div
        className={`flex items-center justify-between gap-2 bg-emerald-50/70 px-3.5 py-2.5 ${
          !collapsed && hasBody ? 'border-b border-emerald-100' : ''
        }`}
      >
        <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-surface-900">
          <GripVertical className="h-3.5 w-3.5 text-surface-400" />
          <ClipboardCheck className="h-4 w-4 text-emerald-600" />
          Tareas ({tasks.length})
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          {!adding && (
            <button
              type="button"
              onClick={() => {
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
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-surface-500 hover:bg-white/70 transition-colors cursor-pointer"
            aria-label={collapsed ? 'Expandir tareas' : 'Contraer tareas'}
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!collapsed && tasks.length > 0 && (
        <div className="divide-y divide-surface-100">
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-surface-50/70">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-surface-800 truncate">{t.title}</p>
                {t.description && <p className="content-meta mt-0.5 truncate">{t.description}</p>}
                {t.attachment_name && (
                  <div className="mt-1 flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-surface-400" />
                    {t.attachment_url ? (
                      <a
                        href={t.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-xs font-medium text-primary-600 hover:underline"
                      >
                        {t.attachment_name}
                      </a>
                    ) : (
                      <span className="content-meta truncate">{t.attachment_name} · no disponible</span>
                    )}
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
          className={`space-y-2.5 bg-surface-50/40 p-3.5 ${tasks.length > 0 ? 'border-t border-surface-100' : ''}`}
        >
          <input
            type="text"
            required
            placeholder="Título de la tarea..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-[13px] py-1.5"
          />
          <textarea
            rows={2}
            placeholder="Instrucciones para el estudiante (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field text-[13px] py-1.5 resize-none"
          />
          {editingTask?.attachment_name && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-surface-200 bg-white px-2.5 py-1.5">
              <span className="truncate text-xs text-surface-600">
                Archivo actual: {editingTask.attachment_name}
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleRemoveAttachment(editingTask)}
                className="shrink-0 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                Quitar
              </button>
            </div>
          )}
          <div>
            <label className="label-field mb-1 block text-xs">
              {editingId ? 'Reemplazar archivo (opcional)' : 'Archivo de la tarea (opcional, máx. 20 MB)'}
            </label>
            <input
              type="file"
              onChange={(e) => setAttachmentFile(e.target.files?.[0] ?? null)}
              className="input-field text-[13px] py-1.5"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="btn-secondary !min-h-0 h-8 !py-0 px-3 text-[13px]">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary !min-h-0 h-8 !py-0 px-3 text-[13px]">
              {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Guardar tarea'}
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
