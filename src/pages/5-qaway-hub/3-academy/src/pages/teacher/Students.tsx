import { useMemo, useState } from 'react'
import {
  Award,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  GraduationCap,
  Search,
  Users,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'

interface TeacherCourse {
  id: string
  title: string
  slug: string
  status: string
}

interface StudentProfile {
  id: string
  full_name: string | null
  avatar_url: string | null
}

interface StudentProgress {
  completed: number
  total: number
  percentage: number
  secondsWatched: number
  lastActivity: string | null
}

interface StudentQuizStats {
  bestScore: number
  avgScore: number | null
  totalQuizzes: number
  completedQuizzes: number
}

interface StudentCourseEntry {
  courseId: string
  courseTitle: string
  courseSlug: string
  status: string
  enrolledAt: string | null
  completedAt: string | null
  progress: StudentProgress
  quiz: StudentQuizStats
}

interface GroupedStudentRow {
  student: StudentProfile
  courses: StudentCourseEntry[]
  avgPercentage: number
  lastActivity: string | null
  statusKind: 'completed' | 'active' | 'inactive'
}

interface StudentData {
  courses: TeacherCourse[]
  students: GroupedStudentRow[]
  certificatesCount: number
  inProgressEnrollments: number
}

type StatusTab = 'all' | 'active' | 'completed' | 'inactive'

const PAGE_SIZE = 10

function timeAgo(dateStr: string | null | undefined) {
  if (!dateStr) return 'Sin registro'
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Hoy'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? 'Hace 1 hora' : `Hace ${hours} horas`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'Hace 1 día' : `Hace ${days} días`
  return new Date(dateStr).toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getInitials(name: string | null | undefined) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

async function loadStudentsData(
  userId: string | undefined,
  tenantId: string | null,
  isAdminScope: boolean
): Promise<StudentData> {
  if (!userId) {
    return { courses: [], students: [], certificatesCount: 0, inProgressEnrollments: 0 }
  }

  let coursesQuery = supabase
    .from('acad_courses')
    .select('id, title, slug, status')
    .order('title')

  coursesQuery = tenantId
    ? coursesQuery.eq('tenant_id', tenantId)
    : coursesQuery.is('tenant_id', null)

  if (!isAdminScope) {
    coursesQuery = coursesQuery.eq('instructor_id', userId)
  }

  const { data: courses, error: coursesError } = await coursesQuery
  if (coursesError) throw coursesError
  if (!courses?.length) {
    return { courses: [], students: [], certificatesCount: 0, inProgressEnrollments: 0 }
  }

  const courseIds = courses.map((c) => c.id)

  type EnrollmentRow = {
    id: string
    status: string
    enrolled_at: string | null
    completed_at: string | null
    course_id: string
    student: StudentProfile
  }
  type LessonRow = { id: string; module: { course_id: string } | null }

  const [enrollRes, lessonsRes, certsRes] = await Promise.all([
    supabase
      .from('acad_enrollments')
      .select(`
        id, status, enrolled_at, completed_at, course_id,
        student:student_id (id, full_name, avatar_url)
      `)
      .in('course_id', courseIds)
      .order('enrolled_at', { ascending: false }),
    supabase
      .from('acad_lessons')
      .select('id, module:module_id!inner(course_id)')
      .in('module.course_id', courseIds)
      .eq('status', 'published'),
    supabase
      .from('acad_certificates')
      .select('id', { count: 'exact', head: true })
      .in('course_id', courseIds),
  ])

  if (enrollRes.error) throw enrollRes.error
  if (lessonsRes.error) throw lessonsRes.error

  const enrollmentRows = (enrollRes.data || []) as unknown as EnrollmentRow[]
  if (!enrollmentRows.length) {
    return {
      courses,
      students: [],
      certificatesCount: certsRes.count || 0,
      inProgressEnrollments: 0,
    }
  }

  const lessonRows = (lessonsRes.data || []) as unknown as LessonRow[]
  const lessonIds = lessonRows.map((l) => l.id)
  const lessonCourseMap: Record<string, string> = {}
  const totalLessonsByCourse: Record<string, number> = {}

  for (const lesson of lessonRows) {
    const cId = lesson.module?.course_id
    if (!cId) continue
    lessonCourseMap[lesson.id] = cId
    totalLessonsByCourse[cId] = (totalLessonsByCourse[cId] || 0) + 1
  }

  let progressRecords: {
    lesson_id: string
    student_id: string
    completed: boolean
    seconds_watched: number
    updated_at: string
  }[] = []
  let quizzes: { id: string; lesson_id: string }[] = []

  if (lessonIds.length > 0) {
    const [progRes, quizRes] = await Promise.all([
      supabase
        .from('acad_progress')
        .select('lesson_id, student_id, completed, seconds_watched, updated_at')
        .in('lesson_id', lessonIds),
      supabase.from('acad_quizzes').select('id, lesson_id').in('lesson_id', lessonIds),
    ])
    if (progRes.error) throw progRes.error
    if (quizRes.error) throw quizRes.error
    progressRecords = (progRes.data || []) as typeof progressRecords
    quizzes = (quizRes.data || []) as typeof quizzes
  }

  const progressMap: Record<
    string,
    { completed: number; total: number; secondsWatched: number; lastActivity: string | null }
  > = {}
  for (const p of progressRecords) {
    const cId = lessonCourseMap[p.lesson_id]
    if (!cId) continue
    const key = `${p.student_id}_${cId}`
    if (!progressMap[key]) {
      progressMap[key] = {
        completed: 0,
        total: totalLessonsByCourse[cId] || 0,
        secondsWatched: 0,
        lastActivity: null,
      }
    }
    if (p.completed) progressMap[key].completed += 1
    progressMap[key].secondsWatched += p.seconds_watched || 0
    if (p.updated_at && (!progressMap[key].lastActivity || p.updated_at > progressMap[key].lastActivity)) {
      progressMap[key].lastActivity = p.updated_at
    }
  }

  const quizLessonMap: Record<string, string> = {}
  const quizIds = quizzes.map((q) => {
    quizLessonMap[q.id] = q.lesson_id
    return q.id
  })

  let attempts: { quiz_id: string; student_id: string; score: number; completed: boolean }[] = []
  if (quizIds.length > 0) {
    const { data: attData } = await supabase
      .from('acad_quiz_attempts')
      .select('quiz_id, student_id, score, completed')
      .in('quiz_id', quizIds)
    attempts = (attData || []) as typeof attempts
  }

  const quizMap: Record<
    string,
    { total: number; bestScore: number; totalScore: number; completed: number }
  > = {}
  for (const att of attempts) {
    const lId = quizLessonMap[att.quiz_id]
    const cId = lId ? lessonCourseMap[lId] : undefined
    if (!cId) continue
    const key = `${att.student_id}_${cId}`
    if (!quizMap[key]) {
      quizMap[key] = { total: 0, bestScore: 0, totalScore: 0, completed: 0 }
    }
    quizMap[key].total += 1
    if (att.score > quizMap[key].bestScore) quizMap[key].bestScore = att.score
    quizMap[key].totalScore += att.score
    if (att.completed) quizMap[key].completed += 1
  }

  const courseMap = new Map(courses.map((c) => [c.id, c]))
  const byStudent = new Map<string, GroupedStudentRow>()
  const seenEnroll = new Set<string>()
  let inProgressEnrollments = 0

  for (const e of enrollmentRows) {
    const studentObj = Array.isArray(e.student) ? e.student[0] : e.student
    if (!studentObj?.id) continue
    const dedupKey = `${studentObj.id}_${e.course_id}`
    if (seenEnroll.has(dedupKey)) continue
    seenEnroll.add(dedupKey)

    const course = courseMap.get(e.course_id)
    if (!course) continue

    const prog = progressMap[dedupKey] || {
      completed: 0,
      total: totalLessonsByCourse[e.course_id] || 0,
      secondsWatched: 0,
      lastActivity: null,
    }
    const pct =
      e.status === 'completed'
        ? 100
        : prog.total > 0
          ? Math.round((prog.completed / prog.total) * 100)
          : 0

    if (e.status !== 'completed') inProgressEnrollments += 1

    const q = quizMap[dedupKey]
    const entry: StudentCourseEntry = {
      courseId: course.id,
      courseTitle: course.title,
      courseSlug: course.slug,
      status: e.status,
      enrolledAt: e.enrolled_at,
      completedAt: e.completed_at,
      progress: { ...prog, percentage: pct },
      quiz: {
        bestScore: q?.bestScore || 0,
        avgScore: q && q.total > 0 ? Math.round(q.totalScore / q.total) : null,
        totalQuizzes: q?.total || 0,
        completedQuizzes: q?.completed || 0,
      },
    }

    const existing = byStudent.get(studentObj.id)
    if (existing) {
      existing.courses.push(entry)
    } else {
      byStudent.set(studentObj.id, {
        student: studentObj,
        courses: [entry],
        avgPercentage: pct,
        lastActivity: prog.lastActivity || e.enrolled_at,
        statusKind: 'inactive',
      })
    }
  }

  const grouped: GroupedStudentRow[] = []
  for (const row of byStudent.values()) {
    const sumPct = row.courses.reduce((acc, c) => acc + c.progress.percentage, 0)
    const avgPercentage = Math.round(sumPct / row.courses.length)
    let latest: string | null = null
    let hasProgress = false
    let allCompleted = true

    for (const c of row.courses) {
      if (c.progress.percentage > 0) hasProgress = true
      if (c.status !== 'completed' && c.progress.percentage < 100) allCompleted = false
      const candidate = c.progress.lastActivity || c.enrolledAt
      if (candidate && (!latest || candidate > latest)) latest = candidate
    }

    grouped.push({
      ...row,
      avgPercentage,
      lastActivity: latest,
      statusKind: allCompleted ? 'completed' : hasProgress ? 'active' : 'inactive',
    })
  }

  return {
    courses,
    students: grouped,
    certificatesCount: certsRes.count || 0,
    inProgressEnrollments,
  }
}

export default function TeacherStudents() {
  const { user, profile, isPlatformAdmin } = useAuth()
  const { tenantId } = useTenant()
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [selectedCourse, setSelectedCourse] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [detailStudent, setDetailStudent] = useState<GroupedStudentRow | null>(null)

  const isAdminScope =
    isPlatformAdmin || profile?.role === 'admin' || profile?.role === 'support'

  const { data, loading, error } = useData(
    () => loadStudentsData(user?.id, tenantId, isAdminScope),
    [user?.id, tenantId, isAdminScope]
  )

  const courses = data?.courses || []
  const students = data?.students || []

  const courseOptions = useMemo(
    () => [
      { value: 'all', label: 'Todos los cursos' },
      ...courses.map((c) => ({ value: c.id, label: c.title })),
    ],
    [courses]
  )

  const counts = useMemo(() => {
    let active = 0
    let completed = 0
    let inactive = 0
    for (const s of students) {
      if (s.statusKind === 'active') active += 1
      else if (s.statusKind === 'completed') completed += 1
      else inactive += 1
    }
    return { total: students.length, active, completed, inactive }
  }, [students])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return students.filter((row) => {
      if (statusTab !== 'all' && row.statusKind !== statusTab) return false
      if (
        selectedCourse !== 'all' &&
        !row.courses.some((c) => c.courseId === selectedCourse)
      ) {
        return false
      }
      if (!q) return true
      return (
        (row.student.full_name || '').toLowerCase().includes(q) ||
        row.courses.some((c) => c.courseTitle.toLowerCase().includes(q))
      )
    })
  }, [students, statusTab, selectedCourse, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function handleExportCsv() {
    if (!filtered.length) return
    const headers = ['Alumno', 'Cursos inscritos', 'Avance (%)', 'Última actividad', 'Estado']
    const rows = filtered.map((r) => [
      `"${(r.student.full_name || 'Sin nombre').replace(/"/g, '""')}"`,
      `"${r.courses.map((c) => c.courseTitle).join('; ').replace(/"/g, '""')}"`,
      `${r.avgPercentage}%`,
      `"${timeAgo(r.lastActivity)}"`,
      r.statusKind === 'completed'
        ? 'Completó'
        : r.statusKind === 'active'
          ? 'Activo'
          : 'Sin actividad',
    ])
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `alumnos-cursos-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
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
        Error al cargar los alumnos de tus cursos
      </div>
    )
  }

  const activePct = counts.total ? Math.round((counts.active / counts.total) * 100) : 0
  const inactivePct = counts.total ? Math.round((counts.inactive / counts.total) * 100) : 0

  const kpiCards = [
    {
      label: 'Alumnos totales',
      value: counts.total,
      pctLabel: null,
      Icon: Users,
      cls: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Activos',
      value: counts.active,
      pctLabel: `${activePct}%`,
      Icon: GraduationCap,
      cls: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Sin actividad',
      value: counts.inactive,
      pctLabel: `${inactivePct}%`,
      Icon: Clock,
      cls: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Cursos en progreso',
      value: data?.inProgressEnrollments ?? 0,
      pctLabel: null,
      Icon: CheckCircle2,
      cls: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Certificaciones otorgadas',
      value: data?.certificatesCount ?? 0,
      pctLabel: null,
      Icon: Award,
      cls: 'bg-amber-50 text-amber-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Encabezado + Exportar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">
              Alumnos de mis cursos
            </h1>
            <p className="text-sm text-surface-500">
              Gestiona, da seguimiento y revisa el avance de tus estudiantes.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="btn-secondary text-sm self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Exportar
        </button>
      </div>

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((k) => {
          const Icon = k.Icon
          return (
            <div key={k.label} className="card p-4 flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.cls}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                    {k.value}
                  </span>
                  {k.pctLabel && (
                    <span className="text-xs font-bold text-surface-500 tabular-nums">
                      {k.pctLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-surface-500 truncate">{k.label}</p>
              </div>
            </div>
          )
        })}
      </section>

      {/* Filtros + Buscador + Selector curso */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todos', count: counts.total },
              { id: 'active', label: 'En progreso', count: counts.active },
              { id: 'completed', label: 'Completaron', count: counts.completed },
              { id: 'inactive', label: 'Sin actividad', count: counts.inactive },
            ] as const
          ).map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusTab(tab.id)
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
              placeholder="Buscar alumno..."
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

      {/* Tabla de alumnos */}
      {paginated.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                  <th className="py-3 pl-4 pr-3">Alumno</th>
                  <th className="py-3 px-3">Curso(s) inscritos</th>
                  <th className="py-3 px-3">Avance</th>
                  <th className="py-3 px-3">Última actividad</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {paginated.map((row) => {
                  const statusBadge =
                    row.statusKind === 'completed'
                      ? 'bg-sky-50 text-sky-700'
                      : row.statusKind === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                  const statusLabel =
                    row.statusKind === 'completed'
                      ? 'Completó'
                      : row.statusKind === 'active'
                        ? 'Activo'
                        : 'Sin actividad'

                  return (
                    <tr
                      key={row.student.id}
                      className="bg-white transition-colors hover:bg-surface-50/70"
                    >
                      <td className="py-3.5 pl-4 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                            {row.student.avatar_url ? (
                              <img
                                src={row.student.avatar_url}
                                alt={row.student.full_name || 'Alumno'}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>{getInitials(row.student.full_name)}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-surface-900 truncate">
                              {row.student.full_name || 'Sin nombre'}
                            </p>
                            <p className="text-xs text-surface-400 truncate">
                              {row.courses[0]?.courseTitle}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-sm font-medium text-surface-700">
                        {row.courses.length} curso{row.courses.length !== 1 ? 's' : ''}
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5 max-w-[180px]">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-100">
                            <div
                              className="h-full rounded-full bg-primary-600 transition-all duration-300"
                              style={{ width: `${row.avgPercentage}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-surface-700 tabular-nums w-9 text-right">
                            {row.avgPercentage}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-surface-500">
                          <Calendar className="h-3.5 w-3.5 text-surface-400" />
                          {timeAgo(row.lastActivity)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}
                        >
                          {statusLabel}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailStudent(row)}
                          aria-label={`Ver detalle de ${row.student.full_name || 'alumno'}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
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
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} alumnos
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
        <div className="card p-12 text-center text-sm text-surface-500">
          {students.length === 0
            ? 'Aún no hay alumnos inscritos en tus cursos.'
            : 'No hay alumnos que coincidan con el filtro aplicado.'}
        </div>
      )}

      {/* Modal de detalle del alumno por curso */}
      {detailStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-surface-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-surface-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                  {detailStudent.student.avatar_url ? (
                    <img
                      src={detailStudent.student.avatar_url}
                      alt={detailStudent.student.full_name || 'Alumno'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{getInitials(detailStudent.student.full_name)}</span>
                  )}
                </div>
                <div>
                  <h2 className="text-base font-bold text-surface-900">
                    {detailStudent.student.full_name || 'Sin nombre'}
                  </h2>
                  <p className="text-xs text-surface-500">
                    {detailStudent.courses.length} curso
                    {detailStudent.courses.length !== 1 ? 's' : ''} inscrito
                    {detailStudent.courses.length !== 1 ? 's' : ''} · Promedio{' '}
                    {detailStudent.avgPercentage}%
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                aria-label="Cerrar detalle"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-500 hover:bg-surface-100 hover:text-surface-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto divide-y divide-surface-100 px-6 py-4">
              {detailStudent.courses.map((c) => (
                <div key={c.courseId} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-surface-900">{c.courseTitle}</p>
                    <span className="text-xs font-bold text-primary-600 tabular-nums">
                      {c.progress.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-100">
                    <div
                      className="h-full rounded-full bg-primary-600"
                      style={{ width: `${c.progress.percentage}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-surface-500">
                    <span>
                      Lecciones: {c.progress.completed}/{c.progress.total}
                    </span>
                    <span>
                      Tiempo visto:{' '}
                      {c.progress.secondsWatched >= 3600
                        ? `${Math.round(c.progress.secondsWatched / 3600)} h`
                        : `${Math.round(c.progress.secondsWatched / 60)} min`}
                    </span>
                    {c.quiz.avgScore !== null && (
                      <span>
                        Quiz promedio: {c.quiz.avgScore}% (mejor {c.quiz.bestScore}%)
                      </span>
                    )}
                    <span>Última actividad: {timeAgo(c.progress.lastActivity || c.enrolledAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
