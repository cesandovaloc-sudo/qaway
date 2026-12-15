import { useMemo, useState } from 'react'
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  Paperclip,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { reviewSubmission } from '@/lib/services/tasks'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'

interface TeacherCourse {
  id: string
  title: string
}

interface SubmissionRow {
  id: string
  status: string | null
  grade: string | null
  file_url: string | null
  notes: string | null
  feedback: string | null
  submitted_at: string | null
  reviewed_at: string | null
  taskTitle: string
  courseId: string
  courseTitle: string
  studentName: string
}

interface TaskReviewData {
  courses: TeacherCourse[]
  submissions: SubmissionRow[]
}

type StatusFilter = 'all' | 'pending' | 'reviewed' | 'approved' | 'returned'

const PAGE_SIZE = 10

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-amber-50 text-amber-700' },
  reviewed: { label: 'Por corregir', cls: 'bg-sky-50 text-sky-700' },
  approved: { label: 'Aprobada', cls: 'bg-emerald-50 text-emerald-700' },
  returned: { label: 'Devuelta', cls: 'bg-red-50 text-red-700' },
}

function timeAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Hoy'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? 'Hace 1 h' : `Hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'Hace 1 d' : `Hace ${days} d`
  return new Date(dateStr).toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function loadSubmissionsData(
  userId: string | undefined,
  tenantId: string | null,
  isAdminScope: boolean
): Promise<TaskReviewData> {
  if (!userId) return { courses: [], submissions: [] }

  let coursesQ = supabase
    .from('acad_courses')
    .select('id, title')
    .order('title')

  coursesQ = tenantId ? coursesQ.eq('tenant_id', tenantId) : coursesQ.is('tenant_id', null)
  if (!isAdminScope) {
    coursesQ = coursesQ.eq('instructor_id', userId)
  }

  const { data: coursesData, error: coursesError } = await coursesQ
  if (coursesError) throw coursesError

  const courses = coursesData || []
  if (!courses.length) return { courses: [], submissions: [] }

  const courseIds = courses.map((c) => c.id)
  const courseMap = new Map(courses.map((c) => [c.id, c.title]))

  const { data: modulesData, error: modErr } = await supabase
    .from('acad_modules')
    .select('id, course_id')
    .in('course_id', courseIds)
  if (modErr) throw modErr

  const moduleCourseMap = new Map<string, string>()
  const moduleIds: string[] = []
  for (const m of modulesData || []) {
    moduleCourseMap.set(m.id, m.course_id)
    moduleIds.push(m.id)
  }
  if (!moduleIds.length) return { courses, submissions: [] }

  const { data: lessonsData, error: lessErr } = await supabase
    .from('acad_lessons')
    .select('id, module_id')
    .in('module_id', moduleIds)
  if (lessErr) throw lessErr

  const lessonCourseMap = new Map<string, string>()
  const lessonIds: string[] = []
  for (const l of lessonsData || []) {
    const cId = moduleCourseMap.get(l.module_id)
    if (cId) lessonCourseMap.set(l.id, cId)
    lessonIds.push(l.id)
  }
  if (!lessonIds.length) return { courses, submissions: [] }

  const { data: tasksData, error: tasksErr } = await supabase
    .from('acad_tasks')
    .select('id, title, lesson_id')
    .in('lesson_id', lessonIds)
  if (tasksErr) throw tasksErr

  const taskInfoMap = new Map<string, { title: string; courseId: string }>()
  const taskIds: string[] = []
  for (const t of tasksData || []) {
    const cId = lessonCourseMap.get(t.lesson_id)
    if (cId) {
      taskInfoMap.set(t.id, { title: t.title, courseId: cId })
      taskIds.push(t.id)
    }
  }
  if (!taskIds.length) return { courses, submissions: [] }

  const { data: subsData, error: subsErr } = await supabase
    .from('acad_submissions')
    .select(`
      id, task_id, status, grade, file_url, notes, feedback, submitted_at, reviewed_at,
      student:student_id (id, full_name)
    `)
    .in('task_id', taskIds)
    .order('submitted_at', { ascending: false })
    .limit(200)

  if (subsErr) throw subsErr

  const submissions: SubmissionRow[] = (subsData || []).map((raw) => {
    const s = raw as unknown as {
      id: string
      task_id: string
      status: string | null
      grade: string | null
      file_url: string | null
      notes: string | null
      feedback: string | null
      submitted_at: string | null
      reviewed_at: string | null
      student: { id: string; full_name: string | null } | { id: string; full_name: string | null }[] | null
    }
    const studentObj = Array.isArray(s.student) ? s.student[0] : s.student
    const tInfo = taskInfoMap.get(s.task_id)
    const courseId = tInfo?.courseId || ''
    return {
      id: s.id,
      status: s.status,
      grade: s.grade,
      file_url: s.file_url,
      notes: s.notes,
      feedback: s.feedback,
      submitted_at: s.submitted_at,
      reviewed_at: s.reviewed_at,
      taskTitle: tInfo?.title || 'Tarea',
      courseId,
      courseTitle: courseMap.get(courseId) || 'Curso',
      studentName: studentObj?.full_name || 'Sin nombre',
    }
  })

  return { courses, submissions }
}

