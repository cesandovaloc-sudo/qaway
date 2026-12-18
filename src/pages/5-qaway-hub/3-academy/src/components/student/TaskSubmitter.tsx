import { useEffect, useState, type FormEvent } from 'react'
import { Calendar, Download, FileCheck2, Paperclip } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import {
  getLessonTasks,
  getTaskSolutionDownload,
  normalizeSubmissionStatus,
  submitTask,
  type Submission,
  type SubmissionStatus,
  type TaskItem,
} from '@/lib/services/tasks'
import { logActivity } from '@/lib/services/activity'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

interface TaskSubmitterProps {
  lessonId: string
}

const STATUS_BADGE: Record<SubmissionStatus, { label: string; cls: string }> = {
  pending: { label: 'Pendiente de revisión', cls: 'badge-warning' },
  approved: { label: 'Aprobado', cls: 'badge-success' },
  needs_changes: { label: 'Por corregir', cls: 'badge-warning' },
  rejected: { label: 'Devuelta', cls: 'badge-danger' },
}

function formatSubmittedAt(value?: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TaskSubmitter({ lessonId }: TaskSubmitterProps) {
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const [tasks, setTasks] = useState<TaskItem[]>([])
  const [submissions, setSubmissions] = useState<Record<string, Submission>>({})
  const [notesByTask, setNotesByTask] = useState<Record<string, string>>({})
  const [urlByTask, setUrlByTask] = useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [downloadingSolutionId, setDownloadingSolutionId] = useState<string | null>(null)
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
    if (fileUrl && !/^https?:\/\//i.test(fileUrl)) {
      setDialogState({
        open: true,
        title: 'Enlace no válido',
        message: 'El enlace de entrega debe empezar con http:// o https://.',
        variant: 'danger',
      })
      return
    }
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

  async function handleDownloadSolution(taskId: string) {
    setDownloadingSolutionId(taskId)
    try {
      const result = await getTaskSolutionDownload(taskId)
      if (!result?.url) {
        setDialogState({
          open: true,
          title: 'Resolución aún no disponible',
          message:
            'La resolución modelo todavía no está habilitada para tu cuenta. Verifica haber entregado la tarea o espera la revisión docente.',
          variant: 'info',
        })
        return
      }
      window.open(result.url, '_blank', 'noopener,noreferrer')
    } catch {
      setDialogState({
        open: true,
        title: 'No se pudo descargar',
        message: 'Ocurrió un problema al obtener la resolución modelo. Inténtalo nuevamente en unos momentos.',
        variant: 'danger',
      })
    } finally {
      setDownloadingSolutionId(null)
    }
  }

  if (loading || tasks.length === 0) return null

  return (
    <div className="mt-5 space-y-4 border-t border-surface-100 pt-5">
      <h3 className="card-title">Tareas de la lección</h3>
      {tasks.map((task) => {
        const sub = submissions[task.id]
        const status = sub ? normalizeSubmissionStatus(sub.status) : null
        const badge = status ? STATUS_BADGE[status] : null
        const canResubmit = !sub || status === 'needs_changes' || status === 'rejected'
        const solutionVisibility = task.solution_visibility ?? 'after_submit'
        const isReviewed = Boolean(sub && (sub.reviewed_at || (status && status !== 'pending')))
        const canDownloadSolution =
          Boolean(task.has_solution) &&
          (solutionVisibility === 'after_review' ? isReviewed : Boolean(sub))
        return (
          <div key={task.id} className="card-soft space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="card-title">{task.title}</p>
                {task.description && (
                  <p className="mt-1 content-list-item whitespace-pre-line">{task.description}</p>
                )}
                {(task.due_days ?? 0) > 0 && (
                  <p className="content-meta mt-1 inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Plazo sugerido: {task.due_days} {task.due_days === 1 ? 'día' : 'días'}
                  </p>
                )}
                {task.attachment_name && (
                  <p className="content-meta mt-1.5 inline-flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-semibold text-surface-600">Archivo de la tarea:</span>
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
                      <span>{task.attachment_name} · no disponible</span>
                    )}
                  </p>
                )}
              </div>
              {badge && (
                <span className={badge.cls}>
                  {badge.label}
                  {sub?.grade ? ` · ${sub.grade}` : ''}
                </span>
              )}
            </div>

            {sub && (
              <div className="rounded-lg border border-surface-200 bg-white p-3 text-[13px] space-y-1">
                {sub.notes && (
                  <p className="text-surface-700">
                    <span className="font-semibold">Tu entrega:</span> {sub.notes}
                  </p>
                )}
                {sub.file_url && (
                  <a
                    href={sub.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate font-medium text-primary-600 hover:underline"
                  >
                    {sub.file_url}
                  </a>
                )}
                {sub.feedback && (
                  <p className="mt-1 text-emerald-700">
                    <span className="font-semibold">Retroalimentación docente:</span> {sub.feedback}
                  </p>
                )}
                {sub.submitted_at && (
                  <p className="content-meta pt-1">Enviada: {formatSubmittedAt(sub.submitted_at)}</p>
                )}
              </div>
            )}

            {task.has_solution && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary-100 bg-primary-50/50 px-3 py-2.5">
                <div className="flex items-center gap-2 text-[13px] text-surface-700">
                  <FileCheck2 className="h-4 w-4 shrink-0 text-primary-600" />
                  <span>
                    {canDownloadSolution
                      ? 'Resolución modelo disponible.'
                      : solutionVisibility === 'after_review'
                        ? 'Resolución modelo disponible tras la revisión docente.'
                        : 'Resolución modelo disponible al entregar la tarea.'}
                  </span>
                </div>
                {canDownloadSolution && (
                  <button
                    type="button"
                    onClick={() => handleDownloadSolution(task.id)}
                    disabled={downloadingSolutionId === task.id}
                    className="btn-secondary btn-sm"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingSolutionId === task.id ? 'Obteniendo...' : 'Descargar resolución modelo'}
                  </button>
                )}
              </div>
            )}

            {canResubmit && (
              <form onSubmit={(e) => handleSubmit(e, task.id)} className="space-y-2.5">
                <input
                  type="url"
                  placeholder="Enlace de entrega (opcional, ej. https://...)"
                  value={urlByTask[task.id] || ''}
                  onChange={(e) => setUrlByTask((prev) => ({ ...prev, [task.id]: e.target.value }))}
                  className="input-field text-[13px]"
                />
                <textarea
                  rows={3}
                  required={!urlByTask[task.id]?.trim()}
                  placeholder="Escribe tu respuesta o comentario de entrega..."
                  value={notesByTask[task.id] || ''}
                  onChange={(e) => setNotesByTask((prev) => ({ ...prev, [task.id]: e.target.value }))}
                  className="input-field acad-desc-textarea text-[13px] py-2"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingId === task.id}
                    className="btn-primary btn-sm"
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
