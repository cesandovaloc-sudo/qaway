import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Layers,
  Play,
  PlusCircle,
  Tags,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { getRecentActivity } from '@/lib/services/activity'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademyKpiCard from '@/shared/components/AcademyKpiCard'
import { ACADEMY_CHART_TOOLTIP_PROPS } from '@/shared/charts/chartConfig'

interface WeeklyPoint {
  week: string
  enrollments: number
}

interface RoleSlice {
  name: string
  value: number
  color: string
  pct: number
}

interface TenantSummaryRow {
  id: string
  name: string
  initials: string
  usersCount: number
  coursesCount: number
  status: string
}

interface TenantCourseRow {
  id: string
  title: string
  status: string
  enrollmentsCount: number
}

interface AdminDashboardData {
  totalUsers: number
  publishedCourses: number
  totalEnrollments: number
  organizationsCount: number
  certificatesCount: number
  weeklySeries: WeeklyPoint[]
  roleSlices: RoleSlice[]
  completedLessons: number
  totalSubmissions: number
  learningHours: number
  organizations: TenantSummaryRow[]
  tenantCourses: TenantCourseRow[]
}

interface CategoryOption {
  id: string
  name: string
  slug: string
}

const RANGE_PILLS = [
  { value: '7', label: 'Últimos 7 días' },
  { value: '30', label: 'Últimos 30 días' },
  { value: '90', label: 'Últimos 90 días' },
  { value: 'all', label: 'Todo el historial' },
]

const COURSE_STATUS_OPTIONS = [
  { value: 'all', label: 'Todos los estados' },
  { value: 'published', label: 'Publicados' },
  { value: 'in_review', label: 'En edición' },
  { value: 'draft', label: 'Borradores' },
  { value: 'archived', label: 'Archivados' },
]

const SHORT_MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
}

