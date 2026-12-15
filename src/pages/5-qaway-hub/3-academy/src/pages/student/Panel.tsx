import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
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
import { useTenant } from '@/contexts/TenantContext'
import { getEnrollments, getStudentProgressOverview, getCertificates, getCourses } from '@/lib/services'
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
  const { user, profile, isPlatformAdmin } = useAuth()
  const { tenantId } = useTenant()
  const [activeTab, setActiveTab] = useState('en-curso')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewTab, setViewTab] = useState<'aprendizaje' | 'preview'>('aprendizaje')
  const isStaff = profile?.role === 'admin' || profile?.role === 'teacher' || isPlatformAdmin

  // Inscripciones, progreso y certificados en paralelo. El progreso global no
  // depende de conocer los IDs de curso, así que ya no espera a las
  // inscripciones antes de empezar.
  const { data: dashboard, loading } = useData(
    async () => {
      if (!user?.id) {
        return {
          enrollments: [] as Enrollment[],
          progressMap: {} as Record<string, CourseProgress>,
          certificates: [] as Certificate[],
        }
      }

      const [enrollments, progressMap, certificates, publishedCourses] = await Promise.all([
        getEnrollments(user.id).catch(() => [] as Enrollment[]),
        getStudentProgressOverview(user.id).catch(() => ({} as Record<string, CourseProgress>)),
        getCertificates(user.id).catch(() => [] as Certificate[]),
        isStaff
          ? getCourses({ status: 'published' }).catch(() => [] as Course[])
          : Promise.resolve([] as Course[]),
      ])

      return { enrollments, progressMap, certificates, publishedCourses }
    },
    [user?.id, tenantId, isStaff]
  )

  const isTeacherOnly = profile?.role !== 'admin' && !isPlatformAdmin

  const previewCourses = useMemo(
    () =>
      isTeacherOnly
        ? (dashboard?.publishedCourses || []).filter((c) => c.instructor_id === user?.id)
        : dashboard?.publishedCourses || [],
    [dashboard?.publishedCourses, isTeacherOnly, user?.id]
  )

  const previewEnrollments: Enrollment[] = useMemo(
    () =>
      previewCourses.map((c) => ({
        id: `preview-${c.id}`,
        student_id: user?.id || '',
        course_id: c.id,
        status: 'active',
        enrolled_at: c.created_at || new Date().toISOString(),
        completed_at: null,
        course: c,
      })),
    [previewCourses, user?.id]
  )

  const enrollments =
    isStaff && viewTab === 'preview' ? previewEnrollments : dashboard?.enrollments || []
  const progressMap = dashboard?.progressMap || {}
  const certificates = dashboard?.certificates || []
  const hasEnrollments = enrollments.length > 0

  // Search filter
  const q = searchQuery.toLowerCase().trim()
  const matchesSearch = (course: Enrollment['course']) => !q || course?.title?.toLowerCase().includes(q)

  const activeEnrollments = enrollments.filter(e => e.status === 'active' && matchesSearch(e.course))
  const completedEnrollments = enrollments.filter(e => e.status === 'completed' && matchesSearch(e.course))
  const allEnrollments = enrollments.filter(e => matchesSearch(e.course))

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
    [tenantId]
  )

  const showEmptyStaffLearning = isStaff && viewTab === 'aprendizaje' && !hasEnrollments

  const catalogForPreview = isStaff && viewTab === 'preview' ? previewCourses : publishedCourses

  const categoryDistribution = useMemo(() => {
    if (showEmptyStaffLearning) return []
    const groups = new Map<string, number>()
    for (const c of catalogForPreview || []) {
      const cat = c.category?.trim() || 'Ruta General'
      groups.set(cat, (groups.get(cat) || 0) + 1)
    }
    return Array.from(groups.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
  }, [catalogForPreview, showEmptyStaffLearning])

  const maxCategoryCount = useMemo(() => {
    return Math.max(1, ...categoryDistribution.map((c) => c.count))
  }, [categoryDistribution])

  const recommendedPaths = useMemo(
    () => categoryDistribution.slice(0, 3),
    [categoryDistribution]
  )

  const latestCourses = useMemo(() => {
    if (showEmptyStaffLearning) return []
    return [...(catalogForPreview || [])]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 3)
  }, [catalogForPreview, showEmptyStaffLearning])

  const totalEnrolledAll = (enrollments || []).length
  const completedCoursesCount = useMemo(
    () => (enrollments || []).filter((e) => e.status === 'completed').length,
    [enrollments]
  )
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
        {isStaff && (
          <div
            className="absolute bottom-4 right-4 z-20 flex items-center gap-1 rounded-xl border border-primary-200/70 bg-white/90 p-1 shadow-xs backdrop-blur-sm"
            role="tablist"
          >
            <TabButton
              active={viewTab === 'aprendizaje'}
              onClick={() => setViewTab('aprendizaje')}
              icon={BookOpen}
              label="Mi aprendizaje"
            />
            <TabButton
              active={viewTab === 'preview'}
              onClick={() => setViewTab('preview')}
              icon={Rocket}
              label="Vista previa"
            />
          </div>
        )}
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

      {/* ===== BLOQUE 2x2 ALINEADO: CONTINÚA + META (MISMA ALTURA) / RUTAS + NOVEDADES (MISMO EJE Y) ===== */}
        <section className="grid gap-5 lg:grid-cols-[minmax(0,66fr)_minmax(0,34fr)] lg:items-stretch">
          {/* Fila 1 Izquierda: Continúa aprendiendo */}
          {nextStepCourse ? (
            <div className="card p-5 flex flex-col justify-between gap-3 h-full min-w-0">
              <h2 className="text-[16px] font-bold text-surface-900">Continúa aprendiendo</h2>
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-surface-200 bg-surface-50 p-3.5">
                <div className="h-24 w-full sm:w-36 shrink-0 overflow-hidden rounded-lg bg-primary-50">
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
          ) : (
            <div className="card p-5 flex flex-col justify-center h-full">
              <>
                <h2 className="card-title">Continúa aprendiendo</h2>
                <p className="card-subtitle mt-1">Explora un curso activo para retomar tu progreso.</p>
              </>
            </div>
          )}

          {/* Fila 1 Derecha: Tu próxima meta (2 columnas: gráfico grande + título/párrafo) */}
          <div className="card p-5 flex flex-col justify-between gap-4 h-full min-w-0">
            <div className="flex items-center gap-4">
              {/* Columna izquierda: gráfico circular más grande */}
              <div className="relative h-20 w-20 shrink-0">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#e2e8f0"
                    strokeWidth="7"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#0066ff"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 32}
                    strokeDashoffset={2 * Math.PI * 32 * (1 - globalPct / 100)}
                    className="transition-all duration-500"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-base font-extrabold tabular-nums text-[#19283b]">
                  {globalPct}%
                </span>
              </div>

              {/* Columna derecha: título, subtítulo y párrafo */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Target className="h-4 w-4 text-primary-600 shrink-0" />
                  <h2 className="card-title text-[#19283b]">Tu próxima meta</h2>
                </div>
                <p className="text-xs font-semibold text-primary-600">
                  {completedCoursesCount} de {totalEnrolledAll} cursos completados
                </p>
                <p className="text-[13px] text-surface-600 leading-snug">
                  {totalActiveAll > 0
                    ? `Tienes ${totalActiveAll} curso${totalActiveAll !== 1 ? 's' : ''} en progreso. Completa un curso para obtener tu siguiente certificado.`
                    : 'Explora el catálogo y elige tu próximo objetivo de aprendizaje.'}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-surface-100">
              <div className="flex justify-between text-xs font-semibold text-surface-600 mb-1.5">
                <span>Avance global</span>
                <span className="tabular-nums text-[#19283b]">{globalPct}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-200">
                <div
                  className="h-full rounded-full bg-primary-600 transition-all duration-500"
                  style={{ width: `${globalPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Fila 2 Izquierda: Rutas recomendadas + gráfico de distribución por especialidad */}
          <div className="card p-5 flex flex-col gap-4 h-full min-w-0">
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

              {/* Gráfico de barras horizontales: top 3 especialidades + difuminado interactivo */}
              <div className="rounded-xl border border-surface-200 bg-surface-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#19283b]">
                  <span>Distribución por especialidad</span>
                  <span className="text-primary-600">{showEmptyStaffLearning ? 0 : (catalogForPreview || []).length} cursos totales</span>
                </div>
                <div className="space-y-2.5">
                  {categoryDistribution.slice(0, 3).map((cat) => {
                    const widthPct = Math.max(10, Math.round((cat.count / maxCategoryCount) * 100))
                    return (
                      <div key={cat.name} className="grid grid-cols-[130px_1fr_32px] sm:grid-cols-[160px_1fr_36px] items-center gap-3 text-[13px]">
                        <span className="truncate font-semibold text-[#19283b]">{cat.name}</span>
                        <div className="h-3.5 w-full overflow-hidden rounded-full bg-surface-200">
                          <div
                            className="h-full rounded-full bg-primary-600 transition-all duration-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="text-right font-bold tabular-nums text-[#19283b]">{cat.count}</span>
                      </div>
                    )
                  })}

                  {categoryDistribution.length > 3 && (
                    <Link
                      to="/academy/app/panel/rutas"
                      className="group relative block pt-0.5"
                    >
                      <div className="grid grid-cols-[130px_1fr_32px] sm:grid-cols-[160px_1fr_36px] items-center gap-3 text-[13px] opacity-40 transition-opacity group-hover:opacity-65">
                        <span className="truncate font-semibold text-[#19283b]">
                          {categoryDistribution[3].name}
                        </span>
                        <div className="h-3.5 w-full overflow-hidden rounded-full bg-surface-200">
                          <div
                            className="h-full rounded-full bg-primary-600"
                            style={{
                              width: `${Math.max(10, Math.round((categoryDistribution[3].count / maxCategoryCount) * 100))}%`,
                            }}
                          />
                        </div>
                        <span className="text-right font-bold tabular-nums text-[#19283b]">
                          {categoryDistribution[3].count}
                        </span>
                      </div>
                      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-transparent via-surface-50/80 to-surface-50">
                        <span className="rounded-full border border-primary-200 bg-white/95 px-3 py-0.5 text-xs font-semibold text-primary-600 shadow-xs transition-colors group-hover:border-primary-400 group-hover:bg-primary-50">
                          Ver +{categoryDistribution.length - 3} especialidades más →
                        </span>
                      </div>
                    </Link>
                  )}
                </div>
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

          {/* Fila 2 Derecha: Novedades (mismo eje Y que Rutas recomendadas) */}
          <div className="card p-5 space-y-3 h-full min-w-0">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <Megaphone className="h-4 w-4" />
                </div>
                <h2 className="card-title">Novedades</h2>
              </div>
              {latestCourses.length > 0 ? (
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
              ) : (
                <p className="text-xs text-surface-500">Sin novedades recientes.</p>
              )}
            </div>
        </section>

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
            <div className="grid gap-3.5 md:grid-cols-2">
              {allEnrollments.map((enrollment) => {
                const course = enrollment.course
                if (!course) return null
                const progress = progressMap[course.id]
                const isCompleted = enrollment.status === 'completed'

                return (
                  <Link
                    key={enrollment.id}
                    to={isCompleted ? '/academy/app/panel/certificados' : `/academy/app/panel/cursos/${course.slug}`}
                    className="card p-4 flex items-center justify-between gap-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          alt={course.title}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover bg-surface-100"
                          loading="lazy"
                        />
                      ) : (
                        <span className={`flex h-14 w-20 shrink-0 items-center justify-center rounded-lg ${
                          isCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-primary-50 text-primary-600'
                        }`}>
                          {isCompleted ? <GraduationCap className="h-6 w-6" /> : <BookOpen className="h-6 w-6" />}
                        </span>
                      )}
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
          ) : isStaff ? null : (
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
            <div className="grid gap-3.5 md:grid-cols-2">
              {activeEnrollments.map((enrollment) => {
                const course = enrollment.course
                if (!course) return null
                const progress = progressMap[course.id]

                return (
                  <Link
                    key={enrollment.id}
                    to={`/academy/app/panel/cursos/${course.slug}`}
                    className="card p-4 flex items-center justify-between gap-4 hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {course.image_url ? (
                        <img
                          src={course.image_url}
                          alt={course.title}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover bg-surface-100"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <BookOpen className="h-6 w-6" />
                        </span>
                      )}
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
                    <span className="inline-flex items-center gap-1 rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700 group-hover:bg-primary-600 group-hover:text-white transition-colors shrink-0">
                      Continuar →
                    </span>
                  </Link>
                )
              })}
            </div>
          ) : isStaff ? null : (
            <EmptyState
              icon={BookOpen}
              title="No tienes cursos en progreso"
              description={
                totalCompleted > 0
                  ? '¡Completaste todos tus cursos! Revisa tus certificados o inscríbete en uno nuevo.'
                  : 'Aún no tienes cursos activos. Explora nuestro catálogo y encuentra el curso perfecto para ti.'
              }
              actionLabel="Explorar Cursos"
              actionTo="/academy/app/panel/explorar"
            />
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
          ) : isStaff ? null : (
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
          ) : totalCompleted > 0 ? (isStaff ? null : (
            <EmptyState
              icon={Award}
              title="Certificados en proceso"
              description="Completaste cursos pero los certificados aún no están disponibles. Vuelve pronto o contacta a soporte."
              actionLabel="Ir a completados"
              actionTo="/academy/app/panel/certificados"
            />
          )) : (isStaff ? null : (
            <EmptyState
              icon={Award}
              title="Sin certificados aún"
              description="Completa un curso para obtener tu primer certificado. ¡Te esperamos!"
              actionLabel="Explorar Cursos"
              actionTo="/academy/app/cursos"
            />
          ))}
        </>
      )}

      {/* ===== GLOBAL EMPTY STATE (no enrollments at all) ===== */}
      {!hasEnrollments && !loading && !isStaff && (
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
