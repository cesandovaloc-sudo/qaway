import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Play,
  Search,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useAuth } from '@/contexts/AuthContext'
import { getCourses, getCategories, getEnrollments } from '@/lib/services'
import type { Course, Enrollment } from '@/lib/types'

function formatPrice(course: Course) {
  if (course?.is_free) return 'Gratis'
  if (course?.price == null || course.price === '') return 'Consultar'
  const str = String(course.price).replace(/^\$/, '').trim()
  return `S/ ${str}`
}

export default function ExploreCourses() {
  const { user } = useAuth()
  const [selectedCategory, setSelectedCategory] = useState('Todos')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: courses, loading } = useData(() => getCourses({ status: 'published' }), [])
  const { data: categories } = useData(() => getCategories(), [])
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

  const categoryNames = useMemo(() => {
    const names = (categories || []).map((c) => c.name).filter(Boolean)
    return ['Todos', ...Array.from(new Set(names))]
  }, [categories])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return (courses || []).filter((course) => {
      if (selectedCategory !== 'Todos' && course.category !== selectedCategory) return false
      if (q) {
        const hay = `${course.title} ${course.short_description || ''} ${course.category || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [courses, selectedCategory, searchQuery])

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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="section-title">Explorar Cursos</h1>
          <p className="section-subtitle mt-1">
            Descubre programas prácticos y continúa ampliando tus habilidades sin salir de tu panel.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en el catálogo..."
            className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
          />
        </div>
      </div>

      {/* Filtros por categoría */}
      <div className="flex flex-wrap items-center gap-2">
        {categoryNames.map((cat) => {
          const active = selectedCategory === cat
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`inline-flex min-h-[38px] items-center rounded-full px-4 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
              }`}
            >
              {cat}
            </button>
          )
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-primary-50 text-primary-500">
                      <BookOpen className="h-10 w-10" />
                    </div>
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
                  <div className="flex items-center gap-2 mb-1.5">
                    {course.category && (
                      <span className="badge-primary">{course.category}</span>
                    )}
                    {course.level && (
                      <span className="text-xs font-medium text-surface-500">{course.level}</span>
                    )}
                  </div>

                  <Link to={targetUrl} className="card-title line-clamp-2 hover:text-primary-600 transition-colors">
                    {course.title}
                  </Link>

                  {course.short_description && (
                    <p className="mt-1.5 text-[12.5px] text-surface-500 line-clamp-2 leading-relaxed">
                      {course.short_description}
                    </p>
                  )}

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-surface-100 mt-4">
                    <span className="inline-flex items-center gap-1 text-xs text-surface-500">
                      <Clock className="h-3.5 w-3.5 text-surface-400" />
                      {course.duration || 'A tu ritmo'}
                    </span>
                    <Link
                      to={targetUrl}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-4 py-2 text-[13px] font-semibold text-primary-700 shadow-xs hover:bg-primary-600 hover:border-primary-600 hover:text-white transition-all"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {isEnrolled ? 'Ir al curso' : 'Ver detalle'}
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card p-12 text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-xl bg-primary-50 text-primary-600 mb-4">
            <Compass className="h-7 w-7" />
          </span>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">No encontramos cursos</h3>
          <p className="text-sm text-surface-500">
            Prueba con otra categoría o término de búsqueda.
          </p>
        </div>
      )}
    </div>
  )
}
