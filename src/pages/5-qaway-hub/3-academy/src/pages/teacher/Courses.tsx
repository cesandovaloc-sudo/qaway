import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Settings,
  Users,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyKpiCard from '@/shared/components/AcademyKpiCard'
import { academyRoutes } from '@/lib/routes'

interface TeacherCourseRow {
  id: string
  title: string
  slug: string
  status: string
  short_description: string | null
  category: string | null
  level: string | null
  duration: string | null
  image_url: string | null
  created_at: string
  students: number
  lessonsCount: number
  publishedLessonsCount: number
  completenessPct: number
}

type StatusFilter = 'all' | 'published' | 'review' | 'draft' | 'archived'
type ViewMode = 'grid' | 'list'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Más recientes' },
  { value: 'oldest', label: 'Más antiguos' },
  { value: 'alpha', label: 'A-Z' },
  { value: 'alphaDesc', label: 'Z-A' },
  { value: 'students', label: 'Más alumnos' },
]

const STATUS_META: Record<
  string,
  { label: string; badgeCls: string; Icon: typeof CheckCircle2 }
> = {
  published: {
    label: 'Publicado',
    badgeCls: 'badge-success',
    Icon: CheckCircle2,
  },
  review: {
    label: 'En revisión',
    badgeCls: 'badge-primary',
    Icon: FileEdit,
  },
  draft: {
    label: 'Borrador',
    badgeCls: 'badge-warning',
    Icon: Clock,
  },
  archived: {
    label: 'Archivado',
    badgeCls: 'badge-danger',
    Icon: Archive,
  },
}

async function loadTeacherCourses(
  userId: string | undefined,
  tenantId: string | null,
  isAdminScope: boolean
): Promise<TeacherCourseRow[]> {
  if (!userId) return []
  // Fail-closed: sin tenant resuelto, un usuario no-platform no consulta cursos globales (evita fuga cross-tenant)
  if (!tenantId && !isAdminScope) return []

  let query = supabase
    .from('acad_courses')
    .select(
      'id, title, slug, status, short_description, category, level, duration, image_url, created_at'
    )
    .order('created_at', { ascending: false })

  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)
  if (!isAdminScope) {
    query = query.eq('instructor_id', userId)
  }

  const { data: coursesData, error } = await query
  if (error) throw error

  const courses = coursesData || []
  const courseIds = courses.map((c) => c.id)
  if (courseIds.length === 0) return []

  const [enrollmentsRes, modulesRes] = await Promise.all([
    supabase.from('acad_enrollments').select('course_id').in('course_id', courseIds),
    supabase.from('acad_modules').select('id, course_id').in('course_id', courseIds),
  ])

  if (enrollmentsRes.error) throw enrollmentsRes.error
  if (modulesRes.error) throw modulesRes.error

  const enrollmentCounts: Record<string, number> = {}
  for (const e of enrollmentsRes.data || []) {
    enrollmentCounts[e.course_id] = (enrollmentCounts[e.course_id] || 0) + 1
  }

  const moduleToCourse = new Map<string, string>()
  const moduleIds: string[] = []
  for (const m of modulesRes.data || []) {
    moduleToCourse.set(m.id, m.course_id)
    moduleIds.push(m.id)
  }

  const lessonCounts: Record<string, { total: number; published: number }> = {}
  if (moduleIds.length > 0) {
    const { data: lessonsData, error: lessonsErr } = await supabase
      .from('acad_lessons')
      .select('id, module_id, status')
      .in('module_id', moduleIds)
    if (lessonsErr) throw lessonsErr

    for (const l of lessonsData || []) {
      const cId = moduleToCourse.get(l.module_id)
      if (!cId) continue
      if (!lessonCounts[cId]) lessonCounts[cId] = { total: 0, published: 0 }
      lessonCounts[cId].total += 1
      if (l.status === 'published') lessonCounts[cId].published += 1
    }
  }

  return courses.map((c) => {
    const lc = lessonCounts[c.id] || { total: 0, published: 0 }
    const completenessPct = lc.total > 0 ? Math.round((lc.published / lc.total) * 100) : 0
    return {
      ...c,
      students: enrollmentCounts[c.id] || 0,
      lessonsCount: lc.total,
      publishedLessonsCount: lc.published,
      completenessPct,
    }
  })
}

