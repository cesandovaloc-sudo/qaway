import { useMemo, useState } from 'react'
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  GraduationCap,
  Search,
  Users,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import AcademySelect from '@/components/common/AcademySelect'

type StatusTab = 'all' | 'active' | 'draft' | 'no_courses'

interface CourseItem {
  id: string
  title: string
  slug: string
  status: string
  instructor_id: string
  updated_at: string | null
  enrollmentsCount: number
}

interface TeacherRow {
  id: string
  full_name: string | null
  email: string | null
  avatar_url: string | null
  role: string
  created_at: string
  courses: CourseItem[]
  totalCourses: number
  publishedCourses: number
  totalStudents: number
  publishPct: number
  lastActivity: string | null
  statusKind: 'active' | 'draft' | 'no_courses'
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

async function loadTeachersPerformance(tenantId: string | null) {
  let teacherIds: string[] = []
  const membershipByUser = new Map<string, { role: string; created_at: string }>()

  if (tenantId) {
    const { data: memberships, error: mErr } = await supabase
      .from('core_tenant_memberships')
      .select('user_id, role, created_at')
      .eq('status', 'active')
      .eq('tenant_id', tenantId)
      .in('role', ['admin', 'editor'])
    if (mErr) throw mErr
    for (const m of memberships || []) {
      membershipByUser.set(m.user_id, { role: m.role, created_at: m.created_at })
    }
    teacherIds = [...membershipByUser.keys()]
  } else {
    // Vista Global (Qaway Lab): solo cursos globales (tenant_id IS NULL) y usuarios globales
    const [globalCoursesRes, globalUsersRes] = await Promise.all([
      supabase
        .from('acad_courses')
        .select('instructor_id')
        .is('tenant_id', null),
      supabase
        .from('core_users')
        .select('id, role, created_at')
        .is('tenant_id', null)
        .in('role', ['admin', 'editor']),
    ])
    if (globalCoursesRes.error) throw globalCoursesRes.error
    if (globalUsersRes.error) throw globalUsersRes.error

    for (const u of globalUsersRes.data || []) {
      membershipByUser.set(u.id, { role: u.role || 'editor', created_at: u.created_at })
    }
    for (const c of globalCoursesRes.data || []) {
      if (c.instructor_id && !membershipByUser.has(c.instructor_id)) {
        membershipByUser.set(c.instructor_id, { role: 'editor', created_at: new Date().toISOString() })
      }
    }
    teacherIds = [...membershipByUser.keys()]
  }

  if (!teacherIds.length) {
    return { teachers: [] as TeacherRow[], totalCourses: 0, totalEnrollments: 0, publishedCourses: 0 }
  }

  let coursesQuery = supabase
    .from('acad_courses')
    .select('id, title, slug, status, instructor_id, updated_at, enrollments:acad_enrollments(id)')
    .in('instructor_id', teacherIds)

  coursesQuery = tenantId
    ? coursesQuery.eq('tenant_id', tenantId)
    : coursesQuery.is('tenant_id', null)

  const [usersRes, coursesRes] = await Promise.all([
    supabase.from('core_users').select('id, full_name, email, avatar_url, created_at').in('id', teacherIds),
    coursesQuery,
  ])

  if (usersRes.error) throw usersRes.error
  if (coursesRes.error) throw coursesRes.error

  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const coursesByInstructor = new Map<string, CourseItem[]>()

  let totalCourses = 0
  let publishedCourses = 0
  let totalEnrollments = 0

  for (const raw of coursesRes.data || []) {
    const enrollCount = Array.isArray(raw.enrollments) ? raw.enrollments.length : 0
    totalCourses += 1
    if (raw.status === 'published') publishedCourses += 1
    totalEnrollments += enrollCount

    const item: CourseItem = {
      id: raw.id,
      title: raw.title,
      slug: raw.slug,
      status: raw.status,
      instructor_id: raw.instructor_id,
      updated_at: raw.updated_at,
      enrollmentsCount: enrollCount,
    }
    const list = coursesByInstructor.get(raw.instructor_id) || []
    list.push(item)
    coursesByInstructor.set(raw.instructor_id, list)
  }

  const teachers: TeacherRow[] = teacherIds.map((id) => {
    const m = membershipByUser.get(id)
    const u = usersById.get(id)
    const list = coursesByInstructor.get(id) || []
    const pub = list.filter((c) => c.status === 'published').length
    const students = list.reduce((acc, c) => acc + c.enrollmentsCount, 0)
    const publishPct = list.length ? Math.round((pub / list.length) * 100) : 0
    const latest = list.reduce<string | null>((best, c) => {
      if (!c.updated_at) return best
      return !best || c.updated_at > best ? c.updated_at : best
    }, null)

    const statusKind: TeacherRow['statusKind'] =
      pub > 0 ? 'active' : list.length > 0 ? 'draft' : 'no_courses'

    return {
      id,
      full_name: u?.full_name || null,
      email: u?.email || null,
      avatar_url: u?.avatar_url || null,
      role: m?.role === 'admin' ? 'Administrador' : 'Docente',
      created_at: m?.created_at || u?.created_at || new Date().toISOString(),
      courses: list,
      totalCourses: list.length,
      publishedCourses: pub,
      totalStudents: students,
      publishPct,
      lastActivity: latest || m?.created_at || u?.created_at || null,
      statusKind,
    }
  })

  return { teachers, totalCourses, publishedCourses, totalEnrollments }
}

const PAGE_SIZE = 8

export default function AdminTeacherPerformance() {
  const { tenantId } = useTenant()
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [detailTeacher, setDetailTeacher] = useState<TeacherRow | null>(null)

  const { data, loading, error } = useData(
    () => loadTeachersPerformance(tenantId),
    [tenantId]
  )

  const teachers = data?.teachers || []

  const counts = useMemo(() => {
    let active = 0
    let draft = 0
    let noCourses = 0
    for (const t of teachers) {
      if (t.statusKind === 'active') active += 1
      else if (t.statusKind === 'draft') draft += 1
      else noCourses += 1
    }
    return { total: teachers.length, active, draft, noCourses }
  }, [teachers])

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    return teachers.filter((t) => {
      if (statusTab !== 'all' && t.statusKind !== statusTab) return false
      if (roleFilter !== 'all' && t.role !== roleFilter) return false
      if (!q) return true
      return (
        (t.full_name || '').toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q) ||
        t.courses.some((c) => c.title.toLowerCase().includes(q))
      )
    })
  }, [teachers, statusTab, roleFilter, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  )

  const handleExportCsv = () => {
    const headers = ['Docente', 'Correo', 'Rol', 'Cursos', 'Publicados', 'Alumnos', 'Última actividad']
    const rows = filtered.map((t) => [
      t.full_name || 'Sin nombre',
      t.email || '',
      t.role,
      String(t.totalCourses),
      String(t.publishedCourses),
      String(t.totalStudents),
      formatDate(t.lastActivity),
    ])
    const csv = [headers, ...rows]
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'docentes-academy.csv'
    link.click()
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
      <div className="card p-10 text-center text-sm text-surface-500">
        No se pudo cargar el seguimiento de docentes.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Encabezado + Exportar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">Docentes</h1>
            <p className="text-sm text-surface-500">
              Supervisa tus docentes, cursos publicados y alumnos asignados.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="btn-secondary text-sm self-start sm:self-auto cursor-pointer disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Exportar
        </button>
      </div>

      {/* 5 KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.total}
              </span>
            </div>
            <p className="text-xs font-medium text-surface-500 truncate">Docentes activos</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.active}
              </span>
              <span className="text-xs font-bold text-surface-500 tabular-nums">
                {counts.total ? Math.round((counts.active / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="text-xs font-medium text-surface-500 truncate">Con publicados</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {counts.noCourses + counts.draft}
              </span>
              <span className="text-xs font-bold text-surface-500 tabular-nums">
                {counts.total ? Math.round(((counts.noCourses + counts.draft) / counts.total) * 100) : 0}%
              </span>
            </div>
            <p className="text-xs font-medium text-surface-500 truncate">Sin publicar</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.totalCourses || 0}
              </span>
            </div>
            <p className="text-xs font-medium text-surface-500 truncate">Cursos creados</p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
                {data?.totalEnrollments || 0}
              </span>
            </div>
            <p className="text-xs font-medium text-surface-500 truncate">Alumnos inscritos</p>
          </div>
        </div>
      </section>

      {/* Filtros + Buscador + Selector rol */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {[
            { id: 'all' as StatusTab, label: 'Todos', count: counts.total },
            { id: 'active' as StatusTab, label: 'Con publicados', count: counts.active },
            { id: 'draft' as StatusTab, label: 'En borrador', count: counts.draft },
            { id: 'no_courses' as StatusTab, label: 'Sin cursos', count: counts.noCourses },
          ].map((tab) => {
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
              placeholder="Buscar docente o curso..."
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por rol"
              value={roleFilter}
              onChange={(v) => {
                setRoleFilter(v)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'Todos los roles' },
                { value: 'Docente', label: 'Docente' },
                { value: 'Administrador', label: 'Administrador' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Tabla de docentes */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-surface-200 bg-surface-50 text-xs font-bold uppercase tracking-wider text-surface-500">
                <th className="py-3 pl-4 pr-3">Docente</th>
                <th className="py-3 px-3">Cursos</th>
                <th className="py-3 px-3">Publicación</th>
                <th className="py-3 px-3">Alumnos</th>
                <th className="py-3 px-3">Última actividad</th>
                <th className="py-3 pl-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-surface-500">
                    No hay docentes que coincidan con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                paginated.map((t) => (
                  <tr key={t.id} className="bg-white transition-colors hover:bg-surface-50/70">
                    <td className="py-3.5 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-sm font-bold text-primary-700">
                          {(t.full_name || t.email || '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-surface-900 truncate">
                            {t.full_name || 'Sin nombre'}
                          </p>
                          <p className="text-xs text-surface-400 truncate">
                            {t.email || t.role}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-sm font-medium text-surface-700">
                      {t.totalCourses} {t.totalCourses === 1 ? 'curso' : 'cursos'}
                      <span className="ml-1.5 text-xs text-surface-400">({t.publishedCourses} pub.)</span>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-2.5 max-w-[180px]">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-100">
                          <div
                            className="h-full rounded-full bg-primary-600 transition-all duration-300"
                            style={{ width: `${t.publishPct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-surface-700 tabular-nums w-9 text-right">
                          {t.publishPct}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-sm font-medium text-surface-700 tabular-nums">
                      {t.totalStudents}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-surface-500">
                        <Calendar className="h-3.5 w-3.5 text-surface-400" />
                        {formatDate(t.lastActivity)}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDetailTeacher(t)}
                        title="Ver detalle"
                        aria-label="Ver detalle"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#e2e8f0] px-5 py-3 text-xs text-surface-500">
            <span>
              Página {currentPage} de {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal detalle de docente */}
      {detailTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#19283b]">
                  {detailTeacher.full_name || 'Docente'}
                </h2>
                <p className="text-xs text-surface-500">
                  {detailTeacher.email || detailTeacher.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTeacher(null)}
                className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-surface-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-surface-50 p-3">
                <p className="text-lg font-bold text-[#19283b] tabular-nums">{detailTeacher.totalCourses}</p>
                <p className="text-xs text-surface-500">Cursos</p>
              </div>
              <div className="rounded-xl bg-surface-50 p-3">
                <p className="text-lg font-bold text-emerald-600 tabular-nums">{detailTeacher.publishedCourses}</p>
                <p className="text-xs text-surface-500">Publicados</p>
              </div>
              <div className="rounded-xl bg-surface-50 p-3">
                <p className="text-lg font-bold text-primary-600 tabular-nums">{detailTeacher.totalStudents}</p>
                <p className="text-xs text-surface-500">Alumnos</p>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              <p className="text-xs font-bold uppercase tracking-wider text-surface-500">
                Cursos asignados
              </p>
              {detailTeacher.courses.length === 0 ? (
                <p className="text-sm text-surface-500 py-3">Este docente aún no tiene cursos creados.</p>
              ) : (
                detailTeacher.courses.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e8f0] px-3.5 py-2.5 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#19283b] truncate">{c.title}</p>
                      <p className="text-xs text-surface-500">
                        {c.enrollmentsCount} {c.enrollmentsCount === 1 ? 'alumno' : 'alumnos'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {c.status === 'published' ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