function buildWeeklySeries(
  enrollmentsData: { enrolled_at: string | null }[],
  rangeDays: string
): WeeklyPoint[] {
  const now = new Date()

  if (rangeDays === '7') {
    const dayCounts = new Map<string, number>()
    const days: { key: string; label: string }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
      days.push({ key, label })
      dayCounts.set(key, 0)
    }
    for (const e of enrollmentsData) {
      if (!e.enrolled_at) continue
      const d = new Date(e.enrolled_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      if (dayCounts.has(key)) {
        dayCounts.set(key, (dayCounts.get(key) || 0) + 1)
      }
    }
    return days.map((d) => ({ week: d.label, enrollments: dayCounts.get(d.key) || 0 }))
  }

  if (rangeDays === '30') {
    const nowMs = now.getTime()
    const weekBuckets = [0, 0, 0, 0]
    for (const e of enrollmentsData) {
      if (!e.enrolled_at) continue
      const daysAgo = Math.floor((nowMs - new Date(e.enrolled_at).getTime()) / 86_400_000)
      if (daysAgo >= 0 && daysAgo < 7) weekBuckets[3] += 1
      else if (daysAgo >= 7 && daysAgo < 14) weekBuckets[2] += 1
      else if (daysAgo >= 14 && daysAgo < 21) weekBuckets[1] += 1
      else if (daysAgo >= 21 && daysAgo <= 30) weekBuckets[0] += 1
    }
    return weekBuckets.map((count, i) => ({
      week: `Sem ${i + 1}`,
      enrollments: count,
    }))
  }

  if (rangeDays === '90') {
    const months: { key: string; label: string }[] = []
    const monthCounts = new Map<string, number>()
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      const label = `${SHORT_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`
      months.push({ key, label })
      monthCounts.set(key, 0)
    }
    for (const e of enrollmentsData) {
      if (!e.enrolled_at) continue
      const d = new Date(e.enrolled_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
      if (monthCounts.has(key)) {
        monthCounts.set(key, (monthCounts.get(key) || 0) + 1)
      }
    }
    return months.map((m) => ({ week: m.label, enrollments: monthCounts.get(m.key) || 0 }))
  }

  // 'all': agrupar por mes cronológicamente con al menos 4 puntos
  const monthCounts = new Map<string, number>()
  for (const e of enrollmentsData) {
    if (!e.enrolled_at) continue
    const d = new Date(e.enrolled_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    monthCounts.set(key, (monthCounts.get(key) || 0) + 1)
  }

  const sortedKeys = Array.from(monthCounts.keys()).sort()
  if (sortedKeys.length === 0) {
    const fallback: WeeklyPoint[] = []
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      fallback.push({
        week: `${SHORT_MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
        enrollments: 0,
      })
    }
    return fallback
  }

  if (sortedKeys.length < 4) {
    const [firstYear, firstMonth] = sortedKeys[0].split('-').map(Number)
    let cursor = new Date(firstYear, firstMonth - 1, 1)
    while (monthCounts.size < 4) {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`
      if (!monthCounts.has(key)) {
        monthCounts.set(key, 0)
      }
    }
  }

  return Array.from(monthCounts.keys())
    .sort()
    .map((key) => {
      const [y, m] = key.split('-').map(Number)
      return {
        week: `${SHORT_MONTHS[m - 1]} ${String(y).slice(-2)}`,
        enrollments: monthCounts.get(key) || 0,
      }
    })
}

async function loadAdminCategories(tenantId: string | null): Promise<CategoryOption[]> {
  let query = supabase
    .from('acad_categories')
    .select('id, name, slug, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true })

  // Aislamiento estricto por empresa: cada empresa ve y gestiona únicamente sus propias categorías
  query = tenantId ? query.eq('tenant_id', tenantId) : query.is('tenant_id', null)

  const { data, error } = await query
  if (error) throw error
  return (data || []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
  }))
}

async function loadAdminBase(
  tenantId: string | null,
): Promise<{
  courses: { id: string; title: string | null; status: string | null; category: string | null; tenant_id: string | null; created_at: string | null }[]
  totalUsers: number
  roleSlices: RoleSlice[]
  organizations: TenantSummaryRow[]
  organizationsCount: number
}> {
  let coursesQ = supabase
    .from('acad_courses')
    .select('id, title, status, category, tenant_id, created_at')
    .order('created_at', { ascending: false })
  if (tenantId) {
    coursesQ = coursesQ.eq('tenant_id', tenantId)
  }

  const usersPromise = tenantId
    ? supabase
        .from('core_tenant_memberships')
        .select('user_id, role')
        .eq('tenant_id', tenantId)
        .eq('status', 'active')
    : supabase.from('core_users').select('id, role, is_platform_admin, tenant_id')

  const appPromise = supabase
    .from('hub_app_catalog_c')
    .select('id')
    .eq('slug', 'academia')
    .maybeSingle()

  const [coursesRes, usersRes, appRes] = await Promise.all([
    coursesQ,
    usersPromise,
    appPromise,
  ])

  if (coursesRes.error) throw coursesRes.error

  const coursesData = (coursesRes.data || []) as {
    id: string
    title: string | null
    status: string | null
    category: string | null
    tenant_id: string | null
    created_at: string | null
  }[]

  const userRows = (usersRes.data || []) as { role: string | null; is_platform_admin?: boolean | null }[]
  const totalUsers = userRows.length

  let students = 0
  let teachers = 0
  let admins = 0
  let others = 0
  for (const u of userRows) {
    if (!tenantId && u.is_platform_admin) {
      admins += 1
      continue
    }
    const r = (u.role || 'student').toLowerCase()
    if (r === 'student' || r === 'viewer') students += 1
    else if (r === 'teacher' || r === 'editor' || r === 'instructor') teachers += 1
    else if (r === 'admin' || r === 'superadmin' || r === 'owner') admins += 1
    else others += 1
  }
  const roleTotal = Math.max(1, totalUsers)
  const roleSlices: RoleSlice[] = [
    { name: 'Estudiantes', value: students, color: '#2563eb', pct: Math.round((students / roleTotal) * 100) },
    { name: 'Docentes / Editores', value: teachers, color: '#60a5fa', pct: Math.round((teachers / roleTotal) * 100) },
    { name: 'Administradores', value: admins, color: '#7c3aed', pct: Math.round((admins / roleTotal) * 100) },
    { name: 'Soporte / Otros', value: others, color: '#94a3b8', pct: Math.round((others / roleTotal) * 100) },
  ]

  let organizations: TenantSummaryRow[] = []
  let organizationsCount = 0
  if (appRes.data?.id) {
    let subsTenantsQ = supabase
      .from('hub_tenant_app_subscriptions')
      .select('status, tenant:core_tenants!inner(id, name, status)')
      .eq('app_id', appRes.data.id)
      .eq('status', 'active')
      .limit(10)
    if (tenantId) {
      subsTenantsQ = subsTenantsQ.eq('tenant_id', tenantId)
    }
    const { data: subsTenants } = await subsTenantsQ
    const tenantList = (subsTenants || [])
      .map((row) => {
        const t = Array.isArray(row.tenant) ? row.tenant[0] : row.tenant
        return t as { id: string; name: string; status: string } | null
      })
      .filter((t): t is { id: string; name: string; status: string } => Boolean(t))

    organizationsCount = tenantList.length

    if (tenantList.length > 0) {
      const tIds = tenantList.map((t) => t.id)
      const [memRes, tCoursesRes] = await Promise.all([
        supabase
          .from('core_tenant_memberships')
          .select('tenant_id')
          .in('tenant_id', tIds)
          .eq('status', 'active'),
        supabase.from('acad_courses').select('tenant_id').in('tenant_id', tIds),
      ])

      const uCounts: Record<string, number> = {}
      for (const m of memRes.data || []) {
        uCounts[m.tenant_id] = (uCounts[m.tenant_id] || 0) + 1
      }
      const cCounts: Record<string, number> = {}
      for (const c of tCoursesRes.data || []) {
        if (c.tenant_id) cCounts[c.tenant_id] = (cCounts[c.tenant_id] || 0) + 1
      }

      organizations = tenantList.map((t) => ({
        id: t.id,
        name: t.name,
        initials: getInitials(t.name),
        usersCount: uCounts[t.id] || 0,
        coursesCount: cCounts[t.id] || 0,
        status: t.status,
      }))
    }
  }

  return { courses: coursesData, totalUsers, roleSlices, organizations, organizationsCount }
}

async function loadAdminMetrics(
  tenantId: string | null,
  rangeDays: string,
  categoryId: string,
  courseStatus: string,
  coursesData: { id: string; title: string | null; status: string | null; category: string | null; tenant_id: string | null; created_at: string | null }[],
  categories: CategoryOption[] = []
): Promise<{
  publishedCourses: number
  totalEnrollments: number
  certificatesCount: number
  weeklySeries: WeeklyPoint[]
  completedLessons: number
  totalSubmissions: number
  learningHours: number
  tenantCourses: TenantCourseRow[]
}> {
  const cutoffIso =
    rangeDays === 'all'
      ? null
      : new Date(Date.now() - Number(rangeDays) * 86_400_000).toISOString()

  const hasCourseFilter = categoryId !== 'all' || courseStatus !== 'all'

  const selectedCat =
    categoryId === 'all' ? null : categories.find((c) => c.id === categoryId) || null
  const catTargets = selectedCat
    ? new Set([
        selectedCat.id.toLowerCase(),
        selectedCat.slug.trim().toLowerCase(),
        selectedCat.name.trim().toLowerCase(),
      ])
    : categoryId !== 'all'
      ? new Set([categoryId.trim().toLowerCase()])
      : null

  const matchingCourses = (coursesData || []).filter((c) => {
    if (catTargets) {
      const courseCat = typeof c.category === 'string' ? c.category.trim().toLowerCase() : ''
      if (!courseCat || !catTargets.has(courseCat)) return false
    }
    if (courseStatus !== 'all') {
      if (courseStatus === 'in_review') {
        if (c.status !== 'in_review' && c.status !== 'review') {
          return false
        }
      } else if (c.status !== courseStatus) {
        return false
      }
    }
    return true
  })

  const matchingCourseIds = matchingCourses.map((c) => c.id)
  const publishedCourses = matchingCourses.filter((c) => c.status === 'published').length
  const recentTenantCourses = tenantId ? matchingCourses.slice(0, 8) : []
  const recentTenantCourseIds = recentTenantCourses.map((c) => c.id)

  let enrollmentsData: { enrolled_at: string | null }[] = []
  let certificatesCount = 0
  let progressRows: { completed: boolean; seconds_watched: number }[] = []
  let totalSubmissions = 0
  let tenantCourseEnrollCounts: Record<string, number> = {}

  if (!hasCourseFilter || matchingCourseIds.length > 0) {
    let enrollQ = supabase.from('acad_enrollments').select('enrolled_at')
    let certsQ = supabase.from('acad_certificates').select('id', { count: 'exact', head: true })
    let progressQ =
      tenantId || hasCourseFilter
        ? supabase
            .from('acad_progress')
            .select('completed, seconds_watched, lesson:acad_lessons!inner(module:acad_modules!inner(course_id, course:acad_courses!inner(tenant_id)))')
        : supabase.from('acad_progress').select('completed, seconds_watched')
    let subsQ =
      tenantId || hasCourseFilter
        ? supabase
            .from('acad_submissions')
            .select(
              'id, task:acad_tasks!inner(lesson:acad_lessons!inner(module:acad_modules!inner(course_id, course:acad_courses!inner(tenant_id))))',
              { count: 'exact', head: true },
            )
        : supabase.from('acad_submissions').select('id', { count: 'exact', head: true })

    if (tenantId) {
      enrollQ = enrollQ.eq('tenant_id', tenantId)
      certsQ = certsQ.eq('tenant_id', tenantId)
      progressQ = progressQ.eq('lesson.module.course.tenant_id', tenantId)
      subsQ = subsQ.eq('task.lesson.module.course.tenant_id', tenantId)
    }
    if (hasCourseFilter) {
      enrollQ = enrollQ.in('course_id', matchingCourseIds)
      certsQ = certsQ.in('course_id', matchingCourseIds)
      progressQ = progressQ.in('lesson.module.course_id', matchingCourseIds)
      subsQ = subsQ.in('task.lesson.module.course_id', matchingCourseIds)
    }
    if (cutoffIso) {
      enrollQ = enrollQ.gte('enrolled_at', cutoffIso)
      certsQ = certsQ.gte('issued_at', cutoffIso)
      progressQ = progressQ.gte('updated_at', cutoffIso)
      subsQ = subsQ.gte('submitted_at', cutoffIso)
    }

    const tenantCourseEnrollPromise =
      tenantId && recentTenantCourseIds.length > 0
        ? supabase
            .from('acad_enrollments')
            .select('course_id')
            .eq('tenant_id', tenantId)
            .in('course_id', recentTenantCourseIds)
        : Promise.resolve({ data: [] as { course_id: string }[], error: null })

    const [enrollRes, certsRes, progressRes, subsRes, tenantCourseEnrollRes] = await Promise.all([
      enrollQ,
      certsQ,
      progressQ,
      subsQ,
      tenantCourseEnrollPromise,
    ])

    if (enrollRes.error) throw enrollRes.error
    enrollmentsData = (enrollRes.data || []) as { enrolled_at: string | null }[]
    certificatesCount = certsRes.count || 0
    progressRows = (progressRes.data || []) as { completed: boolean; seconds_watched: number }[]
    totalSubmissions = subsRes.count || 0

    for (const row of tenantCourseEnrollRes.data || []) {
      if (row.course_id) {
        tenantCourseEnrollCounts[row.course_id] = (tenantCourseEnrollCounts[row.course_id] || 0) + 1
      }
    }
  }

  const tenantCourses: TenantCourseRow[] = recentTenantCourses.map((c) => ({
    id: c.id,
    title: c.title || 'Curso sin título',
    status: c.status || 'draft',
    enrollmentsCount: tenantCourseEnrollCounts[c.id] || 0,
  }))

  const weeklySeries = buildWeeklySeries(enrollmentsData, rangeDays)

  let completedLessons = 0
  let totalSeconds = 0
  for (const p of progressRows) {
    if (p.completed) completedLessons += 1
    totalSeconds += p.seconds_watched || 0
  }

  return {
    publishedCourses,
    totalEnrollments: enrollmentsData.length,
    certificatesCount,
    weeklySeries,
    completedLessons,
    totalSubmissions,
    learningHours: Math.round(totalSeconds / 3600),
    tenantCourses,
  }
}


function timeAgo(dateStr: string | null | undefined) {
  if (!dateStr) return ''
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000)
  if (seconds < 60) return 'Hoy'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours === 1 ? 'Hace 1 h' : `Hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return days === 1 ? 'Hace 1 d' : `Hace ${days} d`
  return new Date(dateStr).toLocaleDateString('es-PE')
}

export default function AdminDashboard() {
  const { tenantId } = useTenant()
  const { isPlatformAdmin } = useAuth()
  const navigate = useNavigate()
  const [rangeDays, setRangeDays] = useState('30')
  const [categoryId, setCategoryId] = useState('all')
  const [courseStatus, setCourseStatus] = useState('all')
  const [confirmHubOpen, setConfirmHubOpen] = useState(false)

  const { data: categoriesData } = useData(
    () => loadAdminCategories(tenantId),
    [tenantId]
  )
  const categories = categoriesData || []

  const categoryOptions = useMemo(
    () => [
      { value: 'all', label: 'Todas las categorías' },
      ...categories.map((c) => ({ value: c.id, label: c.name })),
    ],
    [categories]
  )

  const [metricsRefreshing, setMetricsRefreshing] = useState(false)

  const {
    data: baseData,
    loading: baseLoading,
    error: baseError,
  } = useData(() => loadAdminBase(tenantId), [tenantId])

  const {
    data: metricsData,
    loading: metricsLoading,
    error: metricsError,
  } = useData(
    async () => {
      setMetricsRefreshing(true)
      try {
        if (!baseData) return null
        return await loadAdminMetrics(tenantId, rangeDays, categoryId, courseStatus, baseData.courses, categories)
      } finally {
        setMetricsRefreshing(false)
      }
    },
    [tenantId, rangeDays, categoryId, courseStatus, baseData, categories.length]
  )

  const data: AdminDashboardData | null =
    baseData && metricsData
      ? {
          totalUsers: baseData.totalUsers,
          publishedCourses: metricsData.publishedCourses,
          totalEnrollments: metricsData.totalEnrollments,
          organizationsCount: baseData.organizationsCount,
          certificatesCount: metricsData.certificatesCount,
          weeklySeries: metricsData.weeklySeries,
          roleSlices: baseData.roleSlices,
          completedLessons: metricsData.completedLessons,
          totalSubmissions: metricsData.totalSubmissions,
          learningHours: metricsData.learningHours,
          organizations: baseData.organizations,
          tenantCourses: metricsData.tenantCourses,
        }
      : null
  const loading = baseLoading || metricsLoading || !data
  const error = baseError || metricsError
  const { data: activities, loading: activityLoading } = useData(
    () => getRecentActivity(10, tenantId),
    [tenantId]
  )

  const maxUsage = useMemo(() => {
    if (!data) return 1
    return Math.max(1, data.completedLessons, data.totalSubmissions, data.learningHours)
  }, [data])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar el resumen de administración
      </div>
    )
  }

  const isGlobalPlatformView = isPlatformAdmin && !tenantId

  const kpiCards = [
    { label: 'Total de usuarios', value: data.totalUsers, Icon: Users, cls: 'bg-primary-50 text-primary-600' },
    { label: 'Cursos publicados', value: data.publishedCourses, Icon: BookOpen, cls: 'bg-sky-50 text-sky-600' },
    { label: 'Inscripciones', value: data.totalEnrollments, Icon: GraduationCap, cls: 'bg-indigo-50 text-indigo-600' },
    isGlobalPlatformView
      ? { label: 'Empresas', value: data.organizationsCount, Icon: Layers, cls: 'bg-violet-50 text-violet-600' }
      : { label: 'Docentes / Editores', value: data.roleSlices[1]?.value ?? 0, Icon: UserCheck, cls: 'bg-violet-50 text-violet-600' },
    { label: 'Certificaciones emitidas', value: data.certificatesCount, Icon: Award, cls: 'bg-amber-50 text-amber-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Banner superior estándar + selector de periodo */}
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

        <div className="relative z-10 max-w-2xl">
          <span className="text-[12px] font-bold tracking-wider text-primary-600 uppercase">
            QAWAY ACADEMY · ADMINISTRACIÓN
          </span>
          <h1 className="section-title mt-1">
            Resumen de administración
          </h1>
          <p className="section-subtitle mt-1.5 text-surface-700">
            {isGlobalPlatformView
              ? 'Visión general de la plataforma, empresas, usuarios y actividad.'
              : 'Visión general de cursos, alumnos, docentes y actividad de la empresa.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Link to="/academy/app/admin/cursos/nuevo" className="btn-primary">
              <PlusCircle className="h-4 w-4" />
              Nuevo curso
            </Link>
            <Link to="/academy/app/admin/cursos" className="btn-secondary">
              <BookOpen className="h-4 w-4" />
              Gestión de cursos
            </Link>
          </div>
        </div>
      </section>

      {/* 5 KPI Cards */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        {kpiCards.map((k) => {
          const Icon = k.Icon
          return (
            <AcademyKpiCard
              key={k.label}
              icon={<Icon className="h-5 w-5" />}
              iconClassName={k.cls}
              value={k.value}
              label={k.label}
            />
          )
        })}
      </section>

      {/* Barra superior de filtros de gestión */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Periodo de análisis">
          {RANGE_PILLS.map((pill) => {
            const active = rangeDays === pill.value
            return (
              <button
                key={pill.value}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={metricsRefreshing}
                onClick={() => {
                  if (!metricsRefreshing) setRangeDays(pill.value)
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  metricsRefreshing ? 'opacity-60 cursor-wait' : 'cursor-pointer'
                } ${
                  active
                    ? 'bg-primary-600 text-white shadow-xs'
                    : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                }`}
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        {metricsRefreshing && (
          <span className="text-xs text-surface-500">Actualizando…</span>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-52 shrink-0">
            <AcademySelect
              ariaLabel="Categoría"
              value={categoryId}
              options={categoryOptions}
              onChange={setCategoryId}
            />
          </div>
          <div className="w-48 shrink-0">
            <AcademySelect
              ariaLabel="Estado de cursos"
              value={courseStatus}
              options={COURSE_STATUS_OPTIONS}
              onChange={setCourseStatus}
            />
          </div>
        </div>
      </section>

      {/* Bloque analítico central */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Gráfica 1: Actividad */}
        <div className="card p-5 space-y-3 min-w-0">
          <div>
            <h2 className="text-base font-bold text-surface-900">Actividad de la plataforma</h2>
            <p className="content-meta">
              Inscripciones — {RANGE_PILLS.find((p) => p.value === rangeDays)?.label || 'Últimos 30 días'}
            </p>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weeklySeries} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="acadEnrollGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip {...ACADEMY_CHART_TOOLTIP_PROPS} />
                <Area
                  type="monotone"
                  dataKey="enrollments"
                  name="Inscripciones"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#acadEnrollGrad)"
                  animationDuration={800}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfica 2: Usuarios por rol */}
        <div className="card p-5 space-y-3 min-w-0">
          <div>
            <h2 className="text-base font-bold text-surface-900">Usuarios por rol</h2>
            <p className="text-xs text-surface-500">Distribución actual de cuentas</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.roleSlices.filter((s) => s.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={2}
                    animationDuration={800}
                  >
                    {data.roleSlices
                      .filter((s) => s.value > 0)
                      .map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                  </Pie>
                  <Tooltip {...ACADEMY_CHART_TOOLTIP_PROPS} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold text-surface-900 tabular-nums">
                  {data.totalUsers}
                </span>
                <span className="text-[11px] text-surface-500">Usuarios</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2">
              {data.roleSlices.map((slice) => (
                <div key={slice.name} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate text-surface-700 font-medium">{slice.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-surface-400">{slice.pct}%</span>
                    <span className="font-bold text-surface-900">{slice.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bloque 3: Uso de la plataforma */}
        <div className="card p-5 space-y-4 min-w-0">
          <div>
            <h2 className="text-base font-bold text-surface-900">Uso de la plataforma</h2>
            <p className="text-xs text-surface-500">Métricas acumuladas reales</p>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-surface-800">
                  <Play className="h-4 w-4 text-primary-600" />
                  Lecciones completadas
                </span>
                <span className="text-sm font-bold text-surface-900 tabular-nums">{data.completedLessons}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                <div
                  className="h-full rounded-full bg-primary-600"
                  style={{ width: `${Math.round((data.completedLessons / maxUsage) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-surface-800">
                  <ClipboardCheck className="h-4 w-4 text-sky-600" />
                  Tareas entregadas
                </span>
                <span className="text-sm font-bold text-surface-900 tabular-nums">{data.totalSubmissions}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                <div
                  className="h-full rounded-full bg-sky-500"
                  style={{ width: `${Math.round((data.totalSubmissions / maxUsage) * 100)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-2 text-[13.5px] font-medium text-surface-800">
                  <Clock className="h-4 w-4 text-violet-600" />
                  Horas de aprendizaje
                </span>
                <span className="text-sm font-bold text-surface-900 tabular-nums">{data.learningHours} h</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                <div
                  className="h-full rounded-full bg-violet-600"
                  style={{ width: `${Math.round((data.learningHours / maxUsage) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bloque inferior: Organizaciones + Actividad reciente + Accesos rápidos */}
      <section className="grid gap-5 lg:grid-cols-[minmax(0,44fr)_minmax(0,30fr)_minmax(0,26fr)]">
        {/* Organizaciones (vista global) o Cursos de la empresa (tenantId activo) */}
        <div className="card p-5 space-y-4 min-w-0 h-full flex flex-col justify-start">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-surface-900">
                {isGlobalPlatformView ? 'Empresas' : 'Cursos de la empresa'}
              </h2>
              <p className="text-xs text-surface-500">
                {isGlobalPlatformView
                  ? 'Empresas con suscripción activa a Academy'
                  : 'Cursos recientes y total de inscritos'}
              </p>
            </div>
            {isGlobalPlatformView ? (
              <button
                type="button"
                onClick={() => setConfirmHubOpen(true)}
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 cursor-pointer"
              >
                Gestionar en Hub →
              </button>
            ) : (
              <Link
                to="/academy/app/admin/cursos"
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 shrink-0"
              >
                Ver cursos →
              </Link>
            )}
          </div>

          {isGlobalPlatformView ? (
            data.organizations.length > 0 ? (
              <div className="overflow-x-auto overflow-y-auto max-h-[228px] pr-1 academy-scroll-thin">
                <table className="w-full border-collapse text-left">
                  <thead className="sticky top-0 z-10 bg-white">
                    <tr className="border-b border-surface-200 uppercase">
                      <th className="py-2 pr-2">Empresa</th>
                      <th className="py-2 px-2 text-center">Usuarios</th>
                      <th className="py-2 px-2 text-center">Cursos</th>
                      <th className="py-2 pl-2 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-100">
                    {data.organizations.map((org) => (
                      <tr key={org.id}>
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 font-bold text-primary-700">
                              {org.initials}
                            </span>
                            <span className="content-item-title truncate">{org.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center tabular-nums">
                          {org.usersCount}
                        </td>
                        <td className="py-2.5 px-2 text-center tabular-nums">
                          {org.coursesCount}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <span className={org.status === 'active' ? 'badge-success' : 'badge-warning'}>
                            {org.status === 'active' ? 'Activo' : org.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-surface-200 p-6 text-center text-xs text-surface-400">
                No hay empresas suscritas a Academy en esta vista.
              </div>
            )
          ) : data.tenantCourses.length > 0 ? (
            <div className="overflow-x-auto overflow-y-auto max-h-[228px] pr-1 academy-scroll-thin">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr className="border-b border-surface-200 uppercase">
                    <th className="py-2 pr-2">Curso</th>
                    <th className="py-2 px-2 text-center">Inscritos</th>
                    <th className="py-2 pl-2 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {data.tenantCourses.map((course) => {
                    const isPublished = course.status === 'published'
                    const statusLabel = isPublished
                      ? 'Publicado'
                      : course.status === 'draft'
                        ? 'Borrador'
                        : course.status === 'in_review' || course.status === 'review'
                          ? 'En edición'
                          : course.status === 'archived'
                            ? 'Archivado'
                            : course.status
                    return (
                      <tr key={course.id}>
                        <td className="py-2.5 pr-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                              <BookOpen className="h-3.5 w-3.5" />
                            </span>
                            <span className="content-item-title truncate">{course.title}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center tabular-nums">
                          {course.enrollmentsCount}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <span className={isPublished ? 'badge-success' : 'badge-warning'}>
                            {statusLabel}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-surface-200 p-6 text-center text-xs text-surface-400">
              No hay cursos registrados en esta empresa.
            </div>
          )}
        </div>

        {/* Actividad reciente */}
        <div className="card p-5 space-y-4 min-w-0 h-full flex flex-col justify-start">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary-600" />
              <h2 className="text-base font-bold text-surface-900">Actividad reciente</h2>
            </div>
            <Link
              to="/academy/app/admin/cursos"
              className="text-xs font-semibold text-primary-600 hover:text-primary-700 shrink-0"
            >
              Ver cursos →
            </Link>
          </div>

          {activityLoading ? (
            <div className="py-6 text-center text-xs text-surface-400">Cargando...</div>
          ) : activities && activities.length > 0 ? (
            <div className="divide-y divide-surface-100 max-h-[216px] overflow-y-auto pr-1 academy-scroll-thin">
              {activities.map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-surface-900 truncate">{act.action}</p>
                    <p className="text-xs text-surface-500 truncate">
                      {(Array.isArray(act.user) ? act.user[0]?.full_name : act.user?.full_name) || 'Sistema'}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-surface-400">{timeAgo(act.created_at)}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-surface-400">
              No hay actividad reciente registrada
            </div>
          )}
        </div>

        {/* Accesos rápidos */}
        <div className="card p-5 space-y-3 min-w-0 h-full flex flex-col justify-start">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary-600" />
            <h2 className="text-base font-bold text-surface-900">Accesos rápidos</h2>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { to: '/academy/app/admin/cursos/nuevo', label: '+ Nuevo curso', Icon: PlusCircle },
              ...(isPlatformAdmin
                ? [{ to: '/academy/app/admin/empresas?nueva_empresa=1', label: '+ Nueva empresa', Icon: Building2 }]
                : []),
              { to: '/academy/app/admin/alumnos?nuevo=1', label: '+ Nuevo estudiante', Icon: UserPlus },
              { to: '/academy/app/admin/docentes?nuevo=1', label: '+ Nuevo docente', Icon: GraduationCap },
              { to: '/academy/app/admin/usuarios?nuevo=1', label: '+ Nuevo personal', Icon: Users },
              { to: '/academy/app/admin/categorias?nuevo=1', label: '+ Nueva categoría', Icon: Tags },
            ].map((item) => {
              const Icon = item.Icon
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-surface-200 bg-surface-50/70 p-2.5 text-center transition-colors hover:border-primary-200 hover:bg-primary-50/60"
                >
                  <Icon className="h-5 w-5 text-primary-600" />
                  <span className="text-[11px] font-semibold text-surface-800 leading-tight">
                    {item.label}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <AcademyConfirmModal
        open={confirmHubOpen}
        title="Salir de Qaway Academy"
        message="¿Deseas ir al Panel del Hub? Saldrás de Academy para gestionar empresas."
        variant="info"
        confirmLabel="Ir al Hub"
        onConfirm={() => {
          setConfirmHubOpen(false)
          navigate('/hub/panel')
        }}
        onCancel={() => setConfirmHubOpen(false)}
      />
    </div>
  )
}
