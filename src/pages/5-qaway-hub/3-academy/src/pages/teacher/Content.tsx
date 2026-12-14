import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Minus,
  Play,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'

interface RawLesson {
  id: string
  title: string
  sort_order: number | null
  status: string | null
  duration: string | null
  video_url: string | null
  transcript_status: string | null
}

interface RawModule {
  id: string
  title: string
  sort_order: number | null
  lessons: RawLesson[] | null
}

interface RawCourse {
  id: string
  title: string
  slug: string
  status: string | null
  image_url: string | null
  duration: string | null
  modules: RawModule[] | null
}

interface EnrichedLesson extends RawLesson {
  courseId: string
  courseTitle: string
  courseSlug: string
  moduleTitle: string
  moduleId: string
  resourceCount: number
  hasQuiz: boolean
  quizId: string | null
  questionCount: number
  hasVideo: boolean
  hasTranscript: boolean
}

interface EnrichedModule extends RawModule {
  lessons: EnrichedLesson[]
}

interface EnrichedCourse extends RawCourse {
  modules: EnrichedModule[]
  studentsCount: number
  totalLessons: number
  videoCount: number
  resourceLessonsCount: number
  quizLessonsCount: number
  transcriptCount: number
  publishedCount: number
  hasMissing: boolean
}

interface ContentStats {
  totalCourses: number
  totalLessons: number
  publishedLessons: number
  withResources: number
  withQuiz: number
  withVideo: number
}

interface ContentDashboard {
  courses: EnrichedCourse[]
  stats: ContentStats
}

type ReadinessFilter = 'all' | 'missing' | 'complete'

const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'published', label: 'Publicados' },
  { value: 'review', label: 'En revisión' },
  { value: 'draft', label: 'Borradores' },
]