export default function TaskReview() {
  const { user, profile, isPlatformAdmin } = useAuth()
  const { tenantId } = useTenant()
  const isAdminScope =
    isPlatformAdmin || profile?.role === 'admin' || profile?.role === 'support'

  const { data, loading, error, refetch } = useData(
    () => loadSubmissionsData(user?.id, tenantId, isAdminScope),
    [user?.id, tenantId, isAdminScope]
  )

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [selectedCourse, setSelectedCourse] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [reviewingSubmission, setReviewingSubmission] = useState<SubmissionRow | null>(null)
  const [reviewForm, setReviewForm] = useState({ grade: 'Aprobado', feedback: '' })
  const [reviewing, setReviewing] = useState(false)
  const [dialogState, setDialogState] = useState<{
    open: boolean
    title: string
    message: string
    variant?: 'primary' | 'danger' | 'info'
  }>({ open: false, title: '', message: '' })

  const courses = data?.courses || []
  const submissions = data?.submissions || []

  const courseOptions = useMemo(
    () => [
      { value: 'all', label: 'Todos los cursos' },
      ...courses.map((c) => ({ value: c.id, label: c.title })),
    ],
    [courses]
  )

  const counts = useMemo(() => {
    let pending = 0
    let reviewed = 0
    let approved = 0
    let returned = 0
    for (const s of submissions) {
      if (s.status === 'pending') pending += 1
      else if (s.status === 'reviewed') reviewed += 1
      else if (s.status === 'approved') approved += 1
      else if (s.status === 'returned') returned += 1
    }
    return { total: submissions.length, pending, reviewed, approved, returned }
  }, [submissions])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return submissions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (selectedCourse !== 'all' && s.courseId !== selectedCourse) return false
      if (!q) return true
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.taskTitle.toLowerCase().includes(q) ||
        s.courseTitle.toLowerCase().includes(q)
      )
    })
  }, [submissions, statusFilter, selectedCourse, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  async function handleReview() {
    if (!reviewingSubmission) return
    setReviewing(true)
    try {
      await reviewSubmission(reviewingSubmission.id, {
        status:
          reviewForm.grade === 'Aprobado'
            ? 'approved'
            : reviewForm.grade === 'Devuelta'
              ? 'returned'
              : 'reviewed',
        grade: null,
        feedback: reviewForm.feedback.trim(),
      })
      setReviewingSubmission(null)
      setReviewForm({ grade: 'Aprobado', feedback: '' })
      refetch()
    } catch (err) {
      setDialogState({
        open: true,
        title: 'Error al revisar',
        message: 'Error al revisar: ' + (err instanceof Error ? err.message : String(err)),
        variant: 'danger',
      })
    } finally {
      setReviewing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar las entregas
      </div>
    )
  }

  const kpiCards = [
    { label: 'Entregas totales', value: counts.total, Icon: FileText, cls: 'bg-primary-50 text-primary-600' },
    { label: 'Pendientes de revisión', value: counts.pending, Icon: Clock, cls: 'bg-amber-50 text-amber-600' },
    { label: 'Aprobadas', value: counts.approved, Icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
    { label: 'Por corregir / Devueltas', value: counts.reviewed + counts.returned, Icon: RotateCcw, cls: 'bg-sky-50 text-sky-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <ClipboardCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-900">
            Tareas y entregas
          </h1>
          <p className="text-sm text-surface-500">
            Revisa, califica y da retroalimentación a las entregas de tus alumnos.
          </p>
        </div>
      </div>

      {/* 4 KPIs */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpiCards.map((k) => {
          const Icon = k.Icon
          return (
            <div key={k.label} className="card p-4 flex items-center gap-3.5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${k.cls}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">
                  {k.value}
                </p>
                <p className="text-xs font-medium text-surface-500 truncate">{k.label}</p>
              </div>
            </div>
          )
        })}
      </section>

      {/* Filtros + Buscador + Curso */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todas', count: counts.total },
              { id: 'pending', label: 'Pendientes', count: counts.pending },
              { id: 'reviewed', label: 'Por corregir', count: counts.reviewed },
              { id: 'approved', label: 'Aprobadas', count: counts.approved },
              { id: 'returned', label: 'Devueltas', count: counts.returned },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.id)
                  setPage(1)
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums">({tab.count})</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar alumno o tarea..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por curso"
              value={selectedCourse}
              options={courseOptions}
              onChange={(v) => {
                setSelectedCourse(v)
                setPage(1)
              }}
            />
          </div>
        </div>
      </div>

      {/* Tabla de entregas */}
      {paginated.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                  <th className="py-3 pl-4 pr-3">Tarea / Actividad</th>
                  <th className="py-3 px-3">Alumno</th>
                  <th className="py-3 px-3">Curso</th>
                  <th className="py-3 px-3">Enviada</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {paginated.map((s) => {
                  const meta = STATUS_META[s.status || ''] || {
                    label: s.status || '—',
                    cls: 'bg-surface-100 text-surface-600',
                  }
                  return (
                    <tr key={s.id} className="bg-white transition-colors hover:bg-surface-50/70">
                      <td className="py-3.5 pl-4 pr-3">
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-surface-900 truncate">
                              {s.taskTitle}
                            </p>
                            {s.file_url && (
                              <span className="inline-flex items-center gap-1 text-xs text-primary-600">
                                <Paperclip className="h-3 w-3" />
                                Archivo adjunto
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-100 text-xs font-bold text-surface-700">
                            {s.studentName.charAt(0).toUpperCase()}
                          </span>
                          <span className="text-sm font-medium text-surface-900 truncate">
                            {s.studentName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-sm text-surface-600 truncate max-w-[200px]">
                        {s.courseTitle}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-surface-500">
                          <Calendar className="h-3.5 w-3.5 text-surface-400" />
                          {timeAgo(s.submitted_at)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setReviewingSubmission(s)
                            setReviewForm({
                              grade:
                                s.status === 'returned'
                                  ? 'Devuelta'
                                  : s.status === 'reviewed'
                                    ? 'Corregir'
                                    : 'Aprobado',
                              feedback: s.feedback || '',
                            })
                          }}
                          className={
                            s.status === 'pending'
                              ? 'btn-primary text-xs px-3 py-1.5 cursor-pointer'
                              : 'btn-secondary text-xs px-3 py-1.5 cursor-pointer'
                          }
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {s.status === 'pending' ? 'Revisar' : 'Ver'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-100 px-4 py-3 text-xs text-surface-500">
              <span>
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} entregas
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-semibold text-surface-700 tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-3">
            <ClipboardCheck className="h-7 w-7" />
          </span>
          <h3 className="text-base font-bold text-surface-900">
            {submissions.length === 0
              ? 'No hay entregas aún'
              : 'No hay entregas con este filtro'}
          </h3>
          <p className="mt-1 text-sm text-surface-500">
            {statusFilter === 'pending'
              ? 'Todas las entregas han sido revisadas.'
              : 'Las entregas enviadas por tus alumnos aparecerán aquí.'}
          </p>
        </div>
      )}

      {/* Modal de revisión (conserva flujo completo de calificación) */}
      {reviewingSubmission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => !reviewing && setReviewingSubmission(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-surface-200 bg-white shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-surface-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-surface-900">Revisar entrega</h2>
              <button
                type="button"
                onClick={() => setReviewingSubmission(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-100 hover:text-surface-600 cursor-pointer"
                disabled={reviewing}
                aria-label="Cerrar modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="flex items-center gap-3 rounded-xl bg-surface-50 p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-base font-bold text-primary-700">
                  {reviewingSubmission.studentName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-surface-900 truncate">
                    {reviewingSubmission.studentName}
                  </p>
                  <p className="text-sm text-surface-600 truncate">
                    {reviewingSubmission.taskTitle}
                  </p>
                  <p className="text-xs text-surface-400 truncate">
                    {reviewingSubmission.courseTitle}
                  </p>
                </div>
              </div>

              {reviewingSubmission.file_url && (
                <div>
                  <label className="label-field text-xs mb-1.5">Archivo adjunto</label>
                  <a
                    href={reviewingSubmission.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 rounded-lg border border-surface-200 bg-white px-4 py-3 text-sm font-medium text-primary-600 hover:bg-primary-50 transition-colors"
                  >
                    <Paperclip className="h-4 w-4" />
                    Ver archivo adjunto
                    <span className="ml-auto text-xs text-surface-400">↗</span>
                  </a>
                </div>
              )}

              {reviewingSubmission.notes && (
                <div>
                  <label className="label-field text-xs mb-1.5">Notas del estudiante</label>
                  <div className="rounded-lg border border-surface-200 bg-surface-50 px-4 py-3 text-sm text-surface-700 italic">
                    &ldquo;{reviewingSubmission.notes}&rdquo;
                  </div>
                </div>
              )}

              <div>
                <label className="label-field text-xs mb-1.5">Calificación</label>
                <div className="grid grid-cols-3 gap-2">
                  {['Aprobado', 'Corregir', 'Devuelta'].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, grade: g }))}
                      className={`rounded-lg border-2 px-4 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                        reviewForm.grade === g
                          ? g === 'Aprobado'
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : g === 'Corregir'
                              ? 'border-amber-500 bg-amber-50 text-amber-700'
                              : 'border-red-500 bg-red-50 text-red-700'
                          : 'border-surface-200 bg-white text-surface-600 hover:border-surface-300 hover:bg-surface-50'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label-field text-xs mb-1.5">Feedback para el estudiante</label>
                <textarea
                  value={reviewForm.feedback}
                  onChange={(e) => setReviewForm((f) => ({ ...f, feedback: e.target.value }))}
                  className="input-field min-h-[100px] resize-y text-sm"
                  placeholder="Escribe sugerencias, correcciones o comentarios…"
                  rows={4}
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-surface-200 px-6 py-4">
              <span className="text-xs text-surface-400">
                {reviewingSubmission.submitted_at &&
                  `Entregado ${new Date(reviewingSubmission.submitted_at).toLocaleDateString('es-PE', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReviewingSubmission(null)}
                  className="btn-ghost text-sm px-4 py-2 cursor-pointer"
                  disabled={reviewing}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleReview}
                  disabled={reviewing}
                  className="btn-primary text-sm px-6 py-2 cursor-pointer"
                >
                  {reviewing ? 'Guardando…' : 'Guardar revisión'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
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
