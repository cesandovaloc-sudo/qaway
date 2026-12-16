import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Archive,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileEdit,
  FolderOpen,
  Layers,
  Pencil,
  Play,
  Plus,
  Search,
  Users,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyViewModeToggle, { type AcademyViewMode } from '@/components/common/AcademyViewModeToggle'

interface AdminCourseRow {
  id: string
  tenant_id: string | null
  title: string
  slug: string
  category: string | null
  level: string | null
  status: string
  duration: string | null
  image_url: string | null
  price: number | null
  is_free: boolean
  created_at: string
  updated_at: string | null
  instructorName: string
  instructorAvatar: string | null
  organizationName: string
  organizationInitials: string
  lessonsCount: number
  enrolledCount: number
}

type StatusTab = 'all' | 'published' | 'review' | 'draft' | 'archived'

const PAGE_SIZE = 10

const STATUS_META: Record<string, { label: string; cls: string; Icon: typeof CheckCircle2 }> = {
  published: { label: 'Publicado', cls: 'badge-success', Icon: CheckCircle2 },
  review: { label: 'En edición', cls: 'badge-primary', Icon: FileEdit },
  draft: { label: 'Borrador', cls: 'badge-warning', Icon: Clock },
  archived: { label: 'Archivado', cls: 'badge bg-surface-200 text-surface-700 border-surface-300', Icon: Archive },
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
}

function timeAgo(dateStr: string | null | undefined) {
  if (!dateStr) return '—'
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Hoy'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? 'Hace 1 h' : `Hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'Hace 1 d' : `Hace ${days} d`
  return new Date(dateStr).toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function loadAdminCourses(tenantId: string | null): Promise<AdminCourseRow[]> {
  let query = supabase
    .from('acad_courses')
    .select(`
      id, tenant_id, title, slug, category, level, status, duration, image_url, price, is_free, created_at, updated_at,
      instructor:instructor_id (id, full_name, avatar_url)
    `)
    .order('created_at', { ascending: false })

  if (tenantId) {
    query = query.eq('tenant_id', tenantId)
  }

  const { data: coursesData, error } = await query
  if (error) throw error

  const courses = coursesData || []
  if (!courses.length) return []

  const courseIds = courses.map((c) => c.id)
  const tenantIds = [...new Set(courses.map((c) => c.tenant_id).filter((id): id is string => Boolean(id)))]

  const [enrollRes, modulesRes, tenantsRes] = await Promise.all([
    supabase.from('acad_enrollments').select('course_id').in('course_id', courseIds),
    supabase.from('acad_modules').select('id, course_id').in('course_id', courseIds),
    tenantIds.length > 0
      ? supabase.from('core_tenants').select('id, name').in('id', tenantIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[], error: null }),
  ])

  const enrollCounts: Record<string, number> = {}
  for (const e of enrollRes.data || []) {
    enrollCounts[e.course_id] = (enrollCounts[e.course_id] || 0) + 1
  }

  const moduleToCourse = new Map<string, string>()
  const moduleIds: string[] = []
  for (const m of modulesRes.data || []) {
    moduleToCourse.set(m.id, m.course_id)
    moduleIds.push(m.id)
  }

  const lessonCounts: Record<string, number> = {}
  if (moduleIds.length > 0) {
    const { data: lessonsData } = await supabase
      .from('acad_lessons')
      .select('id, module_id')
      .in('module_id', moduleIds)
    for (const l of lessonsData || []) {
      const cId = moduleToCourse.get(l.module_id)
      if (cId) lessonCounts[cId] = (lessonCounts[cId] || 0) + 1
    }
  }

  const tenantMap = new Map<string, string>()
  for (const t of (tenantsRes.data as { id: string; name: string }[]) || []) {
    tenantMap.set(t.id, t.name)
  }

  return courses.map((c) => {
    const inst = Array.isArray(c.instructor) ? c.instructor[0] : c.instructor
    const orgName = c.tenant_id ? tenantMap.get(c.tenant_id) || 'Empresa' : 'Qaway Lab'
    return {
      id: c.id,
      tenant_id: c.tenant_id,
      title: c.title,
      slug: c.slug,
      category: c.category,
      level: c.level,
      status: c.status,
      duration: c.duration,
      image_url: c.image_url,
      price: c.price,
      is_free: c.is_free,
      created_at: c.created_at,
      updated_at: c.updated_at,
      instructorName: inst?.full_name || 'Sin asignar',
      instructorAvatar: inst?.avatar_url || null,
      organizationName: orgName,
      organizationInitials: getInitials(orgName),
      lessonsCount: lessonCounts[c.id] || 0,
      enrolledCount: enrollCounts[c.id] || 0,
    }
  })
}