async function loadContentDashboard(
  userId: string | undefined,
  tenantId: string | null,
  isAdminScope: boolean
): Promise<ContentDashboard> {
  const emptyStats: ContentStats = {
    totalCourses: 0,
    totalLessons: 0,
    publishedLessons: 0,
    withResources: 0,
    withQuiz: 0,
    withVideo: 0,
  }
  if (!userId) return { courses: [], stats: emptyStats }

  let query = supabase
    .from('acad_courses')
    .select(`
      id, title, slug, status, image_url, duration,
      modules:acad_modules (
        id, title, sort_order,
        lessons:acad_lessons (
          id, title, sort_order, status, duration, video_url, transcript_status
        )
      )
    `)
    .order('title')

  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
  if (!isAdminScope) {
    query = query.eq('instructor_id', userId)
  }

  const { data: coursesData, error: coursesError } = await query
  if (coursesError) throw coursesError

  const rawCourses = (coursesData || []) as unknown as RawCourse[]
  if (!rawCourses.length) return { courses: [], stats: emptyStats }

  const courseIds = rawCourses.map((c) => c.id)
  const lessonIds: string[] = []
  for (const course of rawCourses) {
    for (const mod of course.modules || []) {
      for (const lesson of mod.lessons || []) {
        lessonIds.push(lesson.id)
      }
    }
  }

  const [enrollmentsRes, resourcesRes, quizzesRes] = await Promise.all([
    supabase.from('acad_enrollments').select('course_id').in('course_id', courseIds),
    lessonIds.length > 0
      ? supabase.from('acad_resources').select('lesson_id, id').in('lesson_id', lessonIds)
      : Promise.resolve({ data: [] as { lesson_id: string; id: string }[], error: null }),
    lessonIds.length > 0
      ? supabase.from('acad_quizzes').select('id, lesson_id').in('lesson_id', lessonIds)
      : Promise.resolve({ data: [] as { id: string; lesson_id: string }[], error: null }),
  ])

  const studentCounts: Record<string, number> = {}
  for (const e of enrollmentsRes.data || []) {
    studentCounts[e.course_id] = (studentCounts[e.course_id] || 0) + 1
  }

  const resourceCountMap: Record<string, number> = {}
  for (const r of (resourcesRes.data as { lesson_id: string; id: string }[]) || []) {
    resourceCountMap[r.lesson_id] = (resourceCountMap[r.lesson_id] || 0) + 1
  }

  const quizMap: Record<string, string> = {}
  const quizIds: string[] = []
  for (const q of (quizzesRes.data as { id: string; lesson_id: string }[]) || []) {
    quizMap[q.lesson_id] = q.id
    quizIds.push(q.id)
  }

  const questionCountMap: Record<string, number> = {}
  if (quizIds.length > 0) {
    const { data: questionsData } = await supabase
      .from('acad_quiz_questions')
      .select('quiz_id')
      .in('quiz_id', quizIds)
    for (const q of (questionsData as { quiz_id: string }[]) || []) {
      questionCountMap[q.quiz_id] = (questionCountMap[q.quiz_id] || 0) + 1
    }
  }

  let totalLessons = 0
  let publishedLessons = 0
  let withResources = 0
  let withQuiz = 0
  let withVideo = 0

  const enrichedCourses: EnrichedCourse[] = rawCourses.map((course) => {
    let cLessons = 0
    let cVideo = 0
    let cResources = 0
    let cQuiz = 0
    let cTranscript = 0
    let cPublished = 0

    const modules: EnrichedModule[] = (course.modules || [])
      .slice()
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map((mod) => {
        const lessons: EnrichedLesson[] = (mod.lessons || [])
          .slice()
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
          .map((lesson) => {
            const rCount = resourceCountMap[lesson.id] || 0
            const qId = quizMap[lesson.id] || null
            const hasQ = Boolean(qId)
            const hasVid = Boolean(lesson.video_url)
            const hasTrans =
              lesson.transcript_status !== 'none' && lesson.transcript_status !== null

            cLessons += 1
            totalLessons += 1
            if (hasVid) {
              cVideo += 1
              withVideo += 1
            }
            if (rCount > 0) {
              cResources += 1
              withResources += 1
            }
            if (hasQ) {
              cQuiz += 1
              withQuiz += 1
            }
            if (hasTrans) cTranscript += 1
            if (lesson.status === 'published') {
              cPublished += 1
              publishedLessons += 1
            }

            return {
              ...lesson,
              courseId: course.id,
              courseTitle: course.title,
              courseSlug: course.slug,
              moduleTitle: mod.title,
              moduleId: mod.id,
              resourceCount: rCount,
              hasQuiz: hasQ,
              quizId: qId,
              questionCount: qId ? questionCountMap[qId] || 0 : 0,
              hasVideo: hasVid,
              hasTranscript: hasTrans,
            }
          })

        return { ...mod, lessons }
      })

    const hasMissing =
      cLessons === 0 || cVideo < cLessons || cPublished < cLessons

    return {
      ...course,
      modules,
      studentsCount: studentCounts[course.id] || 0,
      totalLessons: cLessons,
      videoCount: cVideo,
      resourceLessonsCount: cResources,
      quizLessonsCount: cQuiz,
      transcriptCount: cTranscript,
      publishedCount: cPublished,
      hasMissing,
    }
  })

  return {
    courses: enrichedCourses,
    stats: {
      totalCourses: enrichedCourses.length,
      totalLessons,
      publishedLessons,
      withResources,
      withQuiz,
      withVideo,
    },
  }
}

function pct(part: number, total: number) {
  if (!total) return 0
  return Math.round((part / total) * 100)
}

