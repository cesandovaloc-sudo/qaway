import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Filter,
  LayoutGrid,
  List,
  Play,
  RotateCcw,
  Search,
  Star,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { useTenant } from '@/contexts/TenantContext'
import { getCourses, getCategories, getEnrollments } from '@/lib/services'
import type { Course, Enrollment } from '@/lib/types'

type SortOption = 'recent' | 'alpha' | 'price'
type DurationBucket = 'short' | 'medium' | 'long'
type ViewMode = 'grid' | 'list'

function formatPrice(course: Course) {
  if (course?.is_free) return 'Gratis'
  if (course?.price == null || course.price === '') return 'Consultar'
  const str = String(course.price).replace(/^\$/, '').trim()
  return `S/ ${str}`
}

function numericPrice(course: Course): number {
  if (course?.is_free) return 0
  if (course?.price == null || course.price === '') return Number.MAX_SAFE_INTEGER
  const n = Number(String(course.price).replace(/[^\d.]/g, ''))
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER
}

function parseDurationHours(duration: string | null | undefined): number | null {
  if (!duration) return null
  const text = duration.toLowerCase()
  const hoursMatch = text.match(/(\d+(?:[.,]\d+)?)\s*h/)
  const minsMatch = text.match(/(\d+)\s*m/)
  let total = 0
  if (hoursMatch?.[1]) total += Number(hoursMatch[1].replace(',', '.'))
  if (minsMatch?.[1]) total += Number(minsMatch[1]) / 60
  if (!hoursMatch && !minsMatch) {
    const plain = Number(text.replace(/[^\d.]/g, ''))
    if (Number.isFinite(plain) && plain > 0) total = plain
  }
  return total > 0 ? total : null
}

function getDurationBucket(duration: string | null | undefined): DurationBucket | null {
  const hrs = parseDurationHours(duration)
  if (hrs == null) return null
  if (hrs <= 2) return 'short'
  if (hrs <= 5) return 'medium'
  return 'long'
}

