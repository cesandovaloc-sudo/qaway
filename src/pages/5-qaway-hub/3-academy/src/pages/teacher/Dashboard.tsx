import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  LayoutGrid,
  List,
  Pencil,
  PlusCircle,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'

interface TeacherCourseRow {
  id: string
  title: string
  slug: string
  status: string
  image_url: string | null
  duration: string | null
  created_at: string
  updated_at: string | null
  students: number
  completionPct: number
  statusLabel: string
}

interface RecentActivityItem {
  id: string
  kind: 'submission' | 'enrollment' | 'course_updated' | 'course_created'
  title: string
  subtitle: string
  timestamp: string
}

interface CourseTaskRow {
  id: string
  title: string
  courseTitle: string
  dueDays: number | null
  createdAt: string | null
  pendingCount: number
}

interface TeacherStats {
  activeCourses: number
  totalStudents: number
  pendingSubmissions: number
  reviewedSubmissions: number
}

interface TeacherData {
  stats: TeacherStats
  courses: TeacherCourseRow[]
  activities: RecentActivityItem[]
  tasks: CourseTaskRow[]
}

const COURSE_FILTER_OPTIONS = [
  { value: 'all', label: 'Todos los cursos' },
  { value: 'published', label: 'Activos' },
  { value: 'draft', label: 'Borradores' },
  { value: 'archived', label: 'Archivados' },
]

interface CourseQueryRow {
  id: string
  title: string
  slug: string
  status: string
  image_url: string | null
  duration: string | null
  created_at: string
  updated_at: string | null
}

interface EnrollmentQueryRow {
  id: string
  course_id: string
  student_id: string
  status: string | null
  enrolled_at: string | null
  student: { full_name: string | null } | { full_name: string | null }[] | null
}

interface TaskModuleRef {
  course_id: string
}

interface TaskLessonRef {
  module: TaskModuleRef | TaskModuleRef[] | null
}

interface TaskQueryRow {
  id: string
  title: string
  due_days: number | null
  created_at: string | null
  lesson: TaskLessonRef | TaskLessonRef[] | null
}

interface SubmissionTaskRef {
  id: string
  title: string
  lesson: TaskLessonRef | TaskLessonRef[] | null
}

interface SubmissionQueryRow {
  id: string
  task_id: string
  status: string | null
  submitted_at: string | null
  student: { id: string; full_name: string | null } | { id: string; full_name: string | null }[] | null
  task: SubmissionTaskRef | SubmissionTaskRef[] | null
}

function unwrapOne<T>(val: T | T[] | null | undefined): T | null {
  if (Array.isArray(val)) return val[0] ?? null
  return val ?? null
}

function getCourseIdFromLesson(lessonVal: TaskLessonRef | TaskLessonRef[] | null | undefined): string | undefined {
  const lesson = unwrapOne(lessonVal)
  const mod = unwrapOne(lesson?.module)
  return mod?.course_id
}

