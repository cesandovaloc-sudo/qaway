import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock3,
  RotateCcw,
  Search,
  Sparkles,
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
  const [sortBy, setSortBy] = useState('recent')

  useEffect(() => {
    let active = true
    Promise.all([getCourses(), getCategories()])
      .then(([coursesData, categoriesData]) => {
        if (!active) return
        setCourses(Array.isArray(coursesData) ? coursesData : [])
        setDbCategories(Array.isArray(categoriesData) ? categoriesData : [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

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
      const qOk =
        !q ||
        course.title?.toLowerCase().includes(q) ||
        course.description?.toLowerCase().includes(q) ||
        course.category?.toLowerCase().includes(q) ||
        course.level?.toLowerCase().includes(q)
      return catOk && lvlOk && qOk
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '')
      if (sortBy === 'free') return Number(Boolean(b.is_free)) - Number(Boolean(a.is_free))
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    })
  }, [courses, search, selectedCategories, selectedLevels, sortBy])

  const hasFilters =
    search.trim() !== '' || selectedCategories.length > 0 || selectedLevels.length > 0

  const resetFilters = () => {
    setSearch('')
    setSelectedCategories([])
    setSelectedLevels([])
    setSortBy('recent')
  }

  return (
    <WebV2Layout>
      {/* Catálogo fijo en viewport: header y filtros estáticos, solo la grilla de cursos hace scroll */}
      <section
        id="catalogo-cursos"
        className="bg-white pt-20 pb-12 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden lg:pb-0"
      >
        {/* Header estático del catálogo */}
        <div className="shrink-0 border-b border-slate-200/80 bg-white">
          <div className="mx-auto flex max-w-[1330px] flex-col gap-3 px-6 py-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <WebH2>Explora nuestros cursos</WebH2>
              <p className="mt-1 text-sm text-[#71717a]">
                Elige el curso que mejor se adapte a tus objetivos profesionales.
              </p>
            </div>
            <p className="text-sm font-medium text-[#52525b] tabular-nums">
              Mostrando <span className="font-bold text-[#111111]">{filteredCourses.length}</span>{' '}
              curso{filteredCourses.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        <div className="mx-auto flex w-full max-w-[1330px] flex-1 flex-col px-6 lg:min-h-0">
          {/* Layout 2 columnas: Sidebar fija + Grid con scroll propio */}
          <div className="mt-6 flex flex-1 flex-col gap-8 lg:mt-0 lg:min-h-0 lg:flex-row">
            {/* Sidebar izquierda fija (sin scroll junto a las tarjetas, scrollbar oculto) */}
            <aside className="w-full shrink-0 lg:w-72 lg:overflow-y-auto lg:py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-5 shadow-[0_12px_34px_rgba(0,0,0,0.05)]">
                {/* Búsqueda con botón */}
                <form
                  onSubmit={(e) => e.preventDefault()}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Buscar cursos..."
                      className="w-full rounded-xl border border-[#e4e4e7] bg-[#f8f9fc] py-2.5 pl-9 pr-3 text-sm text-[#111111] placeholder:text-[#71717a] focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    aria-label="Buscar cursos"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white shadow-sm transition hover:bg-[#0046d5]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                {/* Ordenar */}
                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#71717a]">
                    Ordenar por
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full rounded-xl border border-[#e4e4e7] bg-[#f8f9fc] px-3.5 py-2.5 text-sm font-medium text-[#111111] focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none"
                  >
                    {Object.entries(SORT_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="my-5 border-t border-slate-100" />

                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717a]">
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
                            : 'text-[#52525b] hover:bg-slate-50 hover:text-[#111111]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCategory(cat.name)}
                            className="h-4 w-4 rounded border-slate-300 accent-[var(--qw2-primary)] focus:ring-[var(--qw2-primary)]"
                          />
                          <span>{cat.name}</span>
                        </span>
                        <span className="text-xs text-[#71717a] tabular-nums">{cat.count}</span>
                      </label>
                    )
                  })}
                </div>

                <div className="my-5 border-t border-slate-100" />

                <h3 className="text-xs font-bold uppercase tracking-wider text-[#71717a]">Nivel</h3>
                <div className="mt-3 space-y-2">
                  {levelItems.map((lvl) => {
                    const checked = selectedLevels.includes(lvl.name)
                    return (
                      <label
                        key={lvl.name}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm transition ${
                          checked
                            ? 'bg-[var(--qw2-primary-soft)] font-semibold text-[var(--qw2-primary)]'
                            : 'text-[#52525b] hover:bg-slate-50 hover:text-[#111111]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleLevel(lvl.name)}
                            className="h-4 w-4 rounded border-slate-300 accent-[var(--qw2-primary)] focus:ring-[var(--qw2-primary)]"
                          />
                          <span>{lvl.name}</span>
                        </span>
                        <span className="text-xs text-[#71717a] tabular-nums">{lvl.count}</span>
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
                      className="h-80 animate-pulse rounded-2xl border border-[#e4e4e7] bg-slate-50 p-5"
                    />
                  ))}
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="rounded-2xl border border-[#e4e4e7] bg-slate-50/60 p-12 text-center">
                  <WebH2 className="text-xl">No se encontraron cursos</WebH2>
                  <p className="mt-2 text-sm text-[#71717a]">
                    Prueba ajustando los filtros o términos de búsqueda.
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--qw2-primary)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0046d5]"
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
                        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white shadow-[0_12px_34px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_45px_rgba(0,0,0,0.09)]">
                          <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-100 bg-[#f4f6fa]">
                            {course.thumbnail_url || course.image_url ? (
                              <img
                                src={course.thumbnail_url || course.image_url}
                                alt={course.title}
                                className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                                loading="lazy"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0057ff]/10 to-slate-100">
                                <BookOpen className="h-10 w-10 text-[#0057ff]/40" />
                              </div>
                            )}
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

                              <WebCardTitle as="h3" className="mb-2 line-clamp-2 text-[#111111]">
                                {course.title}
                              </WebCardTitle>

                              <p className="line-clamp-2 text-[14.5px] leading-[1.55] text-[#71717a]">
                                {course.description ||
                                  'Aprende los fundamentos y mejores prácticas paso a paso con ejemplos aplicados.'}
                              </p>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#52525b]">
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock3 size={14} className="text-[#71717a]" />
                                  <span>{course.duration || 'A tu ritmo'}</span>
                                </span>
                                {course.level ? (
                                  <span className="inline-flex items-center gap-1.5">
                                    <BarChart3 size={14} className="text-[#71717a]" />
                                    <span>{course.level}</span>
                                  </span>
                                ) : null}
                              </div>
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#e4e4e7] text-[var(--qw2-primary)] transition-colors group-hover:border-[var(--qw2-primary)] group-hover:bg-[var(--qw2-primary)] group-hover:text-white">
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
      </section>
    </WebV2Layout>
  )
}