export default function ExploreCourses() {
  const { user } = useAuth()
  const { tenantId } = useTenant()
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedLevels, setSelectedLevels] = useState<string[]>([])
  const [selectedDurations, setSelectedDurations] = useState<DurationBucket[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<SortOption>('recent')
  const [isSortOpen, setIsSortOpen] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const sortRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setIsSortOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const { data: courses, loading } = useData(() => getCourses({ status: 'published' }), [tenantId])
  const { data: categories } = useData(() => getCategories({ activeOnly: true }), [tenantId])
  const { data: enrollments } = useData(
    () => (user?.id ? getEnrollments(user.id) : Promise.resolve<Enrollment[]>([])),
    [user?.id]
  )

  const enrolledMap = useMemo(() => {
    const map = new Map<string, Enrollment>()
    for (const e of enrollments || []) {
      if (e.course?.id) map.set(e.course.id, e)
    }
    return map
  }, [enrollments])

  const categoryStats = useMemo(() => {
    const counts = new Map<string, number>()
    for (const c of courses || []) {
      if (c.category) counts.set(c.category, (counts.get(c.category) || 0) + 1)
    }
    for (const cat of categories || []) {
      if (cat.name && !counts.has(cat.name)) counts.set(cat.name, 0)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
  }, [courses, categories])

  const levelStats = useMemo(() => {
    const order = ['Principiante', 'Intermedio', 'Avanzado']
    const counts = new Map<string, number>()
    for (const c of courses || []) {
      if (c.level) counts.set(c.level, (counts.get(c.level) || 0) + 1)
    }
    return order
      .map((lvl) => [lvl, counts.get(lvl) || 0] as const)
      .filter(([, count]) => count > 0)
  }, [courses])

  const durationStats = useMemo(() => {
    const counts: Record<DurationBucket, number> = { short: 0, medium: 0, long: 0 }
    for (const c of courses || []) {
      const b = getDurationBucket(c.duration)
      if (b) counts[b] += 1
    }
    return [
      { id: 'short' as const, label: 'Hasta 2 h', count: counts.short },
      { id: 'medium' as const, label: '2 – 5 h', count: counts.medium },
      { id: 'long' as const, label: 'Más de 5 h', count: counts.long },
    ]
  }, [courses])

  const toggleItem = <T extends string>(list: T[], value: T, setter: (next: T[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value])
  }

  const clearFilters = () => {
    setSelectedCategories([])
    setSelectedLevels([])
    setSelectedDurations([])
    setSearchQuery('')
  }

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    selectedLevels.length > 0 ||
    selectedDurations.length > 0 ||
    searchQuery.trim().length > 0

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    const list = (courses || []).filter((course) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(course.category || '')) {
        return false
      }
      if (selectedLevels.length > 0 && !selectedLevels.includes(course.level || '')) {
        return false
      }
      if (selectedDurations.length > 0) {
        const b = getDurationBucket(course.duration)
        if (!b || !selectedDurations.includes(b)) return false
      }
      if (q) {
        const hay = `${course.title} ${course.short_description || ''} ${course.category || ''} ${course.level || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha') return a.title.localeCompare(b.title, 'es')
      if (sortBy === 'price') return numericPrice(a) - numericPrice(b)
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    })
  }, [courses, selectedCategories, selectedLevels, selectedDurations, searchQuery, sortBy])

  const sortOptions: { value: SortOption; label: string }[] = [
    { value: 'recent', label: 'Más recientes' },
    { value: 'alpha', label: 'Alfabético (A-Z)' },
    { value: 'price', label: 'Menor precio' },
  ]
  const activeSortLabel = sortOptions.find((o) => o.value === sortBy)?.label || 'Más recientes'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-3 text-sm text-surface-500">Cargando catálogo...</p>
        </div>
      </div>
    )
  }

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

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="text-[12px] font-bold tracking-wider text-primary-600 uppercase">
              QAWAY ACADEMY
            </span>
            <h1 className="section-title mt-1">Explorar Cursos</h1>
            <p className="section-subtitle mt-1.5 text-surface-700">
              Descubre cursos prácticos y actualizados para potenciar tus habilidades.
            </p>
          </div>

          <div className="flex items-center gap-2.5 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar cursos, temas o herramientas..."
                className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="btn-secondary lg:hidden shrink-0"
            >
              <Filter className="h-4 w-4" />
              Filtros
            </button>
          </div>
        </div>
      </section>

      {/* Layout 2 columnas: Panel lateral de Filtros + Catálogo */}
      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-start">
        {/* Panel lateral izquierdo de Filtros (fijo al hacer scroll del canvas) */}
        <aside className={`card p-4 space-y-4 lg:sticky lg:top-[78px] lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto hide-scrollbar ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-3">
            <Filter className="h-4 w-4 text-[#0066ff]" />
            <h2 className="card-title">Filtros</h2>
          </div>

          {/* Categoría */}
          {categoryStats.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#19283b]">Categoría</p>
              <div className="space-y-0.5">
                {categoryStats.map(([name, count]) => {
                  const checked = selectedCategories.includes(name)
                  return (
                    <label
                      key={name}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(selectedCategories, name, setSelectedCategories)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked
                              ? 'border-[#0066ff] bg-[#0066ff] text-white'
                              : 'border-[#94a3b8] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </span>
                        <span className={`truncate ${checked ? 'font-semibold text-[#19283b]' : ''}`}>{name}</span>
                      </span>
                      <span className="text-xs text-[#94a3b8] tabular-nums">({count})</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Nivel */}
          {levelStats.length > 0 && (
            <div className="space-y-1.5 border-t border-[#e2e8f0] pt-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#19283b]">Nivel</p>
              <div className="space-y-0.5">
                {levelStats.map(([lvl, count]) => {
                  const checked = selectedLevels.includes(lvl)
                  return (
                    <label
                      key={lvl}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleItem(selectedLevels, lvl, setSelectedLevels)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked
                              ? 'border-[#0066ff] bg-[#0066ff] text-white'
                              : 'border-[#94a3b8] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </span>
                        <span className={`truncate ${checked ? 'font-semibold text-[#19283b]' : ''}`}>{lvl}</span>
                      </span>
                      <span className="text-xs text-[#94a3b8] tabular-nums">({count})</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Duración */}
          <div className="space-y-1.5 border-t border-[#e2e8f0] pt-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#19283b]">Duración</p>
            <div className="space-y-0.5">
              {durationStats.map((d) => {
                const checked = selectedDurations.includes(d.id)
                return (
                  <label
                    key={d.id}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm text-[#334155] hover:bg-[#f8fafc] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(selectedDurations, d.id, setSelectedDurations)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                          checked
                            ? 'border-[#0066ff] bg-[#0066ff] text-white'
                            : 'border-[#94a3b8] bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                      <span className={`truncate ${checked ? 'font-semibold text-[#19283b]' : ''}`}>{d.label}</span>
                    </span>
                    <span className="text-xs text-[#94a3b8] tabular-nums">({d.count})</span>
                  </label>
                )
              })}
            </div>
          </div>

          {/* Botón limpiar filtros */}
          <div className="pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="btn-secondary w-full disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar filtros
            </button>
          </div>
        </aside>

        {/* Área derecha de resultados */}
        <div className="space-y-4 min-w-0">
          {/* Barra superior de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] font-medium text-surface-600">
              <strong className="font-bold text-surface-900 tabular-nums">{filtered.length}</strong> curso{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}
            </p>

            <div className="flex items-center gap-2.5">
              <div className="relative shrink-0" ref={sortRef}>
                <button
                  type="button"
                  onClick={() => setIsSortOpen((prev) => !prev)}
                  aria-expanded={isSortOpen}
                  aria-label="Ordenar catálogo"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-surface-300 bg-white px-3.5 text-[13px] font-medium text-surface-700 transition-colors hover:bg-surface-50 hover:text-surface-900 cursor-pointer"
                >
                  <span className="text-surface-400">Ordenar por:</span>
                  <span className="font-semibold text-surface-900">{activeSortLabel}</span>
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

          {filtered.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((course) => {
                  const enrollment = enrolledMap.get(course.id)
                  const isEnrolled = Boolean(enrollment)
                  const targetUrl = isEnrolled
                    ? `/academy/app/panel/cursos/${course.slug}`
                    : `/academy/app/panel/explorar/${course.slug}`

                  return (
                    <div key={course.id} className="card-hover flex flex-col overflow-hidden group">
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
                        {course.category && (
                          <span className="absolute top-3 left-3 rounded-full border border-white/80 bg-white/95 backdrop-blur-sm px-3 py-1 text-xs font-semibold text-primary-700 shadow-sm">
                            {course.category}
                          </span>
                        )}
                        {isEnrolled ? (
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/95 backdrop-blur-sm px-3 py-1.5 text-[12px] font-semibold text-emerald-700 shadow-sm">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Inscrito
                          </span>
                        ) : (
                          <span className="absolute bottom-3 right-3 rounded-full border border-white/80 bg-white/95 backdrop-blur-sm px-3 py-1.5 text-[12px] font-bold text-surface-900 shadow-sm">
                            {formatPrice(course)}
                          </span>
                        )}
                      </Link>

                      <div className="flex flex-1 flex-col p-4">
                        <Link to={targetUrl} className="card-title line-clamp-2 hover:text-primary-600 transition-colors">
                          {course.title}
                        </Link>

                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-surface-500">
                          {course.level && (
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5 text-surface-400" />
                              {course.level}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-surface-400" />
                            {course.duration || 'A tu ritmo'}
                          </span>
                        </div>

                        <div className="mt-auto pt-3 flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-surface-900">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-400 shrink-0" />
                            <span>{((course as { rating?: number }).rating ?? 4.9).toFixed(1)}</span>
                          </span>
                          <Link
                            to={targetUrl}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-4 py-2 text-[13px] font-semibold text-primary-700 shadow-xs hover:bg-primary-600 hover:border-primary-600 hover:text-white transition-all"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            {isEnrolled ? 'Ir al curso' : 'Ver curso'}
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
                  const enrollment = enrolledMap.get(course.id)
                  const isEnrolled = Boolean(enrollment)
                  const targetUrl = isEnrolled
                    ? `/academy/app/panel/cursos/${course.slug}`
                    : `/academy/app/panel/explorar/${course.slug}`

                  return (
                    <div key={course.id} className="card-hover p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                            {course.category && <span className="badge-primary">{course.category}</span>}
                            {course.level && <span>{course.level}</span>}
                            <span>{course.duration || 'A tu ritmo'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className={isEnrolled ? 'badge-success' : 'text-sm font-bold text-surface-900'}>
                          {isEnrolled ? 'Inscrito' : formatPrice(course)}
                        </span>
                        <Link to={targetUrl} className="btn-primary">
                          <Play className="h-3.5 w-3.5 fill-current" />
                          {isEnrolled ? 'Ir al curso' : 'Ver curso'}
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
                <Compass className="h-7 w-7" />
              </span>
              <h3 className="text-lg font-semibold text-surface-900 mb-2">No encontramos cursos</h3>
              <p className="text-sm text-surface-500 mb-5">
                Prueba con otros filtros o limpia tu búsqueda actual.
              </p>
              {hasActiveFilters && (
                <button type="button" onClick={clearFilters} className="btn-secondary">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Limpiar filtros
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
