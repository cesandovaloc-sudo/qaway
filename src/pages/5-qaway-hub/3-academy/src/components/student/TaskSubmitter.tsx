import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { getLessonTasks, submitTask, type TaskItem, type Submission } from '@/lib/services/tasks'
import { logActivity } from '@/lib/services/activity'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

interface TaskSubmitterProps {
  lessonId: string
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendiente de revisión', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  approved: { label: 'Aprobado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  needs_revision: { label: 'Por corregir', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
  returned: { label: 'Devuelta', cls: 'bg-red-50 text-red-700 border-red-200' },
}

export default function TaskSubmitter({ lessonId }: TaskSubmitterProps) {
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [submissions, setSubmissions] = useState<Record<string, Submission>>({})
  const [notesByTask, setNotesByTask] = useState<Record<string, string>>({})
  const [urlByTask, setUrlByTask] = useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    title: string
    message: string
    variant?: 'primary' | 'danger' | 'info'
  }>({ open: false, title: '', message: '' })

  useEffect(() => {
    let active = true
    setLoading(true)
    getLessonTasks(lessonId)
      .then(async (rows) => {
        if (!active) return
        setTasks(rows)
        if (!user?.id || rows.length === 0) return
        const { data } = await supabase
          .from('acad_submissions')
          .select('id, task_id, file_url, notes, status, grade, feedback, submitted_at, reviewed_at')
          .eq('student_id', user.id)
          .in('task_id', rows.map((r) => r.id))
          .order('submitted_at', { ascending: false })
        if (!active || !data) return
        const map: Record<string, Submission> = {}
        for (const row of data as unknown as Array<Submission & { task_id: string }>) {
          if (!map[row.task_id]) map[row.task_id] = row
        }
        setSubmissions(map)
      })
      .catch((err) => console.error('Error cargando tareas de la lección:', err))
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [lessonId, user?.id])

  async function handleSubmit(e: FormEvent, taskId: string) {
    e.preventDefault()
    if (!user?.id) return
    const notes = (notesByTask[taskId] || '').trim()
    const fileUrl = (urlByTask[taskId] || '').trim() || null
    if (!notes && !fileUrl) return
    setSubmittingId(taskId)
    try {
      const created = await submitTask(taskId, user.id, { file_url: fileUrl, notes })
      const taskTitle = tasks.find((t) => t.id === taskId)?.title
      void logActivity(
        user.id,
        taskTitle ? `Tarea entregada: ${taskTitle}` : 'Tarea entregada',
        'submission',
        created.id,
        { task_id: taskId },
        tenantId ?? null,
      ).catch(() => {})
      setSubmissions((prev) => ({ ...prev, [taskId]: created }))
      setNotesByTask((prev) => ({ ...prev, [taskId]: '' }))
      setUrlByTask((prev) => ({ ...prev, [taskId]: '' }))
    } catch (err) {
      setDialogState({
        open: true,
        title: 'Error al enviar tarea',
        message: 'No se pudo enviar la tarea: ' + (err instanceof Error ? err.message : String(err)),
        variant: 'danger',
      })
    } finally {
      setSubmittingId(null)
    }
  }

  if (loading || tasks.length === 0) return null

  return (
    <div className="mt-5 space-y-4 border-t border-surface-100 pt-5">
      <h3 className="text-[15px] font-bold text-[#19283b]">Tareas de la lección</h3>
      {tasks.map((task) => {
        const sub = submissions[task.id]
        const badge = sub?.status ? STATUS_BADGE[sub.status] || STATUS_BADGE.pending : null
        return (
          <div key={task.id} className="rounded-xl border border-surface-200 bg-surface-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[14.5px] font-semibold text-[#19283b]">{task.title}</p>
                {task.description && (
                  <p className="mt-1 text-[13.5px] text-surface-600">{task.description}</p>
                )}
                {task.attachment_name && (
                  <p className="mt-1 text-[13px]">
                    <span className="font-semibold text-surface-600">Archivo de la tarea: </span>
                    {task.attachment_url ? (
                      <a
                        href={task.attachment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-primary-600 hover:underline"
                      >
                        {task.attachment_name}
                      </a>
                    ) : (
                      <span className="text-surface-500">{task.attachment_name} · no disponible</span>
                    )}
                  </p>
                )}
              </div>
              {badge && (
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>
                  {badge.label}
                  {typeof sub?.grade === 'number' ? ` · ${sub.grade}/100` : ''}
                </span>
              )}
            </div>

            {sub && (
              <div className="rounded-lg border border-surface-200 bg-white p-3 text-[13px] space-y-1">
                {sub.notes && <p className="text-surface-700"><span className="font-semibold">Tu entrega:</span> {sub.notes}</p>}
                {sub.file_url && <p className="text-primary-600 truncate">{sub.file_url}</p>}
                {sub.feedback && (
                  <p className="mt-1 text-emerald-700">
                    <span className="font-semibold">Retroalimentación docente:</span> {sub.feedback}
                  </p>
                )}
              </div>
            )}

            {(!sub || sub.status === 'needs_revision' || sub.status === 'returned') && (
              <form onSubmit={(e) => handleSubmit(e, task.id)} className="space-y-2.5">
                <input
                  type="url"
                  placeholder="Enlace de entrega (opcional, ej. https://...)"
                  value={urlByTask[task.id] || ''}
                  onChange={(e) => setUrlByTask((prev) => ({ ...prev, [task.id]: e.target.value }))}
                  className="input-field text-[13.5px]"
                />
                <textarea
                  rows={2}
                  required={!urlByTask[task.id]?.trim()}
                  placeholder="Escribe tu respuesta o comentario de entrega..."
                  value={notesByTask[task.id] || ''}
                  onChange={(e) => setNotesByTask((prev) => ({ ...prev, [task.id]: e.target.value }))}
                  className="input-field text-[13.5px] resize-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingId === task.id}
                    className="btn-primary text-xs px-4 py-2"
                  >
                    {submittingId === task.id ? 'Enviando...' : 'Enviar tarea'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )
      })}
      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel="Entendido"
        hideCancel
        onConfirm={() => setDialogState((prev) => ({ ...prev, open: false }))}
        onCancel={() => setDialogState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  )
}