export default function AdminCourses() {
  const { tenantId } = useTenant()
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<AcademyViewMode>('table')
  const [page, setPage] = useState(1)

  const { data, loading, error } = useData(
    () => loadAdminCourses(tenantId),
    [tenantId]
  )

  const courses = data || []

  const categoryOptions = useMemo(() => {
    const cats = [...new Set(courses.map((c) => c.category).filter((x): x is string => Boolean(x)))]
    return [
      { value: 'all', label: 'Todas las categorías' },
      ...cats.sort().map((cat) => ({ value: cat, label: cat })),
    ]
  }, [courses])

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
    return courses.filter((c) => {
      if (statusTab !== 'all' && c.status !== statusTab) return false
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q) ||
        c.organizationName.toLowerCase().includes(q)
      )
    })
  }, [courses, statusTab, categoryFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function handleExportCsv() {
    if (!filtered.length) return
    const headers = ['Curso', 'Organización', 'Instructor', 'Lecciones', 'Inscritos', 'Estado', 'Actualización']
    const rows = filtered.map((c) => [
      `"${c.title.replace(/"/g, '""')}"`,
      `"${c.organizationName.replace(/"/g, '""')}"`,
      `"${c.instructorName.replace(/"/g, '""')}"`,
      String(c.lessonsCount),
      String(c.enrolledCount),
      STATUS_META[c.status]?.label || c.status,
      `"${timeAgo(c.updated_at || c.created_at)}"`,
    ])
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gestion-cursos-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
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
        Error al cargar la gestión de cursos
      </div>
    )
  }

  const total = counts.total
  const kpiCards = [
    { label: 'Cursos totales', value: total, pctLabel: null, Icon: BookOpen, cls: 'bg-primary-50 text-primary-600' },
    { label: 'Publicados', value: counts.published, pctLabel: total ? `${Math.round((counts.published / total) * 100)}%` : '0%', Icon: Play, cls: 'bg-sky-50 text-sky-600' },
    { label: 'En edición', value: counts.review, pctLabel: total ? `${Math.round((counts.review / total) * 100)}%` : '0%', Icon: Pencil, cls: 'bg-amber-50 text-amber-600' },
    { label: 'Borradores', value: counts.draft, pctLabel: total ? `${Math.round((counts.draft / total) * 100)}%` : '0%', Icon: FolderOpen, cls: 'bg-amber-50 text-amber-600' },
    { label: 'Archivados', value: counts.archived, pctLabel: total ? `${Math.round((counts.archived / total) * 100)}%` : '0%', Icon: Archive, cls: 'bg-surface-100 text-surface-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">
              Gestión de cursos
            </h1>
            <p className="text-sm text-surface-500">
              Administra, supervisa y controla todos los cursos de la plataforma.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="btn-secondary text-sm cursor-pointer disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Exportar
          </button>
          <Link to="/academy/app/admin/cursos/nuevo" className="btn-primary text-sm">
            <Plus className="h-4 w-4" />
            Nuevo curso
          </Link>
        </div>
      </div>

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((k) => {
          const Icon = k.Icon
          return (
            <div key={k.label} className="card p-4 flex items-center gap-3">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${k.cls}`}>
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

      {/* Pills + Buscador + Categoría */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {(
            [
              { id: 'all', label: 'Todos', count: counts.total },
              { id: 'published', label: 'Publicados', count: counts.published },
              { id: 'review', label: 'En edición', count: counts.review },
              { id: 'draft', label: 'Borradores', count: counts.draft },
              { id: 'archived', label: 'Archivados', count: counts.archived },
            ] as const
          ).map((tab) => {
            const active = statusTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusTab(tab.id)
                  setPage(1)
                }}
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
          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar curso..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>

          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por categoría"
              value={categoryFilter}
              options={categoryOptions}
              onChange={(v) => {
                setCategoryFilter(v)
                setPage(1)
              }}
            />
          </div>

          <AcademyViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Listado de cursos */}
      {paginated.length > 0 ? (
        viewMode === 'table' ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                  <th className="py-3 pl-4 pr-3">Curso</th>
                  <th className="py-3 px-3">Organización</th>
                  <th className="py-3 px-3">Instructor</th>
                  <th className="py-3 px-3 text-center">Inscritos</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3">Actualización</th>
                  <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {paginated.map((c) => {
                  const meta = STATUS_META[c.status] || STATUS_META.draft
                  const StatusIcon = meta.Icon
                  return (
                    <tr key={c.id} className="bg-white transition-colors hover:bg-surface-50/70">
                      <td className="py-3.5 pl-4 pr-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-surface-100">
                            {c.image_url ? (
                              <img
                                src={c.image_url}
                                alt={c.title}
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
                              to={`/academy/app/admin/cursos/${c.slug}/editar`}
                              className="content-item-title hover:text-primary-600 transition-colors line-clamp-1"
                            >
                              {c.title}
                            </Link>
                            <div className="content-meta mt-0.5 flex flex-wrap items-center gap-2.5">
                              <span className="inline-flex items-center gap-1">
                                <Layers className="h-3 w-3 text-surface-400" />
                                {c.lessonsCount} lecciones
                              </span>
                              {c.duration && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-surface-400" />
                                  {c.duration}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 font-bold">
                            {c.organizationInitials}
                          </span>
                          <span className="font-medium text-surface-800 truncate">
                            {c.organizationName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-100 font-bold text-surface-700">
                            {c.instructorAvatar ? (
                              <img
                                src={c.instructorAvatar}
                                alt={c.instructorName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span>{c.instructorName.charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                          <span className="text-surface-700 truncate">
                            {c.instructorName}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center font-semibold text-surface-900 tabular-nums">
                        {c.enrolledCount}
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`gap-1 ${meta.cls}`}>
                          <StatusIcon className="h-3.5 w-3.5" />
                          {meta.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-surface-500">
                        {timeAgo(c.updated_at || c.created_at)}
                      </td>

                      <td className="py-3.5 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/academy/cursos/${c.slug}`}
                            title="Vista previa"
                            aria-label={`Vista previa de ${c.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/academy/app/admin/cursos/${c.slug}/editar`}
                            title="Editar curso"
                            aria-label={`Editar ${c.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-100 px-4 py-3 text-xs text-surface-500">
              <span>
                Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} cursos
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Página anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 font-semibold text-surface-700 tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                  aria-label="Página siguiente"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
        ) : viewMode === 'grid' ? (
          <div className="space-y-4">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {paginated.map((c) => {
                const meta = STATUS_META[c.status] || STATUS_META.draft
                const StatusIcon = meta.Icon
                return (
                  <div key={c.id} className="card overflow-hidden flex flex-col">
                    <div className="relative h-44 w-full overflow-hidden bg-surface-100">
                      {c.image_url ? (
                        <img
                          src={c.image_url}
                          alt={c.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-surface-400">
                          <BookOpen className="h-8 w-8" />
                        </div>
                      )}
                      <span className={`absolute top-3 left-3 gap-1 shadow-sm ${meta.cls}`}>
                        <StatusIcon className="h-3.5 w-3.5" />
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-4">
                      <Link
                        to={`/academy/app/admin/cursos/${c.slug}/editar`}
                        className="content-item-title hover:text-primary-600 transition-colors line-clamp-2"
                      >
                        {c.title}
                      </Link>

                      <div className="content-meta mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5 text-surface-400" />
                          {c.lessonsCount} lecciones
                        </span>
                        {c.duration && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-surface-400" />
                            {c.duration}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-surface-400" />
                          {c.enrolledCount} inscritos
                        </span>
                      </div>

                      <div className="mt-auto pt-4 border-t border-surface-100 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700 text-[12px] font-bold">
                              {c.organizationInitials}
                            </span>
                            <span className="text-[13px] font-medium text-surface-800 truncate">
                              {c.organizationName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-100 text-[12px] font-bold text-surface-700">
                              {c.instructorAvatar ? (
                                <img
                                  src={c.instructorAvatar}
                                  alt={c.instructorName}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <span>{c.instructorName.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <span className="text-[13px] text-surface-600 truncate">
                              {c.instructorName}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Link
                            to={`/academy/cursos/${c.slug}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-surface-200 bg-white px-2.5 text-[13px] font-medium text-surface-700 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Ver
                          </Link>
                          <Link
                            to={`/academy/app/admin/cursos/${c.slug}/editar`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-surface-200 bg-white px-2.5 text-[13px] font-medium text-surface-700 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Editar
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-surface-500">
                <span>
                  Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} cursos
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-semibold text-surface-700 tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              {paginated.map((c) => {
                const meta = STATUS_META[c.status] || STATUS_META.draft
                const StatusIcon = meta.Icon
                return (
                  <div
                    key={c.id}
                    className="card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                  >
                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-24 h-16 shrink-0 overflow-hidden rounded-lg bg-surface-100">
                        {c.image_url ? (
                          <img
                            src={c.image_url}
                            alt={c.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-surface-400">
                            <BookOpen className="h-5 w-5" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/academy/app/admin/cursos/${c.slug}/editar`}
                            className="content-item-title hover:text-primary-600 transition-colors line-clamp-1"
                          >
                            {c.title}
                          </Link>
                          <span className={`gap-1 ${meta.cls}`}>
                            <StatusIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                        </div>

                        <div className="content-meta mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <Layers className="h-3.5 w-3.5 text-surface-400" />
                            {c.lessonsCount} lecciones
                          </span>
                          {c.duration && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-surface-400" />
                              {c.duration}
                            </span>
                          )}
                          <span>{c.organizationName}</span>
                          <span>{c.instructorName}</span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-surface-400" />
                            {c.enrolledCount} inscritos
                          </span>
                          <span>{timeAgo(c.updated_at || c.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                      <Link
                        to={`/academy/cursos/${c.slug}`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-surface-700 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ver
                      </Link>
                      <Link
                        to={`/academy/app/admin/cursos/${c.slug}/editar`}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-medium text-surface-700 transition-colors hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-surface-500">
                <span>
                  Mostrando {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filtered.length)} de {filtered.length} cursos
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-semibold text-surface-700 tabular-nums">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 text-surface-600 hover:bg-surface-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )
      ) : (
        <div className="card p-12 text-center text-sm text-surface-500">
          {courses.length === 0
            ? 'No hay cursos registrados en esta vista.'
            : 'No hay cursos que coincidan con el filtro seleccionado.'}
        </div>
      )}
    </div>
  )
}
