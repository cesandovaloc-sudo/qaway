import { useState, useMemo, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  LayoutGrid,
  List,
  Play,
  Search,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { getEnrollments, getCoursesProgressBatch } from '@/lib/services'
import type { CourseProgress, Enrollment } from '@/lib/types'

type StatusFilter = 'active' | 'completed' | 'all'
type SortOption = 'recent' | 'alpha' | 'progress'
type ViewMode = 'grid' | 'list'

export default function MyCourses() {
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [isSortOpen, setIsSortOpen] = useState(false)
  const sortRef = useRef<HTMLDivElement>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'recent', label: 'Recientes' },
    { value: 'alpha', label: 'Alfabético (A-Z)' },
    { value: 'progress', label: 'Mayor progreso' },
  ]
  const activeSortLabel = sortOptions.find((o) => o.value === sortBy)?.label || 'Recientes'

  const { data: enrollments, loading } = useData(
    () => (user?.id ? getEnrollments(user.id) : Promise.resolve<Enrollment[]>([])),
    [user?.id, tenantId]
  )

  const courseIds = useMemo(
    () =>
      (enrollments || [])
        .map((e) => e.course?.id)
        .filter((id): id is string => Boolean(id)),
    [enrollments]
  )

  const { data: progressMap } = useData(
    () =>
      user?.id && courseIds.length > 0
        ? getCoursesProgressBatch(user.id, courseIds).catch(() => ({} as Record<string, CourseProgress | null>))
        : Promise.resolve({} as Record<string, CourseProgress | null>),
    [user?.id, courseIds.join(',')]
  )

  const allList = enrollments || []
  const activeCount = allList.filter((e) => e.status !== 'completed').length
  const completedCount = allList.filter((e) => e.status === 'completed').length
  const totalCount = allList.length

  const globalPct = useMemo(() => {
    if (!totalCount) return 0
    if (!progressMap) return Math.round((completedCount / totalCount) * 100)
    const sum = allList.reduce((acc, e) => {
      if (e.status === 'completed') return acc + 100
      const p = e.course?.id ? progressMap[e.course.id] : null
      return acc + (p?.percentage || 0)
    }, 0)
    return Math.round(sum / totalCount)
  }, [allList, totalCount, completedCount, progressMap])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    const list = allList.filter((e) => {
      if (!e.course) return false
      if (statusFilter === 'active' && e.status === 'completed') return false
      if (statusFilter === 'completed' && e.status !== 'completed') return false
      if (q && !e.course.title.toLowerCase().includes(q)) return false
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha') {
        return (a.course?.title || '').localeCompare(b.course?.title || '', 'es')
      }
      if (sortBy === 'progress') {
        const pa = a.status === 'completed' ? 100 : (a.course?.id ? progressMap?.[a.course.id]?.percentage || 0 : 0)
        const pb = b.status === 'completed' ? 100 : (b.course?.id ? progressMap?.[b.course.id]?.percentage || 0 : 0)
        return pb - pa
      }
      const da = new Date(a.enrolled_at || 0).getTime()
      const db = new Date(b.enrolled_at || 0).getTime()
      return db - da
    })
  }, [allList, statusFilter, searchQuery, sortBy, progressMap])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando tus cursos...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Banner superior compacto con imagen difuminada y degradado azul de marca */}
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

        <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_240px] lg:items-center">
          <div>
            <span className="text-xs font-bold tracking-wider text-primary-600 uppercase">
              QAWAY ACADEMY
            </span>
            <h1 className="section-title mt-1">
              Sigue aprendiendo y potencia tus proyectos
            </h1>
            <p className="section-subtitle mt-1.5 max-w-xl text-surface-700">
              Cursos prácticos, herramientas y recursos para aplicar en tu trabajo y negocio.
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

          {/* Tarjeta compacta de progreso global */}
          <div className="rounded-[10px] border border-surface-200/90 bg-white/90 backdrop-blur-sm p-4 shadow-sm">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-500">
                Mi progreso
              </span>
              <span className="badge-primary">{completedCount} de {totalCount}</span>
            </div>
            <div className="text-2xl font-extrabold text-surface-900 tabular-nums">
              {globalPct}%
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-200">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-500"
                style={{ width: `${globalPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Cabecera de sección + barra de herramientas */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[18px] font-bold text-surface-900">Mis Cursos</h2>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Tabs de estado */}
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {[
              { id: 'active' as const, label: 'En curso', count: activeCount },
              { id: 'completed' as const, label: 'Completados', count: completedCount },
              { id: 'all' as const, label: 'Todos', count: totalCount },
            ].map((tab) => {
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

          {/* Buscador + Orden custom + Switch Grid/Lista en una sola fila */}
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

            <div className="relative shrink-0" ref={sortRef}>
              <button
                type="button"
                onClick={() => setIsSortOpen((prev) => !prev)}
                aria-expanded={isSortOpen}
                aria-label="Ordenar cursos"
                className="inline-flex h-10 items-center justify-between gap-2.5 rounded-lg border border-surface-300 bg-white px-3.5 text-[13px] font-medium text-surface-700 transition-colors hover:bg-surface-50 hover:text-surface-900 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15 cursor-pointer"
              >
                <span>{activeSortLabel}</span>
                <ChevronDown className={`h-4 w-4 text-surface-400 transition-transform duration-150 ${isSortOpen ? 'rotate-180' : ''}`} />
              </button>

              {isSortOpen && (
                <div
                  className="absolute right-0 top-full z-40 mt-1.5 w-48 rounded-[10px] border border-surface-200 bg-white p-1.5 shadow-lg ring-1 ring-black/5"
                  role="listbox"
                >
                  {sortOptions.map((opt) => {
                    const selected = opt.value === sortBy
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setSortBy(opt.value)
                          setIsSortOpen(false)
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer ${
                          selected
                            ? 'bg-primary-50 font-semibold text-primary-700'
                            : 'font-medium text-surface-700 hover:bg-surface-100 hover:text-surface-900'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check className="h-3.5 w-3.5 text-primary-600" />}
                      </button>
                    )
                  })}
                </div>
              )}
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
      </div>

      {/* Listado de cursos */}
      {filtered.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((enrollment) => {
              const course = enrollment.course
              if (!course) return null
              const isCompleted = enrollment.status === 'completed'
              const prog = progressMap?.[course.id]
              const pct = isCompleted ? 100 : (prog?.percentage || 0)
              const targetUrl = isCompleted
                ? '/academy/app/panel/certificados'
                : `/academy/app/panel/cursos/${course.slug}`

              return (
                <div key={enrollment.id} className="card-hover flex flex-col overflow-hidden group">
                  <Link to={targetUrl} className="relative aspect-video w-full overflow-hidden bg-surface-100 block">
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
                    <span className={`absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold shadow-sm backdrop-blur-sm border ${
                      isCompleted
                        ? 'bg-emerald-50/95 border-emerald-200 text-emerald-700'
                        : 'bg-white/95 border-white/80 text-primary-700'
                    }`}>
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completado
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          En curso
                        </>
                      )}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col p-4">
                    <Link to={targetUrl} className="card-title line-clamp-2 hover:text-primary-600 transition-colors">
                      {course.title}
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-surface-500">
                      {prog && prog.total > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                          {prog.completed}/{prog.total} lecciones
                        </span>
                      )}
                      {course.duration && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-surface-400" />
                          {course.duration}
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-200">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isCompleted ? 'bg-emerald-500' : 'bg-primary-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-surface-600 tabular-nums">
                        {pct}%
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-3 border-t border-surface-100">
                      <span className="text-xs text-surface-400 truncate">
                        {course.category || course.level || 'Qaway Academy'}
                      </span>
                      <Link
                        to={targetUrl}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-4 py-2 text-[13px] font-semibold text-primary-700 shadow-xs hover:bg-primary-600 hover:border-primary-600 hover:text-white transition-all shrink-0"
                      >
                        {isCompleted ? (
                          <>
                            <Award className="h-3.5 w-3.5" />
                            Certificado
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 fill-current" />
                            Continuar
                          </>
                        )}
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((enrollment) => {
              const course = enrollment.course
              if (!course) return null
              const isCompleted = enrollment.status === 'completed'
              const prog = progressMap?.[course.id]
              const pct = isCompleted ? 100 : (prog?.percentage || 0)
              const targetUrl = isCompleted
                ? '/academy/app/panel/certificados'
                : `/academy/app/panel/cursos/${course.slug}`

              return (
                <div key={enrollment.id} className="card-hover p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-surface-100">
                      {course.image_url ? (
                        <img src={course.image_url} alt={course.title} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-primary-50 text-primary-500">
                          <BookOpen className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link to={targetUrl} className="card-title truncate block hover:text-primary-600 transition-colors">
                        {course.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-surface-500">
                        <span className={isCompleted ? 'badge-success' : 'badge-primary'}>
                          {isCompleted ? 'Completado' : 'En curso'}
                        </span>
                        {prog && prog.total > 0 && (
                          <span>{prog.completed}/{prog.total} lecciones</span>
                        )}
                        {course.duration && <span>{course.duration}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="w-28 hidden md:block">
                      <div className="flex justify-between text-xs font-semibold text-surface-600 mb-1">
                        <span>Progreso</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-200">
                        <div
                          className={`h-full rounded-full ${isCompleted ? 'bg-emerald-500' : 'bg-primary-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <Link to={targetUrl} className="btn-primary">
                      {isCompleted ? 'Ver certificado' : 'Continuar'}
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
            <BookOpen className="h-7 w-7" />
          </span>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">
            {searchQuery
              ? 'No encontramos cursos con ese nombre'
              : statusFilter === 'completed'
                ? 'Aún no tienes cursos completados'
                : 'No tienes cursos inscritos'}
          </h3>
          <p className="text-sm text-surface-500 mb-6">
            {searchQuery
              ? 'Prueba con otro término o limpia los filtros.'
              : 'Explora el catálogo y encuentra el curso perfecto para ti.'}
          </p>
          <Link to="/academy/app/panel/explorar" className="btn-primary">
            Explorar Cursos
          </Link>
        </div>
      )}
    </div>
  )
}
