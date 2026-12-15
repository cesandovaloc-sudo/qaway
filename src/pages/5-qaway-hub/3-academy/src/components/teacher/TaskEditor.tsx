import { useEffect, useState, type FormEvent } from 'react'
import { getLessonTasks, createLessonTask, deleteLessonTask, type TaskItem } from '@/lib/services/tasks'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

interface TaskEditorProps {
  lessonId: string
}

export default function TaskEditor({ lessonId }: TaskEditorProps) {
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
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
    let active = true
    getLessonTasks(lessonId)
      .then((rows) => {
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

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      const created = await createLessonTask(lessonId, { title, description })
      setTasks((prev) => [...prev, created])
      setTitle('')
      setDescription('')
      setAdding(false)
    } catch (err) {
      showAlert('Error al crear tarea', 'Error al crear tarea: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  function handleDelete(taskId: string) {
    setDialogState({
      open: true,
      title: 'Eliminar tarea',
      message: '¿Eliminar esta tarea?',
      variant: 'danger',
      confirmLabel: 'Eliminar',
      hideCancel: false,
      onConfirm: async () => {
        try {
          await deleteLessonTask(taskId)
          setTasks((prev) => prev.filter((t) => t.id !== taskId))
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          showAlert('Error al eliminar tarea', 'Error al eliminar tarea: ' + (err instanceof Error ? err.message : String(err)))
        }
      },
    })
  }

  if (loading) {
    return <div className="mt-2 text-xs text-surface-400">Cargando tareas...</div>
  }

  return (
    <div className="mt-3 rounded-xl border border-surface-100 bg-surface-50/70 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-surface-700">
          Tareas ({tasks.length})
        </span>
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="text-xs font-medium text-primary-600 hover:underline"
          >
            + Crear Tarea
          </button>
        )}
      </div>

      {tasks.map((t) => (
        <div key={t.id} className="flex items-start justify-between gap-2 rounded-lg bg-white border border-surface-100 px-3 py-2 text-xs">
          <div>
            <p className="font-medium text-surface-800">{t.title}</p>
            {t.description && <p className="text-surface-500 mt-0.5">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => handleDelete(t.id)}
            className="text-red-500 hover:text-red-700 shrink-0"
            title="Eliminar tarea"
          >
            Eliminar
          </button>
        </div>
      ))}

      {adding && (
        <form onSubmit={handleCreate} className="space-y-2 rounded-lg bg-white border border-surface-200 p-3">
          <input
            type="text"
            required
            placeholder="Título de la tarea..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-xs py-1.5"
          />
          <textarea
            rows={2}
            placeholder="Instrucciones para el estudiante (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field text-xs py-1.5 resize-none"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="btn-secondary text-xs py-1 px-3">
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary text-xs py-1 px-3">
              {saving ? 'Guardando...' : 'Guardar tarea'}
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
