import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  GraduationCap,
  Layers,
  Megaphone,
  Play,
  Rocket,
  Search,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { getEnrollments, getCoursesProgressBatch, getCertificates, getCourses } from '@/lib/services'
import type { Enrollment, CourseProgress, Certificate, Course } from '@/lib/types'

interface TabButtonProps {
  active: boolean
  onClick: () => void
  icon: LucideIcon
  label: string
  count?: number
}

function TabButton({ active, onClick, icon: Icon, label, count }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      role="tab"
      aria-selected={active}
      className={`relative flex items-center gap-2 rounded-lg px-3.5 py-2 transition-all cursor-pointer ${
        active
          ? 'view-tab-active bg-primary-50 text-primary-700'
          : 'view-tab text-surface-500 hover:bg-surface-100 hover:text-surface-700'
      }`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span>{label}</span>
      {count !== undefined && count >= 0 && (
        <span className={`ml-1 inline-flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${
          active
            ? 'bg-primary-200 text-primary-800'
            : 'bg-surface-200 text-surface-600'
        }`}>
          {count}
        </span>
      )}
      {active && (
        <span className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-primary-600" />
      )}
    </button>
  )
}

function _ProgressBar({ percentage }: { percentage: number }) {
  const pct = Math.min(Math.max(percentage || 0, 0), 100)
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-surface-500">Progreso</span>
        <span className="text-xs font-semibold text-primary-600 tabular-nums">{pct}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-400 transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionTo?: string
}

function EmptyState({ icon: Icon, title, description, actionLabel, actionTo }: EmptyStateProps) {
  return (
    <div className="card col-span-full p-12 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="text-lg font-semibold text-surface-900 mb-2">{title}</h3>
      <p className="text-sm text-surface-500 mb-6 max-w-md mx-auto">{description}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn-primary">
          {actionLabel}
        </Link>
      )}
    </div>
  )
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return '¡Buenos días'
  if (hour < 18) return '¡Buenas tardes'
  return '¡Buenas noches'
}