export default function TeacherCourses() {
  const { user, profile, isPlatformAdmin } = useAuth()
  const { tenantId, loading: tenantLoading } = useTenant()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('newest')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')

  const isAdminScope =
    isPlatformAdmin || profile?.role === 'admin' || profile?.role === 'support'

  // Fail-closed: solo consultar cuando el tenant esta resuelto (o es platform admin)
  const tenantResolved = isPlatformAdmin || !tenantLoading

  const { data: coursesData, loading, error } = useData(
    () => loadTeacherCourses(user?.id, tenantId, isAdminScope),
    [user?.id, tenantId, isAdminScope],
    undefined,
    { enabled: !!user && tenantResolved }
  )

  const courses = coursesData || []

  const counts = useMemo(() => {
    let published = 0
    let review = 0
    let draft = 0
    let archived = 0
    for (const c of courses) {
      if (c.status === 'published') published += 1
      else if (c.status === 'review') review += 1
      else if (c.status === 'draft') draft += 1
      else if (c.status === 'archived') archived += 1
    }
    return { total: courses.length, published, review, draft, archived }
  }, [courses])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    const list = courses.filter((c) => {
      const matchStatus = statusFilter === 'all' || c.status === statusFilter
      if (!matchStatus) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q) ||
        c.short_description?.toLowerCase().includes(q)
      )
    })

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'alpha':
          return a.title.localeCompare(b.title)
        case 'alphaDesc':
          return b.title.localeCompare(a.title)
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        case 'students':
          return b.students - a.students
        case 'newest':
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      }
    })
  }, [courses, statusFilter, searchQuery, sortBy])

  if (loading || (!isPlatformAdmin && tenantLoading)) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando cursos docentes...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar los cursos docentes
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Encabezado operativo limpio estándar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">
              Mis Cursos Docentes
            </h1>
            <p className="text-sm text-surface-500">
              Gestiona, edita y realiza seguimiento de tus cursos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/academy/app/docente/cursos/nuevo" className="btn-primary text-sm">
            <Plus className="h-4 w-4" />
            Nuevo curso
          </Link>
          <Link to="/academy/app/docente/contenido" className="btn-secondary text-sm">
            <FolderOpen className="h-4 w-4" />
            Panel de contenido
          </Link>
        </div>
      </div>

      {/* Tarjetas KPI oficiales */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          {
            label: 'Total cursos',
            value: counts.total,
            Icon: BookOpen,
            cls: 'bg-primary-50 text-primary-600',
          },
          {
            label: 'Publicados',
            value: counts.published,
            Icon: CheckCircle2,
            cls: 'bg-emerald-50 text-emerald-600',
          },
          {
            label: 'Borradores y revisión',
            value: counts.draft + counts.review,
            Icon: Clock,
            cls: 'bg-amber-50 text-amber-600',
          },
          {
            label: 'Total alumnos',
            value: courses.reduce((sum, c) => sum + c.students, 0),
            Icon: Users,
            cls: 'bg-sky-50 text-sky-600',
          },
        ].map(({ label, value, Icon, cls }) => (
          <AcademyKpiCard
            key={label}
            icon={<Icon className="h-5 w-5" />}
            iconClassName={cls}
            value={value}
            label={label}
          />
        ))}
      </section>

      {/* Barra de filtros, buscador, orden y toggle Grid/Lista */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todos', count: counts.total },
              { id: 'published', label: 'Publicado', count: counts.published },
              { id: 'review', label: 'En revisión', count: counts.review },
              { id: 'draft', label: 'Borrador', count: counts.draft },
              { id: 'archived', label: 'Archivado', count: counts.archived },
            ] as const
          ).map((tab) => {
            const isActive = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  isActive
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

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en mis cursos..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>

          <div className="w-40 shrink-0">
            <AcademySelect
              ariaLabel="Ordenar cursos"
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={setSortBy}
            />
          </div>

          <div className="inline-flex h-10 shrink-0 items-center rounded-lg border border-surface-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-primary-600 text-white'
                  : 'text-surface-500 hover:bg-surface-100 hover:text-surface-900'
              }`}
              data-tooltip="Vista en cuadrícula"
              aria-label="Vista en cuadrícula"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-primary-600 text-white'
                  : 'text-surface-500 hover:bg-surface-100 hover:text-surface-900'
              }`}
              data-tooltip="Vista en lista"
              aria-label="Vista en lista"
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Listado de cursos */}
      {filtered.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 acad-courses-grid">
            {filtered.map((course) => {
              const meta = STATUS_META[course.status] || STATUS_META.draft
              const StatusIcon = meta.Icon
              const manageUrl = `/academy/app/docente/cursos/${course.slug}`

              return (
                <div key={course.id} className="card-hover acad-kpi-card flex flex-col overflow-hidden group">
                  <Link
                    to={manageUrl}
                    className="relative aspect-video w-full overflow-hidden bg-surface-100 block"
                  >
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={course.title}
                        className="h-full w-full object-cover transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary-50 text-primary-500">
                        <BookOpen className="h-10 w-10" />
                      </div>
                    )}

                    <span
                      className={`absolute top-3 left-3 gap-1.5 shadow-sm ${meta.badgeCls}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {meta.label}
                    </span>

                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/95 px-3 py-1.5 text-[12px] font-semibold text-primary-700 shadow-sm backdrop-blur-sm">
                      <Settings className="h-3.5 w-3.5" />
                      Gestionar
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={manageUrl}
                        className="card-title line-clamp-2 hover:text-primary-600 transition-colors"
                      >
                        {course.title}
                      </Link>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 content-meta">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                        {course.lessonsCount} {course.lessonsCount === 1 ? 'lección' : 'lecciones'}
                      </span>
                      {course.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-surface-400" />
                          {course.duration}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-surface-400" />
                        {course.students} alumno{course.students !== 1 ? 's' : ''}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            course.completenessPct === 100 ? 'bg-emerald-500' : 'bg-primary-600'
                          }`}
                          style={{ width: `${course.completenessPct}%` }}
                        />
                      </div>
                      <span className="content-meta font-semibold text-surface-600 tabular-nums">
                        {course.completenessPct}%
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-surface-100 pt-2.5 content-meta">
                      <Link
                        to={academyRoutes.adminCourseEdit(course.slug)}
                        className="inline-flex items-center gap-1 font-medium text-surface-600 hover:text-primary-600 transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar ficha
                      </Link>
                      <Link
                        to={academyRoutes.courseDetail(course.slug)}
                        className="inline-flex items-center gap-1 font-medium text-surface-600 hover:text-primary-600 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Vista previa
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((course) => {
              const meta = STATUS_META[course.status] || STATUS_META.draft
              const StatusIcon = meta.Icon
              const manageUrl = `/academy/app/docente/cursos/${course.slug}`

              return (
                <div
                  key={course.id}
                  className="card-hover acad-kpi-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
                >
                  <Link
                    to={manageUrl}
                    className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-surface-100 sm:w-40"
                  >
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={course.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-primary-50 text-primary-500">
                        <BookOpen className="h-8 w-8" />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={manageUrl}
                        className="content-item-title hover:text-primary-600 transition-colors"
                      >
                        {course.title}
                      </Link>
                      <span className={`gap-1 ${meta.badgeCls}`}>
                        <StatusIcon className="h-3 w-3" />
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 content-meta">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                        {course.lessonsCount} lecciones ({course.completenessPct}% publicadas)
                      </span>
                      {course.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-surface-400" />
                          {course.duration}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-surface-400" />
                        {course.students} alumno{course.students !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link to={manageUrl} className="btn-primary px-3 py-2">
                      <Settings className="h-3.5 w-3.5" />
                      Gestionar
                    </Link>
                    <Link
                      to={academyRoutes.adminCourseEdit(course.slug)}
                      className="btn-secondary px-3 py-2"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-3">
            <BookOpen className="h-7 w-7" />
          </span>
          <h3 className="text-base font-bold text-surface-900">
            {courses.length === 0
              ? 'Aún no tienes cursos creados'
              : 'No hay cursos que coincidan con el filtro'}
          </h3>
          <p className="mt-1 text-sm text-surface-500">
            {courses.length === 0
              ? 'Crea tu primer curso para comenzar a estructurar módulos y lecciones.'
              : 'Prueba cambiando el estado seleccionado o limpiando el buscador.'}
          </p>
          <div className="mt-5">
            {courses.length === 0 ? (
              <Link to="/academy/app/docente/cursos/nuevo" className="btn-primary text-sm">
                <Plus className="h-4 w-4" />
                Crear primer curso
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all')
                  setSearchQuery('')
                }}
                className="btn-secondary text-sm cursor-pointer"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
