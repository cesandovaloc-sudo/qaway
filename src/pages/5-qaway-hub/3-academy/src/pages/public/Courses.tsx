import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Filter,
  Layers,
  MonitorPlay,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useData } from '@/hooks/useData'
import {
  getCachedCategoriesSync,
  getCachedCoursesSync,
  getCategories,
  getCourses,
} from '@/lib/services'
import { academyRoutes } from '@/lib/routes'
import type { Course } from '@/lib/types'

type SortOption = 'recent' | 'title' | 'free'

const SORT_LABELS: Record<SortOption, string> = {
  recent: 'Más recientes',
  title: 'Título (A–Z)',
  free: 'Gratis primero',
}

const LEVELS = ['Principiante', 'Intermedio', 'Avanzado']

function formatPrice(course: Course) {
  if (course?.is_free) return 'Gratis'
  if (course?.price == null || course.price === '') return 'Consultar'
  if (typeof course.price === 'number') return `S/ ${course.price}`
  const str = String(course.price).replace(/^\$/, '').trim()
  return `S/ ${str}`
}

function PublicCourseCard({ course }: { course: Course }) {
  return (
    <article className="card group flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-300 ease-out hover:border-primary-300 hover:shadow-md">
      <Link
        to={academyRoutes.courseDetail(course.slug)}
        className="relative block aspect-video w-full overflow-hidden bg-surface-100"
      >
        {course.image_url ? (
          <img
            src={course.image_url}
            alt={course.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary-50 text-primary-600">
            <BookOpen className="h-10 w-10" />
          </div>
        )}

        {course.featured && (
          <span className="absolute left-3 top-3 rounded-md bg-[#0066ff] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-xs">
            Destacado
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          {course.category && (
            <span className="inline-flex items-center rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-bold text-[#0066ff]">
              {course.category}
            </span>
          )}
        </div>

        <h3 className="mt-3 line-clamp-2 text-[16px] font-bold leading-snug text-[#19283b]">
          <Link
            to={academyRoutes.courseDetail(course.slug)}
            className="transition-colors hover:text-[#0066ff]"
          >
            {course.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-surface-600">
          {course.description ||
            'Aprende los fundamentos y mejores prácticas paso a paso con ejemplos aplicados.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-surface-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-surface-400" />
            {course.duration || 'A tu ritmo'}
          </span>
          {course.level && (
            <span className="inline-flex items-center gap-1">
              <BarChart3 className="h-3.5 w-3.5 text-surface-400" />
              {course.level}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-surface-100 pt-4 mt-4">
          <span
            className={`text-sm font-extrabold tabular-nums ${
              course.is_free ? 'text-emerald-600' : 'text-[#19283b]'
            }`}
          >
            {formatPrice(course)}
          </span>
          <Link
            to={academyRoutes.courseDetail(course.slug)}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0066ff] transition-colors hover:text-[#0052cc]"
          >
            Ver contenido
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default function Courses() {
  const { user } = useAuth()
  const {
    data: courses,
    loading: coursesLoading,
    error,
  } = useData(() => getCourses({ status: 'published' }), [], getCachedCoursesSync())
  const { data: dbCategories } = useData(
    () => getCategories({ activeOnly: true }),
    [],
    getCachedCategoriesSync()
  )
  const loading = coursesLoading && !courses

  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedLevels, setSelectedLevels] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [sortMenuOpen, setSortMenuOpen] = useState(false)
  const sortMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleOutside(e: globalThis.MouseEvent) {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const allCourses = useMemo(() => courses || [], [courses])

  const categoryItems = useMemo(() => {
    const orderMap = new Map((dbCategories || []).map((c, i) => [c.name, i]))
    const counts = new Map<string, number>()
    for (const c of allCourses) {
      if (!c.category) continue
      counts.set(c.category, (counts.get(c.category) || 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (orderMap.get(a.name) ?? 999) - (orderMap.get(b.name) ?? 999))
  }, [allCourses, dbCategories])

  const levelItems = useMemo(() => {
    const counts = new Map<string, number>()
    for (const lvl of LEVELS) counts.set(lvl, 0)
    for (const c of allCourses) {
      if (c.level) counts.set(c.level, (counts.get(c.level) || 0) + 1)
    }
    return LEVELS.map((name) => ({ name, count: counts.get(name) || 0 }))
  }, [allCourses])

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = allCourses.filter((course) => {
      const catOk =
        selectedCategories.length === 0 ||
        (course.category ? selectedCategories.includes(course.category) : false)
      const lvlOk =
        selectedLevels.length === 0 ||
        (course.level ? selectedLevels.includes(course.level) : false)
      const qOk =
        !q ||
        course.title?.toLowerCase().includes(q) ||
        course.description?.toLowerCase().includes(q) ||
        course.category?.toLowerCase().includes(q)
      return catOk && lvlOk && qOk
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'free') return Number(Boolean(b.is_free)) - Number(Boolean(a.is_free))
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    })
  }, [allCourses, selectedCategories, selectedLevels, searchQuery, sortBy])

  const toggleCategory = (name: string) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    )
  }

  const toggleLevel = (name: string) => {
    setSelectedLevels((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    )
  }

  const clearFilters = () => {
    setSelectedCategories([])
    setSelectedLevels([])
    setSearchQuery('')
  }

  const hasFilters =
    selectedCategories.length > 0 || selectedLevels.length > 0 || searchQuery.trim().length > 0

  return (
    <div className="bg-[#f8fafc] pt-24 pb-16 sm:pt-28 sm:pb-20">
      {/* ===== HERO WEB DE QAWAY ACADEMY ===== */}
      <section className="page-container mb-12">
        <div className="relative overflow-hidden rounded-2xl border border-primary-200/80 bg-gradient-to-br from-[#eff6ff] via-white to-[#dbeafe] p-6 sm:p-10 shadow-xs">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
            <div className="space-y-5">
              <span className="inline-flex items-center rounded-full border border-[#bfdbfe] bg-white px-3.5 py-1 text-xs font-bold text-[#0066ff] shadow-2xs">
                Qaway Academy
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#19283b] sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                Aprende, aplica y potencia tu trabajo
              </h1>

              <p className="max-w-xl text-[15px] sm:text-base leading-relaxed text-surface-600">
                Cursos prácticos, rutas de aprendizaje y herramientas digitales diseñadas para profesionales y equipos.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#catalogo-cursos"
                  className="btn-primary"
                >
                  Explorar cursos
                  <ArrowDown className="h-4 w-4" />
                </a>
                {user ? (
                  <Link to="/academy/app/panel" className="btn-secondary bg-white">
                    Ir a mi panel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    to="/login?redirect=/academy/app/panel"
                    className="btn-secondary bg-white"
                  >
                    Iniciar sesión
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-[13px] font-semibold text-[#19283b]">
                <span className="inline-flex items-center gap-2">
                  <MonitorPlay className="h-4 w-4 text-[#0066ff]" />
                  Cursos prácticos
                </span>
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#0066ff]" />
                  Rutas guiadas
                </span>
                <span className="inline-flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#0066ff]" />
                  Certificación
                </span>
              </div>
            </div>

            <div className="relative">
              <div className="overflow-hidden rounded-2xl border border-primary-200/70 bg-white p-2 shadow-lg">
                <img
                  src="/assets/pages/4-academy/banner-mis-cursos.webp"
                  alt="Plataforma Qaway Academy"
                  className="aspect-[16/10] w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CATÁLOGO DE CURSOS ===== */}
      <section id="catalogo-cursos" className="page-container scroll-mt-24 space-y-6">
        {/* Cabecera + buscador + orden */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#19283b]">
              Explora nuestros cursos
            </h2>
            <p className="mt-1 text-sm text-surface-600">
              Elige el curso que mejor se adapte a tus objetivos profesionales.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cursos..."
                className="w-full rounded-lg border border-surface-200 bg-white py-2 pl-9 pr-8 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-[#0066ff] focus:outline-none focus:ring-2 focus:ring-[#0066ff]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-700"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative" ref={sortMenuRef}>
              <button
                type="button"
                onClick={() => setSortMenuOpen((prev) => !prev)}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition-colors ${
                  sortMenuOpen
                    ? 'border-[#0066ff] bg-[#eff6ff] text-[#0066ff]'
                    : 'border-surface-200 bg-white text-surface-700 hover:bg-surface-50'
                }`}
                aria-expanded={sortMenuOpen}
              >
                <span>{SORT_LABELS[sortBy]}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${sortMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {sortMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-44 rounded-[12px] border border-surface-200 bg-white p-1.5 shadow-xl ring-1 ring-black/5 z-30">
                  {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSortBy(key)
                        setSortMenuOpen(false)
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                        sortBy === key
                          ? 'bg-[#eff6ff] text-[#0066ff]'
                          : 'text-surface-700 hover:bg-surface-100'
                      }`}
                    >
                      <span>{SORT_LABELS[key]}</span>
                      {sortBy === key && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Layout 2 columnas: Sidebar filtros + Grid de cursos */}
        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
          {/* Sidebar de filtros */}
          <aside className="card p-5 space-y-5 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-surface-100 pb-3">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-[#0066ff]" />
                <h3 className="text-[14px] font-bold text-[#19283b]">Filtros</h3>
              </div>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066ff] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  Limpiar
                </button>
              )}
            </div>

            {/* Categorías */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-surface-500">
                Categorías
              </p>
              <div className="space-y-2">
                {categoryItems.map((cat) => {
                  const checked = selectedCategories.includes(cat.name)
                  return (
                    <label
                      key={cat.name}
                      className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-surface-700 hover:text-[#19283b]"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategory(cat.name)}
                          className="h-4 w-4 rounded border-surface-300 text-[#0066ff] focus:ring-[#0066ff]"
                        />
                        <span className={`truncate ${checked ? 'font-semibold text-[#19283b]' : ''}`}>
                          {cat.name}
                        </span>
                      </span>
                      <span className="text-xs text-surface-400 tabular-nums">({cat.count})</span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Nivel */}
            <div className="space-y-2.5 border-t border-surface-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-surface-500">
                Nivel
              </p>
              <div className="space-y-2">
                {levelItems.map((lvl) => {
                  const checked = selectedLevels.includes(lvl.name)
                  return (
                    <label
                      key={lvl.name}
                      className="flex cursor-pointer items-center justify-between gap-2 text-[13px] text-surface-700 hover:text-[#19283b]"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleLevel(lvl.name)}
                          className="h-4 w-4 rounded border-surface-300 text-[#0066ff] focus:ring-[#0066ff]"
                        />
                        <span className={`truncate ${checked ? 'font-semibold text-[#19283b]' : ''}`}>
                          {lvl.name}
                        </span>
                      </span>
                      <span className="text-xs text-surface-400 tabular-nums">({lvl.count})</span>
                    </label>
                  )
                })}
              </div>
            </div>
          </aside>

          {/* Grid derecho de cursos */}
          <div className="min-w-0">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
                  <p className="mt-3 text-sm text-surface-500">Cargando cursos...</p>
                </div>
              </div>
            ) : error ? (
              <div className="card p-12 text-center">
                <h3 className="text-lg font-bold text-[#19283b] mb-2">
                  No pudimos cargar el catálogo
                </h3>
                <p className="text-sm text-surface-500 max-w-md mx-auto">
                  La consulta de cursos falló. Intenta recargar la página en unos segundos.
                </p>
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="card p-12 text-center">
                <Search className="mx-auto h-10 w-10 text-surface-400 mb-3" />
                <h3 className="text-base font-bold text-[#19283b] mb-1">
                  No encontramos cursos con esos filtros
                </h3>
                <p className="text-sm text-surface-500 mb-4">
                  Prueba limpiando los filtros o usando otro término de búsqueda.
                </p>
                {hasFilters && (
                  <button type="button" onClick={clearFilters} className="btn-primary text-xs">
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs font-semibold text-surface-500">
                  Mostrando <span className="font-bold text-[#19283b] tabular-nums">{filteredCourses.length}</span>{' '}
                  curso{filteredCourses.length !== 1 ? 's' : ''}
                </p>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCourses.map((course) => (
                    <PublicCourseCard key={course.slug} course={course} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