export default function StudentPanel() {
  const { user, profile } = useAuth()
  const [activeTab, setActiveTab] = useState('en-curso')
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Fetch enrollments
  const { data: enrollments, loading: loadingEnrollments } = useData(
    () => user?.id ? getEnrollments(user.id) : Promise.resolve<Enrollment[]>([]),
    [user?.id]
  )

  const hasEnrollments = enrollments && enrollments.length > 0

  // Search filter
  const q = searchQuery.toLowerCase().trim()
  const matchesSearch = (course: Enrollment['course']) => !q || course?.title?.toLowerCase().includes(q)

  const activeEnrollments = (enrollments || []).filter(e => e.status === 'active' && matchesSearch(e.course))
  const completedEnrollments = (enrollments || []).filter(e => e.status === 'completed' && matchesSearch(e.course))
  const allEnrollments = (enrollments || []).filter(e => matchesSearch(e.course))

  // 2. Once enrollments are loaded, fetch progress for active courses + certificates
  const { data: extended, loading: loadingExtended } = useData(
    async () => {
      if (!hasEnrollments) return { progressMap: {} as Record<string, CourseProgress | null>, certificates: [] as Certificate[] }

      const activeCourseIds = activeEnrollments
        .map(e => e.course?.id)
        .filter((id): id is string => Boolean(id))

      const [progressMap, certs] = await Promise.all([
        getCoursesProgressBatch(user?.id as string, activeCourseIds).catch(() => ({} as Record<string, CourseProgress | null>)),
        getCertificates(user?.id as string).catch(() => [] as Certificate[]),
      ])

      return { progressMap, certificates: certs || [] }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, enrollments]
  )

  const progressMap = extended?.progressMap || {}
  const certificates = extended?.certificates || []
  const loading = loadingEnrollments || (hasEnrollments && loadingExtended)

  // Search filter (after certificates are defined)
  const filteredCertificates = (certificates || []).filter(c => !q || c.course?.title?.toLowerCase().includes(q))

  // Derived stats (total counts before search)
  const totalActiveAll = (enrollments || []).filter(e => e.status === 'active').length
  const totalCompletedAll = (enrollments || []).filter(e => e.status === 'completed').length
  const totalActive = activeEnrollments.length
  const totalCompleted = completedEnrollments.length
  const totalCerts = certificates.length

  // Find the "next step" course: active course with highest progress that's not 100%
  const nextStepCourse = activeEnrollments
    .map(e => ({
      enrollment: e,
      progress: progressMap[e.course?.id as string],
    }))
    .filter(item => item.progress && item.progress.percentage < 100)
    .sort((a, b) => (b.progress?.percentage || 0) - (a.progress?.percentage || 0))[0]

  // Total stats for complementary section
  const totalLessonsCompleted = Object.values(progressMap).reduce(
    (sum, p) => sum + (p?.completed || 0), 0
  )
  const totalMinutesWatched = Object.values(progressMap).reduce(
    (sum, p) => sum + (p?.minutesWatched || 0), 0
  )

  // Earliest enrollment date for "días aprendiendo"
  const firstEnrollmentDate = hasEnrollments
    ? enrollments.reduce((earliest, e) => {
        const d = new Date(e.enrolled_at || 0)
        return d < earliest ? d : earliest
      }, new Date())
    : null
  const daysLearning = firstEnrollmentDate
    ? Math.floor((Date.now() - firstEnrollmentDate.getTime()) / (1000 * 60 * 60 * 24))
    : 0

  // Formatear nombre como "Nombre A." para el saludo
  function formatShortName(name: string): string {
    if (!name) return 'Estudiante'
    if (name.includes('@')) {
      const local = name.split('@')[0]
      return local.charAt(0).toUpperCase() + local.slice(1)
    }
    const parts = name.trim().split(/\s+/)
    if (parts.length === 1) return parts[0]
    const first = parts[0]
    const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase()
    return `${first} ${lastInitial}.`
  }
  const rawName = profile?.full_name || user?.email || 'Estudiante'
  const displayName = formatShortName(rawName)
  const firstName = displayName

  const { data: publishedCourses } = useData(
    () => getCourses({ status: 'published' }).catch(() => [] as Course[]),
    []
  )

  const recommendedPaths = useMemo(() => {
    const groups = new Map<string, number>()
    for (const c of publishedCourses || []) {
      const cat = c.category?.trim() || 'Ruta General'
      groups.set(cat, (groups.get(cat) || 0) + 1)
    }
    return Array.from(groups.entries())
      .slice(0, 3)
      .map(([name, count]) => ({ name, count }))
  }, [publishedCourses])

  const latestCourses = useMemo(() => {
    return [...(publishedCourses || [])]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 3)
  }, [publishedCourses])

  const totalEnrolledAll = (enrollments || []).length
  const globalPct = useMemo(() => {
    if (!totalEnrolledAll) return 0
    const sum = (enrollments || []).reduce((acc, e) => {
      if (e.status === 'completed') return acc + 100
      const p = e.course?.id ? progressMap[e.course.id] : null
      return acc + (p?.percentage || 0)
    }, 0)
    return Math.round(sum / totalEnrolledAll)
  }, [enrollments, totalEnrolledAll, progressMap])

  // ---------- RENDER ----------

  if (loading && !hasEnrollments) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando tu panel...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ===== BANNER SUPERIOR DE BIENVENIDA ===== */}
      <section className="relative overflow-hidden rounded-[10px] border border-primary-200/80 bg-[#dbeafe] p-6">
        <img
          src="/assets/pages/4-academy/banner-mis-cursos.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full sm:w-2/3 object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#dbeafe] via-[#eff6ff]/92 to-transparent"
        />

        <div className="relative z-10 max-w-2xl">
          <span className="text-xs font-bold tracking-wider text-primary-700 uppercase">
            QAWAY ACADEMY · {getGreeting()}, {firstName}
          </span>
          <h1 className="section-title mt-1">
            Aprende, implementa y genera resultados
          </h1>
          <p className="section-subtitle mt-1.5 text-surface-700">
            {hasEnrollments
              ? 'Cursos prácticos, herramientas y rutas diseñadas para profesionales y equipos.'
              : 'Comienza tu viaje de aprendizaje hoy.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/academy/app/panel/explorar" className="btn-primary">
              <Play className="h-3.5 w-3.5 fill-current" />
              Explorar cursos
            </Link>
            <Link to="/academy/app/panel/rutas" className="btn-secondary">
              <Layers className="h-4 w-4" />
              Ver rutas
            </Link>
          </div>
        </div>
      </section>

      {/* ===== 4 KPI CARDS REALES ===== */}
      {hasEnrollments && (
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="card p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">{totalEnrolledAll}</p>
              <p className="text-xs font-medium text-surface-500">Cursos inscritos</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <Play className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">{totalActiveAll}</p>
              <p className="text-xs font-medium text-surface-500">En curso</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">{totalCompletedAll}</p>
              <p className="text-xs font-medium text-surface-500">Completados</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-100 text-surface-700">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {totalMinutesWatched >= 60
                  ? `${Math.round(totalMinutesWatched / 60)} h`
                  : totalMinutesWatched > 0
                    ? `${totalMinutesWatched} min`
                    : totalLessonsCompleted}
              </p>
              <p className="text-xs font-medium text-surface-500">
                {totalMinutesWatched > 0 ? 'Tiempo aprendido' : 'Lecciones hechas'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ===== BLOQUE 2 COLUMNAS: CONTINÚA + RUTAS / META + NOVEDADES ===== */}
      {hasEnrollments && (
        <section className="grid gap-5 lg:grid-cols-[1fr_320px]">
          {/* Columna izquierda */}
          <div className="space-y-5 min-w-0">
            {nextStepCourse && (
              <div className="card p-5 space-y-3">
                <h2 className="text-[16px] font-bold text-surface-900">Continúa aprendiendo</h2>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-surface-200 bg-surface-50 p-3.5">
                  <div className="h-24 w-full sm:w-40 shrink-0 overflow-hidden rounded-lg bg-primary-50">
                    {nextStepCourse.enrollment.course?.image_url ? (
                      <img
                        src={nextStepCourse.enrollment.course.image_url}
                        alt={nextStepCourse.enrollment.course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-primary-600">
                        <BookOpen className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="card-title truncate">{nextStepCourse.enrollment.course?.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-surface-500">
                      {nextStepCourse.progress && (
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                          {nextStepCourse.progress.completed}/{nextStepCourse.progress.total} lecciones
                        </span>
                      )}
                      {nextStepCourse.enrollment.course?.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-surface-400" />
                          {nextStepCourse.enrollment.course.duration}
                        </span>
                      )}
                    </div>
                    {nextStepCourse.progress && (
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-200">
                          <div
                            className="h-full rounded-full bg-primary-600 transition-all duration-500"
                            style={{ width: `${nextStepCourse.progress.percentage}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-surface-700 tabular-nums">
                          {nextStepCourse.progress.percentage}%
                        </span>
                      </div>
                    )}
                  </div>
                  <Link
                    to={`/academy/app/panel/cursos/${nextStepCourse.enrollment.course?.slug}`}
                    className="btn-primary shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Continuar
                  </Link>
                </div>
              </div>
            )}

            {recommendedPaths.length > 0 && (
              <div className="card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary-600" />
                    <div>
                      <h2 className="card-title">Rutas recomendadas</h2>
                      <p className="card-subtitle">Programas de aprendizaje por especialidad</p>
                    </div>
                  </div>
                  <Link to="/academy/app/panel/rutas" className="text-[13px] font-semibold text-primary-600 hover:underline shrink-0">
                    Ver todas →
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {recommendedPaths.map((p) => (
                    <Link
                      key={p.name}
                      to="/academy/app/panel/rutas"
                      className="flex items-center justify-between gap-2 rounded-xl border border-surface-200 bg-surface-50 p-3.5 transition-colors hover:border-primary-300 hover:bg-white"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <Layers className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-surface-900 truncate">{p.name}</p>
                          <p className="text-xs text-surface-500">{p.count} curso{p.count !== 1 ? 's' : ''}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-surface-400 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Columna derecha */}
          <div className="space-y-5">
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <Target className="h-4 w-4" />
                </div>
                <h2 className="card-title">Tu próxima meta</h2>
              </div>
              <p className="text-[13px] text-surface-600 leading-relaxed">
                {totalActiveAll > 0
                  ? `Tienes ${totalActiveAll} curso${totalActiveAll !== 1 ? 's' : ''} en progreso. Completa un curso para obtener tu siguiente certificado.`
                  : 'Explora el catálogo y elige tu próximo objetivo de aprendizaje.'}
              </p>
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-200">
                  <div
                    className="h-full rounded-full bg-primary-600 transition-all duration-500"
                    style={{ width: `${globalPct}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-surface-700 tabular-nums">{globalPct}%</span>
              </div>
            </div>

            {latestCourses.length > 0 && (
              <div className="card p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                    <Megaphone className="h-4 w-4" />
                  </div>
                  <h2 className="card-title">Novedades</h2>
                </div>
                <ul className="space-y-2.5">
                  {latestCourses.map((c) => (
                    <li key={c.id}>
                      <Link
                        to={`/academy/app/panel/explorar/${c.slug}`}
                        className="flex items-start gap-2.5 rounded-lg p-1.5 -mx-1.5 hover:bg-surface-50 transition-colors"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-surface-900 truncate">{c.title}</p>
                          <p className="text-xs text-surface-500">{c.category || 'Qaway Academy'}</p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===== BUSCADOR + TABS + LISTADO ESTILIZADO DE CURSOS (CONSERVADO) ===== */}
      {hasEnrollments && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-surface-200 pb-2">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            <TabButton
              active={activeTab === 'todos'}
              onClick={() => setActiveTab('todos')}
              icon={ClipboardList}
              label="Todos"
              count={totalActive + totalCompleted}
            />
            <TabButton
              active={activeTab === 'en-curso'}
              onClick={() => setActiveTab('en-curso')}
              icon={BookOpen}
              label="En curso"
              count={totalActive}
            />
            <TabButton
              active={activeTab === 'completados'}
              onClick={() => setActiveTab('completados')}
              icon={CheckCircle2}
              label="Completados"
              count={totalCompleted}
            />
            <TabButton
              active={activeTab === 'certificados'}
              onClick={() => setActiveTab('certificados')}
              icon={Award}
              label="Certificados"
              count={totalCerts}
            />
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar curso..."
              className="h-9 w-full rounded-lg border border-surface-300 bg-white pl-9 pr-8 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-surface-400 hover:text-surface-600 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===== CONTENT BY TAB ===== */}

      {/* --- Tab: Todos --- */}
      {activeTab === 'todos' && (
        <>
          {allEnrollments.length > 0 ? (
            <div className="space-y-3">
              {allEnrollments.map((enrollment) => {
                const course = enrollment.course
                if (!course) return null
                const progress = progressMap[course.id]
                const isCompleted = enrollment.status === 'completed'

                return (
                  <Link
                    key={enrollment.id}
                    to={isCompleted ? '/academy/app/panel/certificados' : `/academy/app/panel/cursos/${course.slug}`}
                    className="card p-5 flex items-center justify-between gap-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        isCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-primary-50 text-primary-600'
                      }`}>
                        {isCompleted ? <GraduationCap className="h-6 w-6" /> : <BookOpen className="h-6 w-6" />}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-surface-900 truncate">{course.title}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 badge-success text-xs font-medium">
                              ✓ Completado
                            </span>
                          ) : (
                            <>
                              {progress && progress.total > 0 && (
                                <span className="text-xs font-medium text-primary-600">
                                  {progress.percentage}% completado
                                </span>
                              )}
                              {course.category && (
                                <span className="text-xs text-surface-400">{course.category}</span>
                              )}
                            </>
                          )}
                          {enrollment.completed_at && (
                            <span className="text-xs text-surface-400">
                              {formatDate(enrollment.completed_at)}
                            </span>
                          )}
                        </div>
                        {/* Mini progress bar */}
                        {!isCompleted && progress && progress.total > 0 && (
                          <div className="mt-2 max-w-xs">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-100">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-400 transition-all duration-700"
                                style={{ width: `${progress.percentage}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="btn-ghost text-xs px-3 py-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-primary-600 font-semibold">
                      {isCompleted ? 'Ver certificado →' : 'Continuar →'}
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No tienes cursos"
              description={searchQuery ? 'No se encontraron cursos con ese nombre.' : 'Aún no tienes cursos inscritos. Explora nuestro catálogo.'}
              actionLabel="Explorar Cursos"
              actionTo="/academy/app/cursos"
            />
          )}
        </>
      )}

      {/* --- Tab: En curso --- */}
      {activeTab === 'en-curso' && (
        <>
          {totalActive > 0 ? (
            <div className="space-y-3">
              {activeEnrollments.map((enrollment) => {
                const course = enrollment.course
                if (!course) return null
                const progress = progressMap[course.id]

                return (
                  <Link
                    key={enrollment.id}
                    to={`/academy/app/panel/cursos/${course.slug}`}
                    className="card p-5 flex items-center justify-between gap-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                        <BookOpen className="h-6 w-6" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-surface-900 truncate">{course.title}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          {progress && progress.total > 0 && (
                            <span className="text-xs font-medium text-primary-600">
                              {progress.percentage}% completado
                            </span>
                          )}
                          {course.category && (
                            <span className="text-xs text-surface-400">{course.category}</span>
                          )}
                        </div>
                        {/* Mini progress bar */}
                        {progress && progress.total > 0 && (
                          <div className="mt-2 max-w-xs">
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-100">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-400 transition-all duration-700"
                                style={{ width: `${progress.percentage}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="btn-ghost text-xs px-3 py-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-primary-600 font-semibold">
                      Continuar →
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No tienes cursos en progreso"
              description={
                totalCompleted > 0
                  ? '¡Completaste todos tus cursos! Revisa tus certificados o inscríbete en uno nuevo.'
                  : 'Aún no tienes cursos activos. Explora nuestro catálogo y encuentra el curso perfecto para ti.'
              }
              actionLabel="Explorar Cursos"
              actionTo="/academy/app/cursos"
            />
          )}

          {/* Complementary section (visible on "En curso" tab) */}
          {totalActive > 0 && (
            <section className="grid gap-5 sm:grid-cols-2">
              {/* Activity summary */}
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-surface-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-primary-600" />
                  Resumen de actividad
                </h3>
                <div className="space-y-3">
                  {totalLessonsCompleted > 0 && (
                    <div className="flex items-center justify-between py-1.5">
                      <span className="text-sm text-surface-500">Lecciones completadas</span>
                      <span className="text-sm font-semibold text-surface-900 tabular-nums">
                        {totalLessonsCompleted}
                      </span>
                    </div>
                  )}
                  {totalMinutesWatched > 0 && (
                    <div className="flex items-center justify-between py-1.5 border-t border-surface-100">
                      <span className="text-sm text-surface-500">Minutos de video vistos</span>
                      <span className="text-sm font-semibold text-surface-900 tabular-nums">
                        {totalMinutesWatched}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-1.5 border-t border-surface-100">
                    <span className="text-sm text-surface-500">Cursos activos</span>
                    <span className="text-sm font-semibold text-surface-900 tabular-nums">{totalActive}</span>
                  </div>
                  {daysLearning > 0 && (
                    <div className="flex items-center justify-between py-1.5 border-t border-surface-100">
                      <span className="text-sm text-surface-500">Días aprendiendo</span>
                      <span className="text-sm font-semibold text-surface-900 tabular-nums">{daysLearning}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Certificates reminder */}
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-surface-900 mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary-600" />
                  {totalCompleted > 0 ? 'Certificados disponibles' : 'Próximos pasos'}
                </h3>
                {totalCompleted > 0 ? (
                  <div className="space-y-3">
                    <p className="text-sm text-surface-500">
                      ¡Felicidades! Tienes <strong className="text-surface-700">{totalCompleted} curso{totalCompleted !== 1 ? 's' : ''}</strong> completado{totalCompleted !== 1 ? 's' : ''}.
                      {totalCerts > 0
                        ? ` Ya puedes ver tus ${totalCerts} certificado${totalCerts !== 1 ? 's' : ''}.`
                        : ' Revisa tus certificados.'}
                    </p>
                    <Link
                      to="/academy/app/panel/certificados"
                      className="btn-secondary text-sm inline-flex"
                    >
                      Ver certificados →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-surface-500">
                      Sigue aprendiendo y completa un curso para obtener tu primer certificado. ¡Cada lección cuenta!
                    </p>
                    <div className="flex items-center gap-2 text-sm text-surface-400">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-xs font-bold">1</span>
                      <span>Termina todas las lecciones de un curso</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-surface-400">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700 text-xs font-bold">2</span>
                      <span>Obtén tu certificado al completarlo</span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {/* --- Tab: Completados --- */}
      {activeTab === 'completados' && (
        <>
          {totalCompleted > 0 ? (
            <div className="space-y-3">
              {completedEnrollments.map((enrollment) => {
                const course = enrollment.course
                if (!course) return null

                return (
                  <Link
                    key={enrollment.id}
                    to={`/academy/app/panel/certificados`}
                    className="card p-5 flex items-center justify-between gap-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <GraduationCap className="h-6 w-6" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-surface-900 truncate">{course.title}</h3>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="inline-flex items-center gap-1 badge-success text-xs font-medium">
                            ✓ Completado
                          </span>
                          {enrollment.completed_at && (
                            <span className="text-xs text-surface-400">
                              {formatDate(enrollment.completed_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="btn-ghost text-xs px-3 py-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-primary-600 font-semibold">
                      Ver certificado →
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={GraduationCap}
              title="Aún no has completado ningún curso"
              description="Sigue aprendiendo con tus cursos activos. Al completar un curso, recibirás un certificado."
              actionLabel={totalActive > 0 ? 'Ir a mis cursos' : 'Explorar Cursos'}
              actionTo={totalActive > 0 ? '/academy/app/panel/cursos' : '/academy/app/cursos'}
            />
          )}
        </>
      )}

      {/* --- Tab: Certificados --- */}
      {activeTab === 'certificados' && (
        <>
          {filteredCertificates.length > 0 ? (
            <div className="space-y-3">
              {filteredCertificates.map((cert) => (
                <div
                  key={cert.id}
                  className="card p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Award className="h-6 w-6" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-surface-900 truncate">
                        {cert.course?.title || 'Curso'}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="inline-flex items-center gap-1 badge-success text-xs font-medium">
                          ✓ Válido
                        </span>
                        {cert.issued_at && (
                          <span className="text-xs text-surface-400">
                            Emitido: {formatDate(cert.issued_at)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {cert.certificate_url ? (
                    <a
                      href={cert.certificate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary text-sm shrink-0"
                    >
                      Descargar PDF
                    </a>
                  ) : (
                    <span className="btn-ghost text-xs px-3 py-1.5 shrink-0 text-primary-600 font-semibold">
                      Ver certificado →
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : totalCompleted > 0 ? (
            <EmptyState
              icon={Award}
              title="Certificados en proceso"
              description="Completaste cursos pero los certificados aún no están disponibles. Vuelve pronto o contacta a soporte."
              actionLabel="Ir a completados"
              actionTo="/academy/app/panel/certificados"
            />
          ) : (
            <EmptyState
              icon={Award}
              title="Sin certificados aún"
              description="Completa un curso para obtener tu primer certificado. ¡Te esperamos!"
              actionLabel="Explorar Cursos"
              actionTo="/academy/app/cursos"
            />
          )}
        </>
      )}

      {/* ===== GLOBAL EMPTY STATE (no enrollments at all) ===== */}
      {!hasEnrollments && !loading && (
        <div className="card p-12 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 mb-5">
            <Rocket className="h-8 w-8" />
          </span>
          <h2 className="text-2xl font-bold text-surface-900 mb-3">
            {getGreeting()}, {firstName}!
          </h2>
          <p className="text-surface-500 max-w-lg mx-auto mb-8 leading-relaxed">
            Este es tu espacio de aprendizaje. Aquí verás tus cursos, seguirás tu progreso
            y accederás a tus certificados. ¡Empieza explorando nuestro catálogo!
          </p>
          <Link to="/academy/app/panel/explorar" className="btn-primary text-base px-8 py-3">
            Explorar Cursos
          </Link>
        </div>
      )}
    </div>
  )
}