async function loadTeacherData(
  userId: string | undefined,
  tenantId: string | null,
  isAdminScope: boolean
): Promise<TeacherData | null> {
  if (!userId) return null

  let coursesQuery = supabase
    .from('acad_courses')
    .select('id, title, slug, status, image_url, duration, created_at, updated_at')
    .order('created_at', { ascending: false })

  coursesQuery = tenantId
    ? coursesQuery.eq('tenant_id', tenantId)
    : coursesQuery.is('tenant_id', null)

  if (!isAdminScope) {
    coursesQuery = coursesQuery.eq('instructor_id', userId)
  }

  const coursesResult = await coursesQuery.overrideTypes<CourseQueryRow[], { merge: false }>()
  if (coursesResult.error) throw coursesResult.error

  const courses = coursesResult.data || []
  const courseIds = courses.map((c) => c.id)

  if (courseIds.length === 0) {
    return {
      stats: { activeCourses: 0, totalStudents: 0, pendingSubmissions: 0, reviewedSubmissions: 0 },
      courses: [],
      activities: [],
      tasks: [],
    }
  }

  const [enrollmentsResult, tasksResult, submissionsResult] = await Promise.all([
    supabase
      .from('acad_enrollments')
      .select('id, course_id, student_id, status, enrolled_at, student:student_id (full_name)')
      .in('course_id', courseIds)
      .order('enrolled_at', { ascending: false })
      .overrideTypes<EnrollmentQueryRow[], { merge: false }>(),
    supabase
      .from('acad_tasks')
      .select('id, title, due_days, created_at, lesson:lesson_id!inner(module:module_id!inner(course_id))')
      .in('lesson.module.course_id', courseIds)
      .order('created_at', { ascending: false })
      .limit(20)
      .overrideTypes<TaskQueryRow[], { merge: false }>(),
    supabase
      .from('acad_submissions')
      .select('id, task_id, status, submitted_at, student:student_id (id, full_name), task:task_id!inner(id, title, lesson:lesson_id!inner(module:module_id!inner(course_id)))')
      .in('task.lesson.module.course_id', courseIds)
      .order('submitted_at', { ascending: false })
      .limit(50)
      .overrideTypes<SubmissionQueryRow[], { merge: false }>(),
  ])

  if (enrollmentsResult.error) throw enrollmentsResult.error
  if (tasksResult.error) throw tasksResult.error
  if (submissionsResult.error) throw submissionsResult.error

  const allEnrollments = enrollmentsResult.data || []
  const tasksData = tasksResult.data || []
  const submissionsData = submissionsResult.data || []

  const courseMap = new Map(courses.map((c) => [c.id, c]))

  const enrollmentCounts: Record<string, { total: number; completed: number }> = {}
  const uniqueStudents = new Set<string>()
  for (const e of allEnrollments) {
    uniqueStudents.add(e.student_id)
    if (!enrollmentCounts[e.course_id]) {
      enrollmentCounts[e.course_id] = { total: 0, completed: 0 }
    }
    enrollmentCounts[e.course_id].total += 1
    if (e.status === 'completed') {
      enrollmentCounts[e.course_id].completed += 1
    }
  }

  const pendingByTask: Record<string, number> = {}
  let pendingSubmissions = 0
  let reviewedSubmissions = 0
  for (const s of submissionsData) {
    if (s.status === 'pending') {
      pendingSubmissions += 1
      pendingByTask[s.task_id] = (pendingByTask[s.task_id] || 0) + 1
    } else if (['reviewed', 'approved', 'returned'].includes(s.status || '')) {
      reviewedSubmissions += 1
    }
  }

  const activities: RecentActivityItem[] = []
  for (const s of submissionsData.slice(0, 6)) {
    const student = unwrapOne(s.student)
    const task = unwrapOne(s.task)
    const courseId = getCourseIdFromLesson(task?.lesson)
    const courseTitle = courseId ? courseMap.get(courseId)?.title : undefined
    if (s.submitted_at) {
      activities.push({
        id: `sub-${s.id}`,
        kind: 'submission',
        title: 'Entrega de tarea',
        subtitle: `${student?.full_name || 'Alumno'} · ${courseTitle || task?.title || 'Curso'}`,
        timestamp: s.submitted_at,
      })
    }
  }

  for (const e of allEnrollments.slice(0, 6)) {
    const studentObj = unwrapOne(e.student)
    const courseTitle = courseMap.get(e.course_id)?.title
    if (e.enrolled_at) {
      activities.push({
        id: `enr-${e.id}`,
        kind: 'enrollment',
        title: 'Nuevo alumno inscrito',
        subtitle: `${studentObj?.full_name || 'Alumno'} · ${courseTitle || 'Curso'}`,
        timestamp: e.enrolled_at,
      })
    }
  }

  for (const c of courses.slice(0, 4)) {
    const isUpdated = Boolean(c.updated_at && c.updated_at !== c.created_at)
    activities.push({
      id: `crs-${c.id}`,
      kind: isUpdated ? 'course_updated' : 'course_created',
      title: isUpdated ? 'Curso actualizado' : 'Curso creado',
      subtitle: c.status === 'draft' ? `${c.title} (Borrador)` : c.title,
      timestamp: c.updated_at || c.created_at,
    })
  }

  activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const taskRows: CourseTaskRow[] = tasksData.slice(0, 6).map((t) => {
    const cId = getCourseIdFromLesson(t.lesson)
    return {
      id: t.id,
      title: t.title,
      courseTitle: (cId && courseMap.get(cId)?.title) || 'Curso',
      dueDays: t.due_days,
      createdAt: t.created_at,
      pendingCount: pendingByTask[t.id] || 0,
    }
  })

  return {
    stats: {
      activeCourses: courses.filter((c) => c.status !== 'archived').length,
      totalStudents: uniqueStudents.size,
      pendingSubmissions,
      reviewedSubmissions,
    },
    courses: courses.map((c) => {
      const counts = enrollmentCounts[c.id] || { total: 0, completed: 0 }
      const completionPct = counts.total > 0 ? Math.round((counts.completed / counts.total) * 100) : 0
      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        status: c.status,
        image_url: c.image_url,
        duration: c.duration,
        created_at: c.created_at,
        updated_at: c.updated_at,
        students: counts.total,
        completionPct,
        statusLabel: c.status === 'published' ? 'Activo' : c.status === 'draft' ? 'Borrador' : 'Archivado',
      }
    }),
    activities: activities.slice(0, 5),
    tasks: taskRows,
  }
}

