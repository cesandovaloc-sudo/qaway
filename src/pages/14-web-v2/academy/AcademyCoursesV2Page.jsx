import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock3,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import WebV2Layout from '../shared/WebV2Layout'
import { WebH2, WebCardTitle } from '../shared/WebTypography'
import {
  getCachedCategoriesSync,
  getCachedCoursesSync,
  getCategories,
  getCourses,
} from '@/pages/5-qaway-hub/3-academy/src/lib/services'

const SORT_LABELS = {
  recent: 'Más recientes',
  title: 'Título (A–Z)',
  free: 'Gratis primero',
}

const MODALITIES = [
  { key: 'all', label: 'Todas' },
  { key: 'free', label: 'Gratis' },
  { key: 'paid', label: 'De pago' },
]

const LEVELS = ['Principiante', 'Intermedio', 'Avanzado']

function formatPrice(course) {
  if (course?.is_free) return 'Gratis'
  if (course?.price == null || course.price === '') return 'Consultar'
  if (typeof course.price === 'number') return `S/ ${course.price}`
  const str = String(course.price).replace(/^\$/, '').trim()
  return `S/ ${str}`
}

export default function AcademyCoursesV2Page() {
  const [courses, setCourses] = useState(() => getCachedCoursesSync() || [])
  const [dbCategories, setDbCategories] = useState(() => getCachedCategoriesSync() || [])
  const [loading, setLoading] = useState(() => !(getCachedCoursesSync()?.length))
  const [search, setSearch] = useState('')
  const [selectedCategories, setSelectedCategories] = useState([])
  const [selectedLevels, setSelectedLevels] = useState([])
  const [modality, setModality] = useState('all')
  const [sortBy, setSortBy] = useState('recent')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const loadCatalog = useCallback(async (isActive = () => true, forceRefresh = false) => {
    setLoadError(null)
    if (forceRefresh || !(getCachedCoursesSync()?.length)) {
      setLoading(true)
    }
    try {
      const [coursesData, categoriesData] = await Promise.all([
        getCourses({}, forceRefresh),
        getCategories({}, forceRefresh),
      ])
      if (!isActive()) return
      setCourses(Array.isArray(coursesData) ? coursesData : [])
      setDbCategories(Array.isArray(categoriesData) ? categoriesData : [])
    } catch (err) {
      if (!isActive()) return
      setLoadError(err?.message || 'No pudimos cargar el catálogo de cursos.')
    } finally {
      if (isActive()) setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    loadCatalog(() => active, false)
    return () => {
      active = false
    }
  }, [loadCatalog])

  const categoryItems = useMemo(() => {
    const orderMap = new Map((dbCategories || []).map((c, i) => [c.name, i]))
    const counts = new Map()
    for (const c of courses) {
      if (!c.category) continue
      counts.set(c.category, (counts.get(c.category) || 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (orderMap.get(a.name) ?? 999) - (orderMap.get(b.name) ?? 999))
  }, [courses, dbCategories])

  const levelItems = useMemo(() => {
    const counts = new Map()
    for (const lvl of LEVELS) counts.set(lvl, 0)
    for (const c of courses) {
      if (c.level) counts.set(c.level, (counts.get(c.level) || 0) + 1)
    }
    return LEVELS.map((name) => ({ name, count: counts.get(name) || 0 }))
  }, [courses])

  const toggleCategory = (name) => {
    setSelectedCategories((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    )
  }

  const toggleLevel = (lvl) => {
    setSelectedLevels((prev) =>
      prev.includes(lvl) ? prev.filter((item) => item !== lvl) : [...prev, lvl]
    )
  }

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = courses.filter((course) => {
      const catOk =
        selectedCategories.length === 0 ||
        (course.category ? selectedCategories.includes(course.category) : false)
      const lvlOk =
        selectedLevels.length === 0 ||
        (course.level ? selectedLevels.includes(course.level) : false)
      const isCourseFree = Boolean(course.is_free) || Number(course.price || 0) === 0
      const modOk =
        modality === 'all' ||
        (modality === 'free' ? isCourseFree : !isCourseFree)
      const qOk =
        !q ||
        course.title?.toLowerCase().includes(q) ||
        course.description?.toLowerCase().includes(q) ||
        course.category?.toLowerCase().includes(q) ||
        course.level?.toLowerCase().includes(q)
      return catOk && lvlOk && modOk && qOk
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'free') return Number(Boolean(b.is_free)) - Number(Boolean(a.is_free))
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    })
  }, [courses, search, selectedCategories, selectedLevels, modality, sortBy])

  const hasFilters =
    search.trim() !== '' ||
    selectedCategories.length > 0 ||
    selectedLevels.length > 0 ||
    modality !== 'all'

  const activeFilterCount =
    selectedCategories.length +
    selectedLevels.length +
    (modality !== 'all' ? 1 : 0) +
    (sortBy !== 'recent' ? 1 : 0)

  const resetFilters = () => {
    setSearch('')
    setSelectedCategories([])
    setSelectedLevels([])
    setModality('all')
    setSortBy('recent')
  }

  useEffect(() => {
    if (!mobileFiltersOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileFiltersOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileFiltersOpen])

  return (
    <WebV2Layout>
      {/* Catálogo fijo en viewport: header y filtros estáticos, solo la grilla de cursos hace scroll */}
      <section
        id="catalogo-cursos"
        className="bg-[var(--qw2-bg-light)] pt-20 pb-12 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:pb-0"
      >
        {/* Header estático del catálogo */}
        <div className="shrink-0 border-b border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)]">
          <div className="mx-auto flex max-w-[1330px] flex-col gap-3 px-4 py-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
            <div>
              <WebH2>Explora nuestros cursos</WebH2>
              <p className="mt-1 text-sm text-[var(--qw2-text-muted)]">
                Elige el curso que mejor se adapte a tus objetivos profesionales.
              </p>
            </div>
            <p className="text-sm font-medium text-[var(--qw2-text-secondary)] tabular-nums">
              Mostrando{' '}
              <span className="font-bold text-[var(--qw2-text-primary)]">
                {filteredCourses.length}
              </span>{' '}
              curso{filteredCourses.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {/* Barra compacta de filtros en móvil (< lg) */}
        <div className="border-b border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] lg:hidden">
          <div className="mx-auto max-w-[1330px] space-y-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--qw2-text-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar cursos..."
                  aria-label="Buscar cursos"
                  className="w-full rounded-[10px] border border-[var(--qw2-border-light)] bg-[var(--qw2-bg-light)] py-2 pl-9 pr-8 text-sm text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] focus:border-[var(--qw2-primary)] focus:bg-[var(--qw2-surface-white)] focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--qw2-text-muted)] hover:text-[var(--qw2-text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="mobile-courses-filter-drawer"
                className={`qw2-filter-btn gap-1.5 ${activeFilterCount > 0 ? 'is-active' : ''}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filtros</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[11px] font-bold text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {categoryItems.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  type="button"
                  onClick={() => setSelectedCategories([])}
                  className={`qw2-filter-btn ${selectedCategories.length === 0 ? 'is-active' : ''}`}
                >
                  Todas
                </button>
                {categoryItems.map((cat) => {
                  const isActive = selectedCategories.includes(cat.name)
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => toggleCategory(cat.name)}
                      className={`qw2-filter-btn ${isActive ? 'is-active' : ''}`}
                    >
                      {cat.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1330px] flex-1 flex-col px-4 sm:px-6 lg:min-h-0">
          {/* Layout 2 columnas: Sidebar fija + Grid con scroll propio */}
          <div className="mt-6 flex flex-1 flex-col gap-8 lg:mt-0 lg:min-h-0 lg:flex-row">
            {/* Sidebar izquierda fija (solo desktop lg+, scrollbar oculto) */}
            <aside className="hidden shrink-0 lg:block lg:w-72 lg:overflow-y-auto lg:py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="rounded-2xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] p-5 shadow-[0_12px_34px_rgba(0,0,0,0.05)]">
                {/* Búsqueda con botón */}
                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--qw2-text-muted)]" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar cursos..."
                      className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-bg-light)] py-2.5 pl-9 pr-3 text-sm text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] focus:border-[var(--qw2-primary)] focus:bg-[var(--qw2-surface-white)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Buscar cursos"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white shadow-sm transition hover:bg-[var(--qw2-primary-hover)]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                {/* Ordenar */}
                <div className="mt-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Ordenar por
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(SORT_LABELS).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSortBy(key)}
                        className={`qw2-filter-btn !px-3 !py-1.5 !text-xs ${sortBy === key ? 'is-active' : ''}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Modalidad */}
                <div className="mt-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Modalidad
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {MODALITIES.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setModality(item.key)}
                        className={`qw2-filter-btn !px-3 !py-1.5 !text-xs ${modality === item.key ? 'is-active' : ''}`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="my-5 border-t border-[var(--qw2-border-subtle)]" />

                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Categorías
                  </h3>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--qw2-primary)] hover:underline"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Limpiar
                    </button>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  {categoryItems.map((cat) => {
                    const checked = selectedCategories.includes(cat.name)
                    return (
                      <label
                        key={cat.name}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm transition ${
                          checked
                            ? 'bg-[var(--qw2-primary-soft)] font-semibold text-[var(--qw2-primary)]'
                            : 'text-[var(--qw2-text-secondary)] hover:bg-[var(--qw2-bg-light)] hover:text-[var(--qw2-text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat.name)}
                            className="h-4 w-4 rounded border-[var(--qw2-border-light)] accent-[var(--qw2-primary)] focus:ring-[var(--qw2-primary)]"
                          />
                          <span>{cat.name}</span>
                        </span>
                        <span className="text-xs text-[var(--qw2-text-muted)] tabular-nums">{cat.count}</span>
                      </label>
                    )
                  })}
                </div>

                <div className="my-5 border-t border-[var(--qw2-border-subtle)]" />

                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">Nivel</h3>
                <div className="mt-3 space-y-2">
                  {levelItems.map((lvl) => {
                    const checked = selectedLevels.includes(lvl.name)
                    return (
                      <label
                        key={lvl.name}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm transition ${
                          checked
                            ? 'bg-[var(--qw2-primary-soft)] font-semibold text-[var(--qw2-primary)]'
                            : 'text-[var(--qw2-text-secondary)] hover:bg-[var(--qw2-bg-light)] hover:text-[var(--qw2-text-primary)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleLevel(lvl.name)}
                            className="h-4 w-4 rounded border-[var(--qw2-border-light)] accent-[var(--qw2-primary)] focus:ring-[var(--qw2-primary)]"
                          />
                          <span>{lvl.name}</span>
                        </span>
                        <span className="text-xs text-[var(--qw2-text-muted)] tabular-nums">{lvl.count}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </aside>

            {/* Grid de cursos (único contenedor que hace scroll en desktop, scrollbar oculto) */}
            <div className="flex-1 lg:overflow-y-auto lg:py-6 lg:px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {loading ? (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-80 animate-pulse rounded-2xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] p-5"
                    />
                  ))}
                </div>
              ) : loadError && courses.length === 0 ? (
                <div className="rounded-2xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] p-12 text-center">
                  <WebH2 className="text-xl">No se pudo cargar el catálogo</WebH2>
                  <p className="mt-2 text-sm text-[var(--qw2-text-muted)]">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={() => loadCatalog(() => true, true)}
                    className="qw2-btn-primary mt-5"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reintentar
                  </button>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] p-12 text-center">
                  <WebH2 className="text-xl">No se encontraron cursos</WebH2>
                  <p className="mt-2 text-sm text-[var(--qw2-text-muted)]">
                    Prueba ajustando los filtros o términos de búsqueda.
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="qw2-btn-secondary mt-5"
                    >
                      Ver todos los cursos
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredCourses.map((course) => {
                    const catName = course.category || 'Curso'
                    const targetUrl = course.slug
                      ? `/v2/academy/app/cursos/${course.slug}`
                      : '/v2/academy/app/cursos'

                    return (
                      <Link
                        key={course.id}
                        to={targetUrl}
                        className="block h-full"
                      >
                        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] shadow-[0_12px_34px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_45px_rgba(0,0,0,0.09)]">
                          <div className="border-b border-[var(--qw2-border-light)] bg-gradient-to-b from-[var(--qw2-surface-canvas)] to-[var(--qw2-surface-ice)] p-4 pb-0">
                            <div className="aspect-[16/10] w-full overflow-hidden rounded-t-[8px] border border-b-0 border-black/6 bg-[var(--qw2-surface-white)]">
                              {course.thumbnail_url || course.image_url ? (
                                <img
                                  src={course.thumbnail_url || course.image_url}
                                  alt={course.title}
                                  className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--qw2-primary-soft)] to-[var(--qw2-surface-ice)]">
                                  <BookOpen className="h-10 w-10 text-[var(--qw2-primary)]/40" />
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-6">
                            <div>
                              <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--qw2-primary-soft)] px-3 py-1 text-[11px] font-bold text-[var(--qw2-primary)]">
                                  {course.featured && <Sparkles size={11} />}
                                  <span>{catName}</span>
                                </span>
                                <span className="text-sm font-bold text-[var(--qw2-primary)]">
                                  {formatPrice(course)}
                                </span>
                              </div>

                              <WebCardTitle as="h3" className="mb-2 line-clamp-2 text-[var(--qw2-text-primary)]">
                                {course.title}
                              </WebCardTitle>

                              <p className="line-clamp-2 text-[14.5px] leading-[1.55] text-[var(--qw2-text-muted)]">
                                {course.description ||
                                  'Aprende los fundamentos y mejores prácticas paso a paso con ejemplos aplicados.'}
                              </p>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-[var(--qw2-border-subtle)] pt-4">
                              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--qw2-text-secondary)]">
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock3 size={14} className="text-[var(--qw2-text-muted)]" />
                                  <span>{course.duration || 'A tu ritmo'}</span>
                                </span>
                                {course.level ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <BarChart3 size={14} className="text-[var(--qw2-text-muted)]" />
                                    <span>{course.level}</span>
                                  </span>
                                ) : null}
                              </div>
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--qw2-border-light)] text-[var(--qw2-primary)] transition-colors group-hover:border-[var(--qw2-primary)] group-hover:bg-[var(--qw2-primary)] group-hover:text-white">
                                <ArrowRight size={15} />
                              </span>
                            </div>
                          </div>
                        </article>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Drawer / Bottom Sheet de filtros en móvil (< lg) */}
        {mobileFiltersOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end bg-slate-950/45 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <div
              id="mobile-courses-filter-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Filtrar cursos"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full flex-col rounded-t-2xl border-t border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--qw2-border-light)] px-5 py-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[var(--qw2-primary)]" />
                  <h3 className="text-base font-bold text-[var(--qw2-text-primary)]">
                    Filtrar cursos
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Cerrar filtros"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--qw2-border-light)] text-[var(--qw2-text-secondary)] hover:bg-[var(--qw2-bg-light)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
                {/* Ordenar por */}
                <div>
                  <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Ordenar por
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(SORT_LABELS).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSortBy(key)}
                        className={`qw2-filter-btn ${sortBy === key ? 'is-active' : ''}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Modalidad */}
                <div>
                  <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Modalidad
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {MODALITIES.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setModality(item.key)}
                        className={`qw2-filter-btn ${modality === item.key ? 'is-active' : ''}`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Categorías */}
                {categoryItems.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                      Categorías
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {categoryItems.map((cat) => {
                        const isActive = selectedCategories.includes(cat.name)
                        return (
                          <button
                            key={cat.name}
                            type="button"
                            onClick={() => toggleCategory(cat.name)}
                            className={`qw2-filter-btn gap-1.5 ${isActive ? 'is-active' : ''}`}
                          >
                            <span>{cat.name}</span>
                            <span
                              className={`text-[11px] tabular-nums ${
                                isActive ? 'text-white/80' : 'text-[var(--qw2-text-muted)]'
                              }`}
                            >
                              {cat.count}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Nivel */}
                <div>
                  <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-muted)]">
                    Nivel
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {levelItems.map((lvl) => {
                      const isActive = selectedLevels.includes(lvl.name)
                      return (
                        <button
                          key={lvl.name}
                          type="button"
                          onClick={() => toggleLevel(lvl.name)}
                          className={`qw2-filter-btn gap-1.5 ${isActive ? 'is-active' : ''}`}
                        >
                          <span>{lvl.name}</span>
                          <span
                            className={`text-[11px] tabular-nums ${
                              isActive ? 'text-white/80' : 'text-[var(--qw2-text-muted)]'
                            }`}
                          >
                            {lvl.count}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Footer sticky del drawer */}
              <div className="sticky bottom-0 flex items-center gap-3 border-t border-[var(--qw2-border-light)] bg-[var(--qw2-surface-white)] px-5 py-4">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="qw2-btn-secondary flex-1 !px-4 !py-2.5 !text-sm"
                >
                  Limpiar
                </button>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="qw2-btn-primary flex-[2] !px-4 !py-2.5 !text-sm"
                >
                  Ver {filteredCourses.length} curso{filteredCourses.length !== 1 ? 's' : ''}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </WebV2Layout>
  )
}