function MetricCell({ count, total }: { count: number; total: number }) {
  const percentage = pct(count, total)
  const tone =
    total === 0
      ? 'text-surface-400'
      : percentage === 100
        ? 'text-emerald-600'
        : percentage >= 50
          ? 'text-amber-600'
          : 'text-red-500'

  return (
    <div className="flex flex-col items-center justify-center leading-tight">
      <div className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${tone}`}>
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>
          {count}/{total}
        </span>
      </div>
      <span className="text-[11px] text-surface-400 tabular-nums">{percentage}%</span>
    </div>
  )
}

function LessonCheck({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
      <CheckCircle2 className="h-3.5 w-3.5" />
    </span>
  ) : (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-surface-100 text-surface-400">
      <Minus className="h-3 w-3" />
    </span>
  )
}

export default function TeacherContent() {
  const { user, profile, isPlatformAdmin } = useAuth()
  const { tenantId } = useTenant()
  const [readinessFilter, setReadinessFilter] = useState<ReadinessFilter>('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedCourses, setExpandedCourses] = useState<Record<string, boolean>>({})
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})

  const isAdminScope =
    isPlatformAdmin || profile?.role === 'admin' || profile?.role === 'support'

  const { data, loading, error } = useData(
    () => loadContentDashboard(user?.id, tenantId, isAdminScope),
    [user?.id, tenantId, isAdminScope]
  )

  const courses = data?.courses || []
  const stats = data?.stats

  const counts = useMemo(() => {
    const missing = courses.filter((c) => c.hasMissing).length
    const complete = courses.filter((c) => !c.hasMissing).length
    return { total: courses.length, missing, complete }
  }, [courses])

  const filteredCourses = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return courses.filter((c) => {
      if (readinessFilter === 'missing' && !c.hasMissing) return false
      if (readinessFilter === 'complete' && c.hasMissing) return false
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (!q) return true
      if (c.title.toLowerCase().includes(q)) return true
      return c.modules.some(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.lessons.some((l) => l.title.toLowerCase().includes(q))
      )
    })
  }, [courses, readinessFilter, statusFilter, searchQuery])

  function toggleCourse(courseId: string) {
    setExpandedCourses((prev) => ({ ...prev, [courseId]: !prev[courseId] }))
  }

  function toggleModule(moduleId: string) {
    setExpandedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }))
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
        Error al cargar la auditoría de contenido
      </div>
    )
  }

  const totalL = stats?.totalLessons || 0
  const kpiCards = [
    {
      label: 'Cursos',
      value: stats?.totalCourses ?? 0,
      pctLabel: null,
      Icon: BookOpen,
      cls: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Lecciones',
      value: totalL,
      pctLabel: null,
      Icon: Layers,
      cls: 'bg-primary-50 text-primary-600',
    },
    {
      label: 'Con video',
      value: stats?.withVideo ?? 0,
      pctLabel: `${pct(stats?.withVideo ?? 0, totalL)}%`,
      Icon: Play,
      cls: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Con recursos',
      value: stats?.withResources ?? 0,
      pctLabel: `${pct(stats?.withResources ?? 0, totalL)}%`,
      Icon: FolderOpen,
      cls: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Con evaluación',
      value: stats?.withQuiz ?? 0,
      pctLabel: `${pct(stats?.withQuiz ?? 0, totalL)}%`,
      Icon: ClipboardCheck,
      cls: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Publicadas',
      value: stats?.publishedLessons ?? 0,
      pctLabel: `${pct(stats?.publishedLessons ?? 0, totalL)}%`,
      Icon: CheckCircle2,
      cls: 'bg-emerald-50 text-emerald-600',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <FolderOpen className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-surface-900">
            Panel de contenido
          </h1>
          <p className="text-sm text-surface-500">
            Audita y completa el contenido de tus cursos.
          </p>
        </div>
      </div>

      {/* 6 KPIs compactos */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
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

      {/* Filtros + Buscador */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todos', count: counts.total },
              { id: 'missing', label: 'Con faltantes', count: counts.missing },
              { id: 'complete', label: 'Completos', count: counts.complete },
            ] as const
          ).map((tab) => {
            const active = readinessFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setReadinessFilter(tab.id)}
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
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar cursos o lecciones..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <div className="w-44 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por estado"
              value={statusFilter}
              options={STATUS_FILTER_OPTIONS}
              onChange={setStatusFilter}
            />
          </div>
        </div>
      </div>

      {/* Tabla jerárquica Curso -> Módulo -> Lección */}
      {filteredCourses.length > 0 ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                  <th className="py-3 pl-4 pr-3">Curso / Módulo / Lección</th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <Play className="h-3.5 w-3.5 text-primary-600" />
                      Video
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <FolderOpen className="h-3.5 w-3.5 text-amber-600" />
                      Recursos
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <ClipboardCheck className="h-3.5 w-3.5 text-primary-600" />
                      Evaluación
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-primary-600" />
                      Transcripción
                    </span>
                  </th>
                  <th className="py-3 px-3 text-center">Publicación</th>
                  <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-surface-100">
                {filteredCourses.map((course) => {
                  const isCourseOpen = Boolean(expandedCourses[course.id])
                  const manageUrl = `/academy/app/docente/cursos/${course.slug}`
                  const statusBadge =
                    course.status === 'published'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : course.status === 'review'
                        ? 'bg-sky-50 text-sky-700 border-sky-200'
                        : 'bg-surface-100 text-surface-600 border-surface-200'
                  const statusLabel =
                    course.status === 'published'
                      ? 'Publicado'
                      : course.status === 'review'
                        ? 'En edición'
                        : 'Borrador'

                  return (
                    <Fragment key={course.id}>
                      <tr
                        className="bg-white transition-colors hover:bg-surface-50/70"
                      >
                        <td className="py-3.5 pl-4 pr-3">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => toggleCourse(course.id)}
                              aria-label={isCourseOpen ? 'Colapsar curso' : 'Expandir curso'}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-surface-500 hover:bg-surface-100 hover:text-surface-900 cursor-pointer"
                            >
                              {isCourseOpen ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>

                            <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-100">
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

                            <div className="min-w-0">
                              <Link
                                to={manageUrl}
                                className="text-sm font-bold text-surface-900 hover:text-primary-600 transition-colors line-clamp-1"
                              >
                                {course.title}
                              </Link>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-xs text-surface-500">
                                <span className="inline-flex items-center gap-1">
                                  <BookOpen className="h-3 w-3 text-surface-400" />
                                  {course.totalLessons} lecciones
                                </span>
                                {course.duration && (
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="h-3 w-3 text-surface-400" />
                                    {course.duration}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1">
                                  <Users className="h-3 w-3 text-surface-400" />
                                  {course.studentsCount} alumnos
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-center">
                          <MetricCell count={course.videoCount} total={course.totalLessons} />
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <MetricCell
                            count={course.resourceLessonsCount}
                            total={course.totalLessons}
                          />
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <MetricCell
                            count={course.quizLessonsCount}
                            total={course.totalLessons}
                          />
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <MetricCell
                            count={course.transcriptCount}
                            total={course.totalLessons}
                          />
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge}`}
                          >
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-4 text-right">
                          <Link
                            to={manageUrl}
                            className={
                              course.hasMissing
                                ? 'btn-primary text-xs px-3 py-1.5'
                                : 'btn-secondary text-xs px-3 py-1.5'
                            }
                          >
                            {course.hasMissing ? (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Revisar contenido
                              </>
                            ) : (
                              <>
                                <Settings className="h-3.5 w-3.5" />
                                Gestionar curso
                              </>
                            )}
                          </Link>
                        </td>
                      </tr>

                      {isCourseOpen &&
                        course.modules.map((mod) => {
                          const isModOpen = expandedModules[mod.id] ?? true
                          return (
                            <Fragment key={mod.id}>
                              <tr className="bg-surface-50/80">
                                <td colSpan={6} className="py-2.5 pl-12 pr-3">
                                  <button
                                    type="button"
                                    onClick={() => toggleModule(mod.id)}
                                    className="inline-flex items-center gap-2 text-xs font-bold text-surface-800 hover:text-primary-600 cursor-pointer"
                                  >
                                    {isModOpen ? (
                                      <ChevronDown className="h-3.5 w-3.5 text-surface-500" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 text-surface-500" />
                                    )}
                                    <FolderOpen className="h-3.5 w-3.5 text-primary-600" />
                                    <span>{mod.title}</span>
                                  </button>
                                </td>
                                <td className="py-2.5 pl-3 pr-4 text-right text-xs text-surface-500">
                                  {mod.lessons.length} {mod.lessons.length === 1 ? 'lección' : 'lecciones'}
                                </td>
                              </tr>

                              {isModOpen &&
                                mod.lessons.map((lesson) => (
                                  <tr key={lesson.id} className="bg-white/70">
                                    <td className="py-2 pl-20 pr-3">
                                      <div className="flex items-center gap-2 text-xs text-surface-700">
                                        <Play className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                                        <span className="truncate font-medium">
                                          {lesson.title}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <LessonCheck ok={lesson.hasVideo} />
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <LessonCheck ok={lesson.resourceCount > 0} />
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <LessonCheck ok={lesson.hasQuiz} />
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <LessonCheck ok={lesson.hasTranscript} />
                                    </td>
                                    <td className="py-2 px-3 text-center">
                                      <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                          lesson.status === 'published'
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : 'bg-amber-50 text-amber-700'
                                        }`}
                                      >
                                        {lesson.status === 'published' ? 'Publicado' : 'Borrador'}
                                      </span>
                                    </td>
                                    <td className="py-2 pl-3 pr-4 text-right" />
                                  </tr>
                                ))}
                            </Fragment>
                          )
                        })}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card p-12 text-center text-sm text-surface-500">
          No hay cursos que coincidan con el filtro seleccionado.
        </div>
      )}
    </div>
  )
}
