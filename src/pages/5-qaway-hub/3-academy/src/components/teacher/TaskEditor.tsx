import { useEffect, useState, type FormEvent } from 'react'
import { getLessonTasks, createLessonTask, deleteLessonTask, type TaskItem } from '@/lib/services/tasks'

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
      alert('Error al crear tarea: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(taskId: string) {
    if (!confirm('¿Eliminar esta tarea?')) return
    try {
      await deleteLessonTask(taskId)
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
    } catch (err) {
      alert('Error al eliminar tarea: ' + (err instanceof Error ? err.message : String(err)))
    }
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
    </div>
  )
}