function timeAgo(dateStr: string | null | undefined) {
  if (!dateStr) return '—'
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Hoy'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? 'Hace 1 hora' : `Hace ${hours} horas`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'Hace 1 día' : `Hace ${days} días`
  return new Date(dateStr).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function TeacherDashboard() {
  const { user, profile, isPlatformAdmin, loading: authLoading } = useAuth()
  const { tenantId, loading: tenantLoading } = useTenant()
  const [courseFilter, setCourseFilter] = useState('all')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const isAdminScope = isPlatformAdmin || profile?.role === 'admin' || profile?.role === 'support'

  const { data, loading, error } = useData(
    () =>
      authLoading || tenantLoading
        ? Promise.resolve<TeacherData | null>(null)
        : loadTeacherData(user?.id, tenantId, isAdminScope),
    [authLoading, tenantLoading, user?.id, tenantId, isAdminScope]
  )

  const courses = data?.courses || []
  const filteredCourses = useMemo(() => {
    if (courseFilter === 'all') return courses
    return courses.filter((c) => c.status === courseFilter)
  }, [courses, courseFilter])

  if (authLoading || tenantLoading || loading || (Boolean(user?.id) && !data && !error)) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar el panel docente
      </div>
    )
  }

  const stats = data?.stats
  const activities = data?.activities || []
  const tasks = data?.tasks || []

  const statCards = [
    { label: 'Cursos activos', value: stats?.activeCourses ?? 0, Icon: BookOpen, color: 'bg-primary-50 text-primary-600' },
    { label: 'Alumnos totales', value: stats?.totalStudents ?? 0, Icon: Users, color: 'bg-primary-50 text-primary-600' },
    { label: 'Tareas pendientes', value: stats?.pendingSubmissions ?? 0, Icon: FileText, color: 'bg-amber-50 text-amber-600' },
    { label: 'Tareas revisadas', value: stats?.reviewedSubmissions ?? 0, Icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Banner superior estándar */}
      <section className="relative overflow-hidden rounded-[10px] border border-primary-200/80 bg-[#dbeafe] p-6">
        <img
          src="/assets/pages/4-academy/banner-mis-cursos.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full sm:w-2/3 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#dbeafe] via-[#eff6ff]/90 to-transparent"
        />

        <div className="relative z-10 max-w-2xl">
          <span className="text-[12px] font-bold tracking-wider text-primary-600 uppercase">
            QAWAY ACADEMY · DOCENTE
          </span>
          <h1 className="section-title mt-1">Panel Docente</h1>
          <p className="section-subtitle mt-1.5 text-surface-700">
            Gestiona tus cursos, alumnos y actividades.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/academy/app/docente/cursos/nuevo" className="btn-primary">
              <PlusCircle className="h-4 w-4" />
              Nuevo curso
            </Link>
            <Link to="/academy/app/docente/cursos" className="btn-secondary">
              <BookOpen className="h-4 w-4" />
              Mis cursos
            </Link>
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {statCards.map((stat) => {
          const StatIcon = stat.Icon
          return (
            <div key={stat.label} className="card p-4 flex items-center gap-3.5">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
                <StatIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">
                  {stat.value}
                </p>
                <p className="text-xs font-medium text-surface-500 truncate">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </section>

      {/* Bloque central 66% / 34% */}
      <section className="grid gap-5 lg:grid-cols-[minmax(0,66fr)_minmax(0,34fr)] lg:items-start">
        {/* Columna izquierda: Mis cursos */}
        <div className="card p-5 space-y-4 min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-surface-900">Mis cursos</h2>
              <p className="text-sm text-surface-500">Administra y da seguimiento a tus cursos.</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-44">
                <AcademySelect
                  ariaLabel="Filtrar cursos"
                  value={courseFilter}
                  options={COURSE_FILTER_OPTIONS}
                  onChange={setCourseFilter}
                />
              </div>
              <div className="inline-flex rounded-lg border border-surface-200 bg-surface-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Vista en cuadrícula"
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'text-surface-500 hover:text-surface-800'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Vista en lista"
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                    viewMode === 'list'
                      ? 'bg-primary-600 text-white shadow-xs'
                      : 'text-surface-500 hover:text-surface-800'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {filteredCourses.length > 0 ? (
            <div className={viewMode === 'grid' ? 'grid gap-3.5 md:grid-cols-2' : 'space-y-2'}>
              {filteredCourses.map((course) => {
                const statusBadge =
                  course.status === 'published'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : course.status === 'draft'
                      ? 'bg-surface-100 text-surface-600 border-surface-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                const dotColor =
                  course.status === 'published'
                    ? 'bg-emerald-500'
                    : course.status === 'draft'
                      ? 'bg-surface-400'
                      : 'bg-red-500'

                if (viewMode === 'list') {
                  return (
                    <div
                      key={course.id}
                      className="flex flex-col gap-2.5 rounded-xl border border-surface-200 bg-white px-3.5 py-2.5 transition-all duration-200 hover:border-primary-200 hover:shadow-sm sm:flex-row sm:items-center sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-surface-100">
                          {course.image_url ? (
                            <img
                              src={course.image_url}
                              alt={course.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-surface-400">
                              <BookOpen className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-surface-900">
                            {course.title}
                          </h3>
                          <p className="truncate text-xs text-surface-400">
                            Última actividad: {timeAgo(course.updated_at || course.created_at)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 sm:shrink-0 sm:flex-nowrap">
                        <div className="flex items-center gap-3 text-xs text-surface-500">
                          <span className="inline-flex items-center gap-1 whitespace-nowrap">
                            <Users className="h-3.5 w-3.5 text-surface-400" />
                            {course.students} alumno{course.students !== 1 ? 's' : ''}
                          </span>
                          {course.duration && (
                            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                              <Clock className="h-3.5 w-3.5 text-surface-400" />
                              {course.duration}
                            </span>
                          )}
                        </div>

                        <div className="flex w-20 shrink-0 items-center gap-1.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-100">
                            <div
                              className="h-full rounded-full bg-primary-600 transition-all duration-300"
                              style={{ width: `${course.completionPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-surface-700 tabular-nums">
                            {course.completionPct}%
                          </span>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusBadge}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                          {course.statusLabel}
                        </span>

                        <Link
                          to={`/academy/app/docente/cursos/${course.slug}`}
                          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100 whitespace-nowrap sm:ml-0"
                        >
                          <span>Gestionar curso</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  )
                }

                return (
                  <div
                    key={course.id}
                    className="rounded-xl border border-surface-200 bg-white p-3.5 transition-all duration-200 hover:border-primary-200 hover:shadow-sm"
                  >
                    <div className="flex gap-3">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-surface-100">
                        {course.image_url ? (
                          <img
                            src={course.image_url}
                            alt={course.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-surface-400">
                            <BookOpen className="h-6 w-6" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-surface-900 line-clamp-2 leading-snug">
                            {course.title}
                          </h3>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusBadge}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
                            {course.statusLabel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-surface-500">
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-surface-400" />
                            {course.students} alumno{course.students !== 1 ? 's' : ''}
                          </span>
                          {course.duration && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-surface-400" />
                              {course.duration}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-100">
                            <div
                              className="h-full rounded-full bg-primary-600 transition-all duration-300"
                              style={{ width: `${course.completionPct}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-surface-700 tabular-nums">
                            {course.completionPct}%
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-surface-100 pt-2.5">
                      <span className="text-xs text-surface-400">
                        Última actividad: {timeAgo(course.updated_at || course.created_at)}
                      </span>
                      <Link
                        to={`/academy/app/docente/cursos/${course.slug}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-700 transition-colors hover:bg-primary-100"
                      >
                        <span>Gestionar curso</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-surface-200 p-8 text-center text-sm text-surface-500">
              No hay cursos en esta vista.
            </div>
          )}
        </div>

        {/* Columna derecha: Actividad reciente + Accesos rápidos */}
        <div className="space-y-5 min-w-0">
          {/* Actividad reciente */}
          <div className="card p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">Actividad reciente</h2>
                <p className="text-xs text-surface-500">Entregas y movimientos de tus cursos.</p>
              </div>
            </div>

            {activities.length > 0 ? (
              <div className="divide-y divide-surface-100">
                {activities.map((item) => {
                  const iconStyle =
                    item.kind === 'submission'
                      ? { Icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' }
                      : item.kind === 'enrollment'
                        ? { Icon: UserPlus, cls: 'bg-primary-50 text-primary-600' }
                        : item.kind === 'course_updated'
                          ? { Icon: Pencil, cls: 'bg-sky-50 text-sky-600' }
                          : { Icon: BookOpen, cls: 'bg-surface-100 text-surface-600' }
                  const ItemIcon = iconStyle.Icon

                  return (
                    <div key={item.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${iconStyle.cls}`}>
                          <ItemIcon className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-surface-900 truncate">{item.title}</p>
                          <p className="text-xs text-surface-500 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs text-surface-400">{timeAgo(item.timestamp)}</span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-surface-400 py-4 text-center">Sin movimientos recientes</p>
            )}
          </div>

          {/* Accesos rápidos */}
          <div className="card p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                <Zap className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">Accesos rápidos</h2>
                <p className="text-xs text-surface-500">Acciones frecuentes de docencia.</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <Link
                to="/academy/app/docente/cursos/nuevo"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-surface-200 bg-surface-50/70 p-3 text-center transition-all hover:border-primary-200 hover:bg-primary-50/60"
              >
                <PlusCircle className="h-6 w-6 text-primary-600" />
                <span className="text-xs font-semibold text-surface-800 leading-tight">Crear curso</span>
              </Link>
              <Link
                to="/academy/app/docente/tareas"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-surface-200 bg-surface-50/70 p-3 text-center transition-all hover:border-primary-200 hover:bg-primary-50/60"
              >
                <ClipboardCheck className="h-6 w-6 text-primary-600" />
                <span className="text-xs font-semibold text-surface-800 leading-tight">Revisar tareas</span>
              </Link>
              <Link
                to="/academy/app/docente/alumnos"
                className="flex flex-col items-center justify-center gap-2 rounded-xl border border-surface-200 bg-surface-50/70 p-3 text-center transition-all hover:border-primary-200 hover:bg-primary-50/60"
              >
                <Users className="h-6 w-6 text-primary-600" />
                <span className="text-xs font-semibold text-surface-800 leading-tight">Ver alumnos</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Bloque inferior: Tareas y actividades */}
      <section className="card p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <Calendar className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-surface-900">Actividades y tareas</h2>
              <p className="text-xs text-surface-500">Tareas activas registradas en tus cursos.</p>
            </div>
          </div>
          <Link
            to="/academy/app/docente/tareas"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700"
          >
            <span>Ver tareas</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {tasks.length > 0 ? (
          <div className="divide-y divide-surface-100">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-2.5 min-w-0 sm:flex-1">
                  <FileText className="h-4 w-4 shrink-0 text-primary-600" />
                  <span className="text-sm font-semibold text-surface-900 truncate">{task.title}</span>
                </div>
                <span className="text-sm text-surface-600 truncate sm:w-56">{task.courseTitle}</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-surface-500 sm:w-36">
                  <Calendar className="h-3.5 w-3.5 text-surface-400" />
                  {task.dueDays ? `Plazo: ${task.dueDays} días` : timeAgo(task.createdAt)}
                </span>
                <div className="sm:w-32 sm:text-right">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      task.pendingCount > 0
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-primary-50 text-primary-700'
                    }`}
                  >
                    {task.pendingCount > 0
                      ? `${task.pendingCount} por revisar`
                      : 'Activa'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-surface-200 p-6 text-center text-sm text-surface-400">
            No hay tareas registradas en tus cursos todavía.
          </div>
        )}
      </section>
    </div>
  )
}
