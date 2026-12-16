import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Eye,
  FileText,
  GraduationCap,
  Info,
  KeyRound,
  Layers,
  LogIn,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  Save,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  User,
  Users,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { academyRoutes } from '@/lib/routes'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import { getPermissionsForRole, updatePermission } from '@/lib/services/permissions'
import { adminEnrollStudent } from '@/lib/services/enrollments'

export type PersonDetailMode = 'teacher' | 'student'

type ProfileTab = 'info' | 'courses' | 'permissions' | 'subscriptions' | 'activity'
type TeacherCourseStatusFilter = 'all' | 'published' | 'draft' | 'archived'
type StudentCourseStatusFilter = 'all' | 'in_progress' | 'completed' | 'cancelled'

interface StudentSubscriptionPlan {
  id: string
  name: string
  slug: string | null
  description: string | null
  price: number | null
  currency: string | null
  frequency: number | null
  frequency_type: string | null
  is_all_courses: boolean | null
}

interface StudentSubscriptionRow {
  id: string
  status: string
  current_period_start: string | null
  current_period_end: string | null
  cancelled_at: string | null
  created_at: string
  plan: StudentSubscriptionPlan | null
}

interface StudentPaymentRow {
  id: string
  amount: number | null
  currency: string | null
  status: string
  provider: string | null
  created_at: string
  course: {
    id: string
    title: string
    slug: string
  } | null
}

interface PersonCourseRow {
  id: string
  title: string
  slug: string
  short_description: string | null
  category: string | null
  status: string
  image_url: string | null
  created_at: string | null
  updated_at: string | null
  enrollmentsCount: number
  progressPct: number
  enrollmentStatus: 'in_progress' | 'completed' | 'cancelled'
}

interface AvailableCourseOption {
  id: string
  title: string
}

interface ActivityLogRow {
  id: string
  action: string
  entity_type: string | null
  entity_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

interface PersonDetailData {
  id: string
  full_name: string | null
  last_name: string | null
  email: string | null
  avatar_url: string | null
  phone: string | null
  bio: string | null
  membershipRole: string
  isAdminAccount: boolean
  membershipStatus: 'active' | 'suspended'
  lastActiveAt: string | null
  created_at: string | null
  updated_at: string | null
  courses: PersonCourseRow[]
  availableCourses: AvailableCourseOption[]
  permissions: Record<string, boolean>
  activityLogs: ActivityLogRow[]
  subscriptions: StudentSubscriptionRow[]
  payments: StudentPaymentRow[]
  lastLessonTitle: string | null
  lastCourseTitle: string | null
}

const PERMISSION_ITEMS = [
  {
    key: 'create_courses',
    label: 'Crear y gestionar cursos',
    description: 'Crear, editar y administrar sus cursos asignados.',
    icon: Play,
  },
  {
    key: 'edit_courses',
    label: 'Gestionar contenido',
    description: 'Crear y editar módulos, lecciones y recursos.',
    icon: BookOpen,
  },
  {
    key: 'publish_courses',
    label: 'Publicar cursos',
    description: 'Publicar cursos en el catálogo de la academia.',
    icon: CheckCircle2,
  },
  {
    key: 'manage_users',
    label: 'Ver y gestionar alumnos',
    description: 'Consultar matrículas, avances y calificaciones.',
    icon: Users,
  },
  {
    key: 'view_reports',
    label: 'Reportes de sus cursos',
    description: 'Acceder a reportes de progreso y resultados.',
    icon: Activity,
  },
  {
    key: 'archive_courses',
    label: 'Configuración y archivo del curso',
    description: 'Ajustar opciones básicas o archivar cursos.',
    icon: Settings,
  },
] as const

function mapMembershipRoleToPermRole(role: string, mode: PersonDetailMode): string {
  if (mode === 'student') return 'student'
  if (role === 'admin') return 'admin'
  if (role === 'support') return 'support'
  return 'teacher'
}

function getRoleLabel(role: string, mode: PersonDetailMode): string {
  if (mode === 'student') {
    if (role === 'admin') return 'Administrador'
    return 'Alumno'
  }
  if (role === 'admin') return 'Administrador'
  if (role === 'support') return 'Soporte'
  return 'Docente'
}

function splitName(fullName: string | null): { firstName: string; lastName: string } {
  const clean = (fullName || '').trim()
  if (!clean) return { firstName: '—', lastName: '—' }
  const parts = clean.split(/\s+/)
  if (parts.length === 1) return { firstName: parts[0], lastName: '—' }
  const lastName = parts.pop() || '—'
  return { firstName: parts.join(' '), lastName }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCurrency(amount: number | null, currency: string | null): string {
  if (amount == null) return '—'
  const code = (currency || 'PEN').toUpperCase()
  try {
    return new Intl.NumberFormat('es-PE', {
      style: 'currency',
      currency: code,
    }).format(amount)
  } catch {
    return `${code} ${amount}`
  }
}

function formatFrequency(frequency: number | null, frequencyType: string | null): string {
  if (!frequency && !frequencyType) return '—'
  const count = frequency || 1
  const unit = (frequencyType || '').toLowerCase()
  if (unit === 'months' || unit === 'month') {
    return count === 1 ? 'Mensual' : `Cada ${count} meses`
  }
  if (unit === 'years' || unit === 'year') {
    return count === 1 ? 'Anual' : `Cada ${count} años`
  }
  if (unit === 'weeks' || unit === 'week') {
    return count === 1 ? 'Semanal' : `Cada ${count} semanas`
  }
  if (unit === 'days' || unit === 'day') {
    return count === 1 ? 'Diario' : `Cada ${count} días`
  }
  return `${count} ${frequencyType || ''}`.trim()
}

function getSubscriptionStatusMeta(status: string): { label: string; badge: string } {
  const s = (status || '').toLowerCase()
  if (s === 'active' || s === 'authorized') return { label: 'Activa', badge: 'badge-success' }
  if (s === 'trialing') return { label: 'En prueba', badge: 'badge-primary' }
  if (s === 'past_due' || s === 'pending') return { label: 'Pendiente', badge: 'badge-warning' }
  if (s === 'cancelled' || s === 'canceled' || s === 'expired') {
    return { label: 'Cancelada', badge: 'badge-danger' }
  }
  return { label: status || 'Sin estado', badge: 'badge' }
}

function getPaymentStatusMeta(status: string): { label: string; badge: string } {
  const s = (status || '').toLowerCase()
  if (s === 'approved' || s === 'paid' || s === 'completed' || s === 'succeeded') {
    return { label: 'Pagado', badge: 'badge-success' }
  }
  if (s === 'pending' || s === 'in_process') {
    return { label: 'Pendiente', badge: 'badge-warning' }
  }
  if (s === 'rejected' || s === 'failed' || s === 'cancelled' || s === 'refunded') {
    return { label: 'Fallido', badge: 'badge-danger' }
  }
  return { label: status || 'Registrado', badge: 'badge' }
}

function maxIsoDate(...dates: Array<string | null | undefined>): string | null {
  let best: string | null = null
  for (const d of dates) {
    if (!d) continue
    if (!best || d > best) best = d
  }
  return best
}

function classifyActivity(action: string, entityType: string | null) {
  const a = action.toLowerCase()
  const e = (entityType || '').toLowerCase()
  if (a.includes('login') || a.includes('session') || a.includes('acceso')) {
    return { category: 'Acceso', badge: 'badge-primary', icon: LogIn }
  }
  if (e.includes('quiz') || e.includes('task') || a.includes('evalua') || a.includes('calif')) {
    return { category: 'Evaluación', badge: 'badge-warning', icon: FileText }
  }
  if (e.includes('enrollment') || e.includes('student') || a.includes('matricul') || a.includes('inscri')) {
    return { category: 'Alumnos', badge: 'badge-success', icon: Users }
  }
  if (a.includes('config') || a.includes('setting') || a.includes('permission')) {
    return { category: 'Configuración', badge: 'badge', icon: Settings }
  }
  return { category: 'Contenido', badge: 'badge-primary', icon: Pencil }
}

interface EnrollmentDetailDbRow {
  id: string
  course_id: string
  status: string
  enrolled_at: string | null
  completed_at: string | null
  course: {
    id: string
    title: string
    slug: string
    short_description: string | null
    category: string | null
    status: string
    image_url: string | null
    created_at: string | null
    updated_at: string | null
    modules: Array<{
      id: string
      lessons: Array<{ id: string; title: string }> | null
    }> | null
  } | null
}

async function loadPersonDetail(
  userId: string | undefined,
  tenantId: string | null,
  mode: PersonDetailMode
): Promise<PersonDetailData | null> {
  if (!userId) return null

  const membershipPromise = tenantId
    ? supabase
        .from('core_tenant_memberships')
        .select('role, status, created_at')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .maybeSingle()
    : Promise.resolve({ data: null, error: null })

  const userPromise = supabase
    .from('core_users')
    .select('id, full_name, last_name, email, avatar_url, phone, role, last_active_at, created_at')
    .eq('id', userId)
    .maybeSingle()

  const acadPromise = supabase
    .from('acad_profiles')
    .select('id, full_name, email, avatar_url, bio, role, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle()

  const activityPromise = supabase
    .from('acad_activity_logs')
    .select('id, action, entity_type, entity_id, metadata, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (mode === 'teacher') {
    let coursesQuery = supabase
      .from('acad_courses')
      .select('id, title, slug, short_description, category, status, image_url, created_at, updated_at, enrollments:acad_enrollments(id)')
      .eq('instructor_id', userId)
      .order('updated_at', { ascending: false })

    coursesQuery = tenantId
      ? coursesQuery.eq('tenant_id', tenantId)
      : coursesQuery.is('tenant_id', null)

    const [userRes, acadRes, membershipRes, coursesRes, activityRes] = await Promise.all([
      userPromise,
      acadPromise,
      membershipPromise,
      coursesQuery,
      activityPromise,
    ])

    if (userRes.error) throw userRes.error
    if (coursesRes.error) throw coursesRes.error

    const coreUser = userRes.data
    const acadProfile = acadRes.data
    if (!coreUser && !acadProfile) return null

    const membershipRole = membershipRes.data?.role || coreUser?.role || acadProfile?.role || 'editor'
    const isAdminAccount =
      membershipRes.data?.role === 'admin' ||
      coreUser?.role === 'admin' ||
      acadProfile?.role === 'admin'
    const membershipStatus: 'active' | 'suspended' =
      membershipRes.data?.status === 'suspended' || membershipRes.data?.status === 'removed'
        ? 'suspended'
        : 'active'
    const permRole = mapMembershipRoleToPermRole(membershipRole, 'teacher')

    const rawPermissions = await getPermissionsForRole(permRole).catch(() => ({} as Record<string, boolean>))
    const permissions: Record<string, boolean> = isAdminAccount
      ? Object.fromEntries(PERMISSION_ITEMS.map((item) => [item.key, true]))
      : rawPermissions

    const courses: PersonCourseRow[] = (coursesRes.data || []).map((raw) => ({
      id: raw.id,
      title: raw.title,
      slug: raw.slug,
      short_description: raw.short_description ?? null,
      category: raw.category ?? null,
      status: raw.status || 'draft',
      image_url: raw.image_url ?? null,
      created_at: raw.created_at ?? null,
      updated_at: raw.updated_at ?? null,
      enrollmentsCount: Array.isArray(raw.enrollments) ? raw.enrollments.length : 0,
      progressPct: 0,
      enrollmentStatus: 'in_progress',
    }))

    const rawLogs: ActivityLogRow[] = activityRes.error ? [] : ((activityRes.data || []) as ActivityLogRow[])
    const derivedLogs: ActivityLogRow[] = []

    if (rawLogs.length === 0) {
      if (coreUser?.last_active_at) {
        derivedLogs.push({
          id: `access-${userId}`,
          action: 'Último acceso registrado',
          entity_type: 'session',
          entity_id: null,
          metadata: { detail: 'Sesión activa en la plataforma' },
          created_at: coreUser.last_active_at,
        })
      }
      for (const c of courses) {
        if (c.created_at) {
          derivedLogs.push({
            id: `course-created-${c.id}`,
            action: 'Creó curso',
            entity_type: 'course',
            entity_id: c.id,
            metadata: { detail: `Curso: ${c.title}` },
            created_at: c.created_at,
          })
        }
        if (c.updated_at && c.updated_at !== c.created_at) {
          derivedLogs.push({
            id: `course-updated-${c.id}`,
            action: 'Actualizó curso',
            entity_type: 'course',
            entity_id: c.id,
            metadata: {
              detail: `Curso: ${c.title} (${c.status === 'published' ? 'Publicado' : c.status === 'archived' ? 'Archivado' : 'Borrador'})`,
            },
            created_at: c.updated_at,
          })
        }
      }
      derivedLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }

    return {
      id: userId,
      full_name: coreUser?.full_name || acadProfile?.full_name || null,
      last_name: coreUser?.last_name || null,
      email: coreUser?.email || acadProfile?.email || null,
      avatar_url: coreUser?.avatar_url || acadProfile?.avatar_url || null,
      phone: coreUser?.phone || null,
      bio: acadProfile?.bio || null,
      membershipRole,
      isAdminAccount,
      membershipStatus,
      lastActiveAt: coreUser?.last_active_at || null,
      created_at: membershipRes.data?.created_at || coreUser?.created_at || acadProfile?.created_at || null,
      updated_at: acadProfile?.updated_at || null,
      courses,
      availableCourses: [],
      permissions,
      activityLogs: rawLogs.length > 0 ? rawLogs : derivedLogs,
      subscriptions: [],
      payments: [],
      lastLessonTitle: null,
      lastCourseTitle: null,
    }
  }

  // mode === 'student'
  let enrollmentsQuery = supabase
    .from('acad_enrollments')
    .select(
      'id, course_id, status, enrolled_at, completed_at, course:acad_courses(id, title, slug, short_description, category, status, image_url, created_at, updated_at, modules:acad_modules(id, lessons:acad_lessons(id, title)))'
    )
    .eq('student_id', userId)
    .order('enrolled_at', { ascending: false })

  enrollmentsQuery = tenantId
    ? enrollmentsQuery.eq('tenant_id', tenantId)
    : enrollmentsQuery.is('tenant_id', null)

  let availableCoursesQuery = supabase
    .from('acad_courses')
    .select('id, title')
    .eq('status', 'published')
    .order('title', { ascending: true })

  availableCoursesQuery = tenantId
    ? availableCoursesQuery.eq('tenant_id', tenantId)
    : availableCoursesQuery.is('tenant_id', null)

  let subsQuery = supabase
    .from('hub_subscriptions')
    .select(
      'id, status, current_period_start, current_period_end, cancelled_at, created_at, plan:hub_subscription_plans_c(id, name, slug, description, price, currency, frequency, frequency_type, is_all_courses)'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(10)
  subsQuery = subsQuery.filter('tenant_id', tenantId ? 'eq' : 'is', tenantId)

  let paymentsQuery = supabase
    .from('acad_payments')
    .select('id, amount, currency, status, provider, created_at, course:acad_courses(id, title, slug)')
    .eq('student_id', userId)
    .order('created_at', { ascending: false })
    .limit(20)
  paymentsQuery = paymentsQuery.filter('tenant_id', tenantId ? 'eq' : 'is', tenantId)

  const [
    userRes,
    acadRes,
    membershipRes,
    enrollmentsRes,
    progressRes,
    availableCoursesRes,
    activityRes,
    subsRes,
    paymentsRes,
  ] = await Promise.all([
    userPromise,
    acadPromise,
    membershipPromise,
    enrollmentsQuery,
    supabase
      .from('acad_progress')
      .select('lesson_id, completed, completed_at, updated_at')
      .eq('student_id', userId),
    availableCoursesQuery,
    activityPromise,
    subsQuery,
    paymentsQuery,
  ])

  if (userRes.error) throw userRes.error
  if (enrollmentsRes.error) throw enrollmentsRes.error
  if (progressRes.error) throw progressRes.error

  const coreUser = userRes.data
  const acadProfile = acadRes.data
  if (!coreUser && !acadProfile) return null

  const membershipRole = membershipRes.data?.role || coreUser?.role || acadProfile?.role || 'viewer'
  const isAdminAccount =
    membershipRes.data?.role === 'admin' ||
    coreUser?.role === 'admin' ||
    acadProfile?.role === 'admin'
  const membershipStatus: 'active' | 'suspended' =
    membershipRes.data?.status === 'suspended' || membershipRes.data?.status === 'removed'
      ? 'suspended'
      : 'active'

  const permissions = await getPermissionsForRole('student').catch(() => ({} as Record<string, boolean>))

  const completedLessonIds = new Set<string>()
  const progressByLesson = new Map<string, string>()
  let latestProgressTs: string | null = null
  let latestProgressLessonId: string | null = null
  for (const p of progressRes.data || []) {
    if (p.completed && p.lesson_id) {
      completedLessonIds.add(p.lesson_id)
    }
    const ts = p.updated_at || p.completed_at
    if (p.lesson_id && ts) {
      progressByLesson.set(p.lesson_id, ts)
      if (!latestProgressTs || ts > latestProgressTs) {
        latestProgressTs = ts
        latestProgressLessonId = p.lesson_id
      }
    }
  }

  const lessonInfoMap = new Map<string, { title: string; courseTitle: string }>()
  const rawEnrollments = (enrollmentsRes.data || []) as unknown as EnrollmentDetailDbRow[]
  const courses: PersonCourseRow[] = rawEnrollments
    .filter((e) => Boolean(e.course))
    .map((enr) => {
      const c = enr.course!
      const lessonIds: string[] = []
      for (const mod of c.modules || []) {
        for (const les of mod.lessons || []) {
          lessonIds.push(les.id)
          lessonInfoMap.set(les.id, { title: les.title, courseTitle: c.title })
        }
      }
      const totalLessons = lessonIds.length
      let completedInCourse = 0
      let latestLessonProgress: string | null = null
      for (const lId of lessonIds) {
        if (completedLessonIds.has(lId)) completedInCourse += 1
        latestLessonProgress = maxIsoDate(latestLessonProgress, progressByLesson.get(lId))
      }

      const progressPct =
        enr.status === 'completed'
          ? 100
          : totalLessons > 0
            ? Math.round((completedInCourse / totalLessons) * 100)
            : 0

      const enrollmentStatus: PersonCourseRow['enrollmentStatus'] =
        enr.status === 'cancelled' || enr.status === 'dropped'
          ? 'cancelled'
          : enr.status === 'completed' || (totalLessons > 0 && progressPct === 100)
            ? 'completed'
            : 'in_progress'

      const lastUpdated = maxIsoDate(latestLessonProgress, enr.completed_at, enr.enrolled_at, c.updated_at)

      return {
        id: c.id,
        title: c.title,
        slug: c.slug,
        short_description: c.short_description ?? null,
        category: c.category ?? null,
        status: c.status || 'published',
        image_url: c.image_url ?? null,
        created_at: enr.enrolled_at,
        updated_at: lastUpdated,
        enrollmentsCount: 0,
        progressPct,
        enrollmentStatus,
      }
    })

  const enrolledCourseIds = new Set(courses.map((c) => c.id))
  const availableCourses: AvailableCourseOption[] = ((availableCoursesRes.data || []) as AvailableCourseOption[])
    .filter((c) => !enrolledCourseIds.has(c.id))

  const rawLogs: ActivityLogRow[] = activityRes.error ? [] : ((activityRes.data || []) as ActivityLogRow[])
  const derivedLogs: ActivityLogRow[] = []

  if (rawLogs.length === 0) {
    if (coreUser?.last_active_at) {
      derivedLogs.push({
        id: `access-${userId}`,
        action: 'Último acceso registrado',
        entity_type: 'session',
        entity_id: null,
        metadata: { detail: 'Sesión activa en la plataforma' },
        created_at: coreUser.last_active_at,
      })
    }
    for (const c of courses) {
      if (c.created_at) {
        derivedLogs.push({
          id: `enroll-${c.id}`,
          action: 'Inscripción en curso',
          entity_type: 'enrollment',
          entity_id: c.id,
          metadata: { detail: `Curso: ${c.title}` },
          created_at: c.created_at,
        })
      }
      if (c.updated_at && c.updated_at !== c.created_at) {
        derivedLogs.push({
          id: `progress-${c.id}`,
          action: c.enrollmentStatus === 'completed' ? 'Completó curso' : 'Avance en curso',
          entity_type: 'course',
          entity_id: c.id,
          metadata: { detail: `Curso: ${c.title} (${c.progressPct}%)` },
          created_at: c.updated_at,
        })
      }
    }
    for (const p of (progressRes.data || []).slice(0, 10)) {
      const ts = p.completed_at || p.updated_at
      if (ts && p.completed) {
        derivedLogs.push({
          id: `lesson-${p.lesson_id}-${ts}`,
          action: 'Completó lección',
          entity_type: 'lesson',
          entity_id: p.lesson_id,
          metadata: { detail: 'Lección marcada como completada' },
          created_at: ts,
        })
      }
    }
    derivedLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  const latestLessonInfo = latestProgressLessonId ? lessonInfoMap.get(latestProgressLessonId) : undefined
  const lastLessonTitle = latestLessonInfo?.title || null
  const lastCourseTitle = latestLessonInfo?.courseTitle || courses[0]?.title || null

  const subscriptions: StudentSubscriptionRow[] = subsRes.error
    ? []
    : ((subsRes.data || []) as unknown as StudentSubscriptionRow[])
  const payments: StudentPaymentRow[] = paymentsRes.error
    ? []
    : ((paymentsRes.data || []) as unknown as StudentPaymentRow[])

  return {
    id: userId,
    full_name: coreUser?.full_name || acadProfile?.full_name || null,
    last_name: coreUser?.last_name || null,
    email: coreUser?.email || acadProfile?.email || null,
    avatar_url: coreUser?.avatar_url || acadProfile?.avatar_url || null,
    phone: coreUser?.phone || null,
    bio: acadProfile?.bio || null,
    membershipRole,
    isAdminAccount,
    membershipStatus,
    lastActiveAt: coreUser?.last_active_at || null,
    created_at: membershipRes.data?.created_at || coreUser?.created_at || acadProfile?.created_at || null,
    updated_at: acadProfile?.updated_at || null,
    courses,
    availableCourses,
    permissions,
    activityLogs: rawLogs.length > 0 ? rawLogs : derivedLogs,
    subscriptions,
    payments,
    lastLessonTitle,
    lastCourseTitle,
  }
}

export function PersonDetailView({ mode = 'teacher' }: { mode?: PersonDetailMode }) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { tenant, tenantId } = useTenant()
  const isStudent = mode === 'student'

  const [activeTab, setActiveTab] = useState<ProfileTab>('info')
  const [teacherCourseStatus, setTeacherCourseStatus] = useState<TeacherCourseStatusFilter>('all')
  const [studentCourseStatus, setStudentCourseStatus] = useState<StudentCourseStatusFilter>('all')
  const [courseSearch, setCourseSearch] = useState('')
  const [courseCategory, setCourseCategory] = useState('all')
  const [activityPeriod, setActivityPeriod] = useState('30d')
  const [activityAction, setActivityAction] = useState('all')
  const [activityCourse, setActivityCourse] = useState('all')

  const [resetting, setResetting] = useState(false)
  const [togglingStatus, setTogglingStatus] = useState(false)
  const [savingPerm, setSavingPerm] = useState<string | null>(null)
  const [localPermissions, setLocalPermissions] = useState<Record<string, boolean>>({})
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [creds, setCreds] = useState<{ label: string; email?: string | null; password: string } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)
  const [isEditingInfo, setIsEditingInfo] = useState(false)
  const [savingInfo, setSavingInfo] = useState(false)
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    bio: '',
  })
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [confirmAction, setConfirmAction] = useState<'reset_password' | 'toggle_status' | null>(null)

  const [showEnrollModal, setShowEnrollModal] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [enrolling, setEnrolling] = useState(false)

  const { data: person, loading, error, refetch } = useData(
    () => loadPersonDetail(id, tenantId, mode),
    [id, tenantId, mode]
  )

  useEffect(() => {
    if (person?.permissions) {
      setLocalPermissions(person.permissions)
    }
  }, [person?.permissions])

  useEffect(() => {
    if (person) {
      const { firstName: f, lastName: l } = splitName(person.full_name)
      setEditForm({
        firstName: f === '—' ? '' : f,
        lastName: l === '—' ? '' : l,
        phone: person.phone || '',
        bio: person.bio || '',
      })
    }
  }, [person])

  const courseStats = useMemo(() => {
    const list = person?.courses || []
    let published = 0
    let draft = 0
    let archived = 0
    let inProgress = 0
    let completed = 0
    let cancelled = 0
    let sumPct = 0

    for (const c of list) {
      if (c.status === 'published') published += 1
      else if (c.status === 'archived') archived += 1
      else draft += 1

      if (c.enrollmentStatus === 'completed') completed += 1
      else if (c.enrollmentStatus === 'cancelled') cancelled += 1
      else inProgress += 1

      sumPct += c.progressPct
    }

    const avgProgressPct = list.length ? Math.round(sumPct / list.length) : 0
    return { total: list.length, published, draft, archived, inProgress, completed, cancelled, avgProgressPct }
  }, [person?.courses])

  const categoryOptions = useMemo(() => {
    const set = new Set<string>()
    for (const c of person?.courses || []) {
      if (c.category) set.add(c.category)
    }
    return [
      { value: 'all', label: 'Todas las categorías' },
      ...[...set].sort().map((cat) => ({ value: cat, label: cat })),
    ]
  }, [person?.courses])

  const filteredCourses = useMemo(() => {
    const q = courseSearch.toLowerCase().trim()
    return (person?.courses || []).filter((c) => {
      if (isStudent) {
        if (studentCourseStatus !== 'all' && c.enrollmentStatus !== studentCourseStatus) return false
      } else {
        if (teacherCourseStatus === 'published' && c.status !== 'published') return false
        if (teacherCourseStatus === 'archived' && c.status !== 'archived') return false
        if (teacherCourseStatus === 'draft' && (c.status === 'published' || c.status === 'archived')) return false
      }
      if (courseCategory !== 'all' && c.category !== courseCategory) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        (c.short_description || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
      )
    })
  }, [person?.courses, isStudent, studentCourseStatus, teacherCourseStatus, courseCategory, courseSearch])

  const filteredActivity = useMemo(() => {
    const logs = person?.activityLogs || []
    const now = Date.now()
    const cutoff =
      activityPeriod === '7d'
        ? now - 7 * 86400_000
        : activityPeriod === '30d'
          ? now - 30 * 86400_000
          : 0

    return logs.filter((log) => {
      if (cutoff && new Date(log.created_at).getTime() < cutoff) return false
      if (activityAction !== 'all') {
        const cls = classifyActivity(log.action, log.entity_type).category
        if (cls !== activityAction) return false
      }
      if (activityCourse !== 'all' && log.entity_id !== activityCourse) return false
      return true
    })
  }, [person?.activityLogs, activityPeriod, activityAction, activityCourse])

  const activityCounts = useMemo(() => {
    let accesses = 0
    let updates = 0
    let management = 0
    let configs = 0
    for (const log of person?.activityLogs || []) {
      const cat = classifyActivity(log.action, log.entity_type).category
      if (cat === 'Acceso') accesses += 1
      else if (cat === 'Alumnos') management += 1
      else if (cat === 'Configuración') configs += 1
      else updates += 1
    }
    return { accesses, updates, management, configs }
  }, [person?.activityLogs])

  const handleCopyCredentials = async (c: { label: string; email?: string | null; password: string }) => {
    const loginUrl = `${window.location.origin}/login?redirect=/academy/app/panel`
    const message = [
      `Hola ${c.label},`,
      '',
      'Se han generado tus credenciales provisionales para ingresar a Qaway Academy:',
      ...(c.email ? [`• Usuario / Correo: ${c.email}`] : []),
      `• Contraseña temporal: ${c.password}`,
      `• Enlace de acceso: ${loginUrl}`,
      '',
      'Por seguridad, al ingresar se te pedirá cambiar tu contraseña.',
    ].join('\n')
    await navigator.clipboard?.writeText(message)
    setCopiedCreds(true)
    window.setTimeout(() => setCopiedCreds(false), 2500)
  }

  function showFeedback(type: 'success' | 'error', message: string) {
    setFeedback({ type, message })
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev))
    }, 4000)
  }

  async function executeResetPassword() {
    if (!person) return
    setResetting(true)
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('admin-provision-user', {
        body: { action: 'reset_password', user_id: person.id },
      })
      if (fnErr || data?.error) {
        showFeedback('error', 'No se pudo restablecer: ' + (data?.error || fnErr?.message))
        return
      }
      setCreds({
        label: person.full_name || person.id,
        email: person.email,
        password: data.provisional_password,
      })
    } catch (err) {
      showFeedback('error', 'No se pudo restablecer: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setResetting(false)
      setConfirmAction(null)
    }
  }

  async function executeToggleAccountStatus() {
    if (!person) return
    if (!tenantId) {
      showFeedback(
        'error',
        `Selecciona una organización activa para cambiar el estado del ${isStudent ? 'alumno' : 'docente'}.`
      )
      setConfirmAction(null)
      return
    }
    const nextStatus = person.membershipStatus === 'active' ? 'suspended' : 'active'
    setTogglingStatus(true)
    try {
      const { error: updErr } = await supabase
        .from('core_tenant_memberships')
        .update({ status: nextStatus })
        .eq('user_id', person.id)
        .eq('tenant_id', tenantId)
      if (updErr) throw updErr
      await refetch()
      showFeedback(
        'success',
        nextStatus === 'suspended'
          ? `Acceso del ${isStudent ? 'alumno' : 'docente'} deshabilitado.`
          : `Acceso del ${isStudent ? 'alumno' : 'docente'} habilitado.`
      )
    } catch (err) {
      showFeedback('error', 'No se pudo actualizar el estado: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setTogglingStatus(false)
      setConfirmAction(null)
    }
  }

  async function handleSaveInfo() {
    if (!person) return
    const nextFullName = `${editForm.firstName.trim()} ${editForm.lastName.trim()}`.trim()
    if (!nextFullName) {
      showFeedback('error', `El nombre del ${isStudent ? 'alumno' : 'docente'} no puede quedar vacío.`)
      return
    }
    setSavingInfo(true)
    try {
      const [userUpd, acadUpd] = await Promise.all([
        supabase
          .from('core_users')
          .update({
            full_name: nextFullName,
            phone: editForm.phone.trim() || null,
          })
          .eq('id', person.id),
        supabase
          .from('acad_profiles')
          .update({
            full_name: nextFullName,
            bio: editForm.bio.trim() || null,
          })
          .eq('id', person.id),
      ])
      if (userUpd.error) throw userUpd.error
      if (acadUpd.error) throw acadUpd.error
      setIsEditingInfo(false)
      await refetch()
      showFeedback('success', 'Datos personales guardados correctamente.')
    } catch (err) {
      showFeedback('error', 'No se pudo guardar: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSavingInfo(false)
    }
  }

  function handleCancelEditInfo() {
    if (person) {
      const { firstName: f, lastName: l } = splitName(person.full_name)
      setEditForm({
        firstName: f === '—' ? '' : f,
        lastName: l === '—' ? '' : l,
        phone: person.phone || '',
        bio: person.bio || '',
      })
    }
    setIsEditingInfo(false)
  }

  async function handleTogglePermission(actionKey: string, currentValue: boolean) {
    if (!person) return
    const permRole = mapMembershipRoleToPermRole(person.membershipRole, mode)
    const nextValue = !currentValue
    setLocalPermissions((prev) => ({ ...prev, [actionKey]: nextValue }))
    setSavingPerm(actionKey)
    try {
      await updatePermission(permRole, actionKey, nextValue)
    } catch (err) {
      setLocalPermissions((prev) => ({ ...prev, [actionKey]: currentValue }))
      showFeedback('error', 'Error al actualizar permiso: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setSavingPerm(null)
    }
  }

  async function handleEnrollStudent() {
    if (!person || !selectedCourseId) return
    setEnrolling(true)
    try {
      await adminEnrollStudent(person.id, selectedCourseId)
      setShowEnrollModal(false)
      setSelectedCourseId('')
      await refetch()
      showFeedback('success', 'Curso asignado al alumno correctamente.')
    } catch (err) {
      showFeedback('error', 'No se pudo asignar el curso: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setEnrolling(false)
    }
  }

  const backRoute = isStudent ? academyRoutes.adminStudents() : academyRoutes.adminTeachers()
  const entityLabel = isStudent ? 'alumno' : 'docente'
  const entityPluralTitle = isStudent ? 'Alumnos' : 'Docentes'
  const profileTitle = isStudent ? 'Perfil del alumno' : 'Perfil del docente'

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error || !person) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(backRoute)}
          className="btn-ghost text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a {entityPluralTitle.toLowerCase()}
        </button>
        <div className="card p-10 text-center text-sm text-surface-500">
          No se encontró el perfil del {entityLabel} solicitado.
        </div>
      </div>
    )
  }

  const split = splitName(person.full_name)
  const firstName = person.last_name
    ? (person.full_name || '').replace(new RegExp(`\\s*${person.last_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '').trim() || split.firstName
    : split.firstName
  const lastName = person.last_name || split.lastName
  const roleLabel = person.isAdminAccount
    ? isStudent
      ? 'Administrador · Alumno'
      : 'Administrador · Docente'
    : getRoleLabel(person.membershipRole, mode)
  const isActive = person.membershipStatus === 'active'
  const latestAccess =
    person.activityLogs[0]?.created_at ||
    person.lastActiveAt ||
    person.updated_at ||
    person.created_at
  const activePermissionsList = PERMISSION_ITEMS.filter((p) => Boolean(localPermissions[p.key]))

  const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 content-meta">
        <button
          type="button"
          onClick={() => navigate(backRoute)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-surface-900"
          aria-label={`Volver a ${entityPluralTitle.toLowerCase()}`}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Link to={academyRoutes.adminDashboard()} className="hover:text-surface-900">
          Administración
        </Link>
        <span>/</span>
        <Link to={backRoute} className="hover:text-surface-900">
          {entityPluralTitle}
        </Link>
        <span>/</span>
        <span className="font-semibold text-surface-900">{profileTitle}</span>
      </div>

      {/* Título principal */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          {isStudent ? <Users className="h-6 w-6" /> : <GraduationCap className="h-6 w-6" />}
        </div>
        <div>
          <h1 className="section-title">{profileTitle}</h1>
          <p className="section-subtitle">
            {isStudent
              ? 'Gestiona la información, cursos, planes y accesos del alumno.'
              : `Gestiona la información, cursos, permisos y accesos del ${entityLabel}.`}
          </p>
        </div>
      </div>

      {/* Banner de feedback inline */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <span className="content-list-item font-medium text-current">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="btn-ghost px-2 py-1"
            aria-label="Cerrar aviso"
          >
            ×
          </button>
        </div>
      )}

      {/* Banner de credenciales provisionales */}
      {creds && (
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold uppercase tracking-wider text-emerald-700">
              Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-surface-900">
              {creds.label} · {creds.password}
            </p>
            <p className="mt-0.5 content-meta">
              Entrégalas por un canal distinto al correo y pide que la cambien al ingresar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCredentials(creds)}
              className="btn-secondary text-[13px]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
            </button>
            <button
              type="button"
              onClick={() => setCreds(null)}
              className="btn-ghost text-[13px]"
              aria-label="Cerrar credenciales"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Tarjeta resumen superior */}
      <div className="card p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-2xl font-bold text-primary-700">
              {person.avatar_url ? (
                <img
                  src={person.avatar_url}
                  alt={person.full_name || entityPluralTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                (person.full_name || person.email || '?').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-surface-900 truncate">
                {person.full_name || 'Sin nombre'}
              </h2>
              <p className="text-sm text-surface-500 truncate">{person.email || 'Sin correo'}</p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {person.isAdminAccount && (
                  <span className="badge-danger gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Administrador
                  </span>
                )}
                <span className="badge-primary gap-1.5">
                  {isStudent ? <Users className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}
                  {isStudent ? 'Alumno' : 'Docente'}
                </span>
                <span className={isActive ? 'badge-success gap-1.5' : 'badge-danger gap-1.5'}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-emerald-600' : 'bg-red-600'
                    }`}
                  />
                  {isActive ? 'Activo' : 'Suspendido'}
                </span>
              </div>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmAction('reset_password')}
              disabled={resetting}
              className="btn-secondary text-sm"
            >
              <KeyRound className="h-4 w-4 text-primary-600" />
              {resetting ? 'Restableciendo...' : 'Cambiar contraseña'}
            </button>
            {!person.isAdminAccount && (
              <button
                type="button"
                onClick={() => setConfirmAction('toggle_status')}
                disabled={togglingStatus}
                className="btn-secondary text-sm"
              >
                {isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {togglingStatus ? 'Actualizando...' : isActive ? 'Deshabilitar' : 'Habilitar'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowMoreMenu((v) => !v)}
              className="btn-secondary px-2.5"
              aria-label="Más opciones"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {showMoreMenu && (
              <div className="absolute right-0 top-11 z-20 w-48 card p-1.5 shadow-lg">
                {person.email && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(person.email || '')
                      setShowMoreMenu(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-surface-700 hover:bg-surface-100"
                  >
                    <Copy className="h-3.5 w-3.5 text-surface-400" />
                    Copiar correo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false)
                    navigate(backRoute)
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-surface-700 hover:bg-surface-100"
                >
                  <Users className="h-3.5 w-3.5 text-surface-400" />
                  Ver todos los {entityPluralTitle.toLowerCase()}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Pestañas */}
      <div className="border-b border-surface-200">
        <nav className="-mb-px flex flex-wrap gap-6" role="tablist" aria-label="Secciones del perfil">
          {(isStudent
            ? [
                { id: 'info' as ProfileTab, label: 'Información', icon: User },
                { id: 'courses' as ProfileTab, label: `Cursos (${courseStats.total})`, icon: Layers },
                { id: 'activity' as ProfileTab, label: 'Actividad', icon: Activity },
                { id: 'subscriptions' as ProfileTab, label: 'Planes y suscripciones', icon: CreditCard },
              ]
            : [
                { id: 'info' as ProfileTab, label: 'Información', icon: User },
                { id: 'courses' as ProfileTab, label: `Cursos (${courseStats.total})`, icon: Layers },
                { id: 'permissions' as ProfileTab, label: 'Permisos', icon: ShieldCheck },
                { id: 'activity' as ProfileTab, label: 'Actividad', icon: Activity },
              ]
          ).map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition-colors ${
                  active
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-surface-500 hover:border-surface-300 hover:text-surface-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* TAB 1: INFORMACIÓN */}
      {activeTab === 'info' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <User className="h-5 w-5 text-primary-600" />
                <h2 className="text-base font-bold text-surface-900">Datos personales</h2>
              </div>
              {person.isAdminAccount ? (
                <span className="badge-primary">Solo lectura (Admin)</span>
              ) : !isEditingInfo ? (
                <button
                  type="button"
                  onClick={() => setIsEditingInfo(true)}
                  className="btn-secondary"
                >
                  <Pencil className="h-4 w-4" />
                  Editar
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelEditInfo}
                    disabled={savingInfo}
                    className="btn-secondary"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveInfo}
                    disabled={savingInfo}
                    className="btn-primary"
                  >
                    <Save className="h-4 w-4" />
                    {savingInfo ? 'Guardando...' : 'Guardar'}
                  </button>
                </div>
              )}
            </div>

            {person.isAdminAccount && (
              <p className="content-meta">
                Esta cuenta tiene rol Administrador. Sus datos personales están bloqueados aquí y solo se modifican desde{' '}
                <Link to={academyRoutes.studentSettings()} className="font-semibold text-primary-600 hover:underline">
                  Configuración &gt; Perfil
                </Link>.
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Nombres</label>
                <input
                  type="text"
                  readOnly={!isEditingInfo}
                  disabled={!isEditingInfo}
                  value={isEditingInfo ? editForm.firstName : firstName}
                  onChange={(e) => setEditForm((f) => ({ ...f, firstName: e.target.value }))}
                  className={isEditingInfo ? 'input-field' : readOnlyFieldClass}
                />
              </div>
              <div>
                <label className="label-field">Apellidos</label>
                <input
                  type="text"
                  readOnly={!isEditingInfo}
                  disabled={!isEditingInfo}
                  value={isEditingInfo ? editForm.lastName : lastName}
                  onChange={(e) => setEditForm((f) => ({ ...f, lastName: e.target.value }))}
                  className={isEditingInfo ? 'input-field' : readOnlyFieldClass}
                />
              </div>
              <div>
                <label className="label-field">Teléfono</label>
                <input
                  type="text"
                  readOnly={!isEditingInfo}
                  disabled={!isEditingInfo}
                  value={isEditingInfo ? editForm.phone : person.phone || 'No registrado'}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="+51 999 888 777"
                  className={isEditingInfo ? 'input-field' : readOnlyFieldClass}
                />
              </div>
              <div>
                <label className="label-field">Organización (Tenant)</label>
                <div className={`${readOnlyFieldClass} flex items-center gap-2`}>
                  <Building2 className="h-4 w-4 shrink-0 text-surface-400" />
                  <span className="truncate">{tenant?.name || 'Qaway Lab (Global)'}</span>
                </div>
              </div>
              <div>
                <label className="label-field">Cargo</label>
                <input type="text" readOnly disabled value={roleLabel} className={readOnlyFieldClass} />
              </div>
              <div>
                <label className="label-field">Correo electrónico</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={person.email || '—'}
                  className={readOnlyFieldClass}
                />
              </div>
            </div>

            <div>
              <label className="label-field">Biografía</label>
              <textarea
                readOnly={!isEditingInfo}
                disabled={!isEditingInfo}
                rows={3}
                value={isEditingInfo ? editForm.bio : person.bio || 'Sin biografía registrada.'}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
                placeholder={`Describe brevemente el perfil del ${entityLabel}...`}
                className={`${isEditingInfo ? 'input-field' : readOnlyFieldClass} resize-none`}
              />
            </div>
          </div>

          <div className="space-y-4">
            {isStudent ? (
              <>
                <div
                  className={`card p-5 space-y-3 ${
                    isActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-red-600'}`}
                      />
                      <h3 className="card-title">Estado académico</h3>
                    </div>
                    <span className={isActive ? 'badge-success' : 'badge-danger'}>
                      {isActive ? 'Activo' : 'Suspendido'}
                    </span>
                  </div>
                  <p className="content-list-item leading-relaxed">
                    {isActive
                      ? 'El estudiante puede acceder a sus cursos y continuar su aprendizaje.'
                      : 'El acceso del alumno está deshabilitado temporalmente en esta organización.'}
                  </p>
                  <div className="flex items-center justify-between gap-2 border-t border-surface-200/80 pt-3 text-[13px]">
                    <span className="inline-flex items-center gap-2 text-surface-600">
                      <Calendar className="h-4 w-4 text-primary-600" />
                      Fecha de inscripción
                    </span>
                    <span className="font-semibold text-surface-900">{formatDate(person.created_at)}</span>
                  </div>
                </div>

                <div className="card p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary-600" />
                    <h3 className="card-title">Resumen de aprendizaje</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="flex items-center gap-2.5 rounded-xl border border-primary-100 bg-primary-50/60 px-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary-600 shadow-xs">
                        <Layers className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-surface-900 tabular-nums leading-tight">
                          {courseStats.total}
                        </p>
                        <p className="content-meta truncate">Cursos inscritos</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 shadow-xs">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-surface-900 tabular-nums leading-tight">
                          {courseStats.completed}
                        </p>
                        <p className="content-meta truncate">Completado</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-sky-100 bg-sky-50/60 px-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sky-600 shadow-xs">
                        <Play className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-surface-900 tabular-nums leading-tight">
                          {courseStats.inProgress}
                        </p>
                        <p className="content-meta truncate">En progreso</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-xl border border-violet-100 bg-violet-50/60 px-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600 shadow-xs">
                        <TrendingUp className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-extrabold text-surface-900 tabular-nums leading-tight">
                          {courseStats.avgProgressPct}%
                        </p>
                        <p className="content-meta truncate">Avance general</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card p-5 space-y-3">
                  <h3 className="card-title">Actividad reciente</h3>
                  <div className="space-y-2.5 text-[13px]">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                      <div className="min-w-0">
                        <span className="text-surface-500">Último acceso: </span>
                        <span className="font-semibold text-surface-900">{formatDateTime(latestAccess)}</span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Play className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                      <div className="min-w-0">
                        <span className="text-surface-500">Última lección: </span>
                        <span className="font-semibold text-surface-900">
                          {person.lastLessonTitle || 'Sin lecciones registradas'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                      <div className="min-w-0">
                        <span className="text-surface-500">Último curso: </span>
                        <span className="font-semibold text-surface-900">
                          {person.lastCourseTitle || 'Sin cursos registrados'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div
                  className={`card p-5 space-y-2 ${
                    isActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-5 w-5 ${isActive ? 'text-emerald-600' : 'text-red-600'}`}
                      />
                      <h3 className="card-title">Estado de la cuenta</h3>
                    </div>
                    <span className={isActive ? 'badge-success' : 'badge-danger'}>
                      {isActive ? 'Activo' : 'Suspendido'}
                    </span>
                  </div>
                  <p className="content-list-item leading-relaxed">
                    {isActive
                      ? 'El docente puede acceder a la plataforma, crear y gestionar sus cursos.'
                      : `El acceso del ${entityLabel} está deshabilitado temporalmente en esta organización.`}
                  </p>
                </div>

                <div className="card p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary-600" />
                    <h3 className="card-title">Permisos asignados</h3>
                  </div>
                  {activePermissionsList.length === 0 ? (
                    <p className="content-meta">Sin permisos activos configurados.</p>
                  ) : (
                    <ul className="space-y-2.5">
                      {activePermissionsList.map((perm) => (
                        <li key={perm.key} className="content-list-item flex items-center gap-2.5">
                          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{perm.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="card p-5 grid grid-cols-2 gap-4">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                    <div>
                      <p className="content-meta font-semibold uppercase tracking-wider">
                        Miembro desde
                      </p>
                      <p className="mt-0.5 text-[13px] font-semibold text-surface-900">
                        {formatDate(person.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <LogIn className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                    <div>
                      <p className="content-meta font-semibold uppercase tracking-wider">
                        Último acceso
                      </p>
                      <p className="mt-0.5 text-[13px] font-semibold text-surface-900">
                        {formatDateTime(latestAccess)}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CURSOS */}
      {activeTab === 'courses' && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">
                  {isStudent ? 'Cursos del alumno' : 'Cursos del docente'}
                </h2>
                <p className="card-subtitle">
                  {isStudent
                    ? 'Cursos en los que está inscrito y su progreso actual.'
                    : 'Cursos que crea, gestiona o imparte.'}
                </p>
              </div>
            </div>
            {isStudent ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCourseId(person.availableCourses[0]?.id || '')
                  setShowEnrollModal(true)
                }}
                className="btn-primary text-sm self-start sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                Asignar curso
              </button>
            ) : (
              <Link to={academyRoutes.adminCourseNew()} className="btn-primary text-sm self-start sm:self-auto">
                <Plus className="h-4 w-4" />
                Asignar curso
              </Link>
            )}
          </div>

          {/* 4 KPIs */}
          {isStudent ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.total}</p>
                  <p className="content-meta font-medium">Cursos inscritos</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Play className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.inProgress}</p>
                  <p className="content-meta font-medium">En progreso</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.completed}</p>
                  <p className="content-meta font-medium">Completados</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.avgProgressPct}%</p>
                  <p className="content-meta font-medium">Progreso promedio</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.total}</p>
                  <p className="content-meta font-medium">Cursos asignados</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Play className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.published}</p>
                  <p className="content-meta font-medium">Publicado</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Pencil className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.draft}</p>
                  <p className="content-meta font-medium">En borrador</p>
                </div>
              </div>
              <div className="card-soft p-4 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-200 text-surface-600">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.archived}</p>
                  <p className="content-meta font-medium">Archivado</p>
                </div>
              </div>
            </div>
          )}

          {/* Filtros */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="tablist">
              {(isStudent
                ? [
                    { id: 'all' as StudentCourseStatusFilter, label: 'Todos', count: courseStats.total },
                    { id: 'in_progress' as StudentCourseStatusFilter, label: 'En progreso', count: courseStats.inProgress },
                    { id: 'completed' as StudentCourseStatusFilter, label: 'Completados', count: courseStats.completed },
                    { id: 'cancelled' as StudentCourseStatusFilter, label: 'Cancelados', count: courseStats.cancelled },
                  ]
                : [
                    { id: 'all' as TeacherCourseStatusFilter, label: 'Todos', count: courseStats.total },
                    { id: 'published' as TeacherCourseStatusFilter, label: 'Publicado', count: courseStats.published },
                    { id: 'draft' as TeacherCourseStatusFilter, label: 'Borrador', count: courseStats.draft },
                    { id: 'archived' as TeacherCourseStatusFilter, label: 'Archivado', count: courseStats.archived },
                  ]
              ).map((pill) => {
                const active = isStudent
                  ? studentCourseStatus === pill.id
                  : teacherCourseStatus === pill.id
                return (
                  <button
                    key={pill.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (isStudent) {
                        setStudentCourseStatus(pill.id as StudentCourseStatusFilter)
                      } else {
                        setTeacherCourseStatus(pill.id as TeacherCourseStatusFilter)
                      }
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-primary-600 text-white'
                        : 'border border-surface-200 bg-white text-surface-600 hover:bg-surface-100 hover:text-surface-900'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className="tabular-nums">({pill.count})</span>
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                <input
                  type="text"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Buscar curso..."
                  className="h-[38px] w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
                />
              </div>
              <div className="w-44 shrink-0">
                <AcademySelect
                  ariaLabel="Categoría"
                  value={courseCategory}
                  onChange={setCourseCategory}
                  options={categoryOptions}
                />
              </div>
            </div>
          </div>

          {/* Tabla de cursos */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50 uppercase tracking-wider">
                  <th className="py-3 pl-3 pr-2">Curso</th>
                  <th className="py-3 px-2.5">Categoría</th>
                  <th className="py-3 px-2.5">Estado</th>
                  <th className="py-3 px-2.5">{isStudent ? 'Progreso' : 'Alumnos'}</th>
                  <th className="py-3 px-2.5">Última actualización</th>
                  <th className="py-3 pl-2 pr-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-surface-500">
                      No hay cursos que coincidan con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  filteredCourses.map((c) => (
                    <tr key={c.id} className="bg-white transition-colors hover:bg-surface-100/60">
                      <td className="py-3 pl-3 pr-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-50 text-primary-600">
                            {c.image_url ? (
                              <img
                                src={c.image_url}
                                alt={c.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <BookOpen className="h-4 w-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="content-item-title truncate max-w-[240px]">{c.title}</p>
                            <p className="content-meta truncate max-w-[240px]">
                              {c.short_description || 'Sin descripción'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <span className="badge bg-surface-100 text-surface-700 gap-1">
                          <Tag className="h-3 w-3 text-surface-400" />
                          {c.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        {isStudent ? (
                          <span
                            className={
                              c.enrollmentStatus === 'completed'
                                ? 'badge-success'
                                : c.enrollmentStatus === 'cancelled'
                                  ? 'badge-danger'
                                  : 'badge-primary'
                            }
                          >
                            {c.enrollmentStatus === 'completed'
                              ? 'Completado'
                              : c.enrollmentStatus === 'cancelled'
                                ? 'Cancelado'
                                : 'En progreso'}
                          </span>
                        ) : (
                          <span
                            className={
                              c.status === 'published'
                                ? 'badge-success'
                                : c.status === 'archived'
                                  ? 'badge bg-surface-200 text-surface-700'
                                  : 'badge-primary'
                            }
                          >
                            {c.status === 'published'
                              ? 'Publicado'
                              : c.status === 'archived'
                                ? 'Archivado'
                                : 'Borrador'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2.5 font-medium text-surface-700 tabular-nums whitespace-nowrap">
                        {isStudent ? (
                          <div className="flex items-center gap-2.5 min-w-[130px] max-w-[170px]">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-100">
                              <div
                                className="h-full rounded-full bg-primary-600 transition-all duration-300"
                                style={{ width: `${c.progressPct}%` }}
                              />
                            </div>
                            <span className="tabular-nums w-9 text-right">{c.progressPct}%</span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-surface-400" />
                            {c.enrollmentsCount}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-surface-500">
                          <Calendar className="h-3.5 w-3.5 text-surface-400" />
                          {formatDateTime(c.updated_at)}
                        </span>
                      </td>
                      <td className="py-3 pl-2 pr-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={academyRoutes.courseDetail(c.slug)}
                            title="Ver curso"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {!isStudent && (
                            <Link
                              to={academyRoutes.adminCourseEdit(c.slug)}
                              title="Editar curso"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3 (DOCENTE): PERMISOS */}
      {!isStudent && activeTab === 'permissions' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">
                  Permisos del {entityLabel}
                </h2>
                <p className="card-subtitle">
                  Define a qué puede acceder y qué acciones puede realizar en la plataforma.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 max-w-md">
              <label className="label-field">Rol principal</label>
              <div className={`${readOnlyFieldClass} flex items-center gap-2 font-medium`}>
                {isStudent ? (
                  <Users className="h-4 w-4 text-primary-600 shrink-0" />
                ) : (
                  <GraduationCap className="h-4 w-4 text-primary-600 shrink-0" />
                )}
                <span>{roleLabel}</span>
              </div>
              <p className="content-meta">
                {isStudent
                  ? 'Rol base de aprendizaje con acceso a sus cursos inscritos. La asignación de roles se gestiona desde Usuarios.'
                  : 'Rol base con permisos de enseñanza y gestión de cursos. La asignación de roles de usuario se gestiona desde Usuarios y Roles.'}
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-surface-900">Permisos específicos del rol ({roleLabel})</h3>
                <span className="badge-primary">Alcance global por rol</span>
              </div>
              <div className="divide-y divide-surface-100 rounded-xl border border-surface-200">
                {PERMISSION_ITEMS.map((item) => {
                  const Icon = item.icon
                  const enabled = Boolean(localPermissions[item.key])
                  const isSaving = savingPerm === item.key
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-surface-900">{item.label}</p>
                          <p className="content-meta truncate">{item.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        disabled={isSaving || person.isAdminAccount}
                        onClick={() => handleTogglePermission(item.key, enabled)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          enabled ? 'bg-primary-600' : 'bg-surface-300'
                        } ${isSaving || person.isAdminAccount ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <h3 className="card-title">Resumen de acceso</h3>
              </div>
              <div className="divide-y divide-surface-100 text-[13px]">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Rol:</span>
                  <span className="badge-primary">{roleLabel}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Estado:</span>
                  <span className={isActive ? 'badge-success' : 'badge-danger'}>
                    {isActive ? 'Activo' : 'Suspendido'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Alcance:</span>
                  <span className="font-semibold text-surface-800">
                    {isStudent ? 'Sus cursos inscritos' : 'Sus cursos asignados'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Última actualización:</span>
                  <span className="font-semibold text-surface-800">
                    {formatDateTime(person.updated_at || person.created_at)}
                  </span>
                </div>
              </div>
            </div>

            <div className="card-soft p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-primary-600" />
                <h3 className="card-title">Sobre los permisos</h3>
              </div>
              <ul className="space-y-2 text-[13px] text-surface-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary-600" />
                  <span>El rol principal asignado al {entityLabel} es individual en esta organización.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary-600" />
                  <span>Los interruptores modifican los permisos globales del rol ({roleLabel}) en toda la plataforma.</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary-600" />
                  <span>Los cambios se aplican de inmediato sin recargar la página.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4 (ALUMNO): PLANES Y SUSCRIPCIONES */}
      {isStudent && activeTab === 'subscriptions' && (() => {
        const latestSub = person.subscriptions[0] || null
        const hasSubs = person.subscriptions.length > 0
        const hasPayments = person.payments.length > 0
        const subMeta = latestSub ? getSubscriptionStatusMeta(latestSub.status) : null

        return (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Columna izquierda: Plan actual */}
            <div className="lg:col-span-7 space-y-4">
              {latestSub ? (
                <div className="card p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                        <CreditCard className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="content-meta font-semibold uppercase tracking-wider">Plan actual</p>
                        <h2 className="text-lg font-bold text-surface-900">
                          {latestSub.plan?.name || 'Plan suscrito'}
                        </h2>
                      </div>
                    </div>
                    {subMeta && <span className={subMeta.badge}>{subMeta.label}</span>}
                  </div>

                  {latestSub.plan?.description && (
                    <p className="content-list-item leading-relaxed">{latestSub.plan.description}</p>
                  )}

                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="card-soft p-3.5">
                      <p className="content-meta">Inicio</p>
                      <p className="mt-1 text-[13px] font-semibold text-surface-900">
                        {formatDate(latestSub.current_period_start || latestSub.created_at)}
                      </p>
                    </div>
                    <div className="card-soft p-3.5">
                      <p className="content-meta">Vencimiento</p>
                      <p className="mt-1 text-[13px] font-semibold text-surface-900">
                        {formatDate(latestSub.current_period_end)}
                      </p>
                    </div>
                    <div className="card-soft p-3.5">
                      <p className="content-meta">Frecuencia</p>
                      <p className="mt-1 text-[13px] font-semibold text-surface-900">
                        {formatFrequency(
                          latestSub.plan?.frequency ?? null,
                          latestSub.plan?.frequency_type ?? null
                        )}
                      </p>
                      <p className="content-meta mt-0.5 tabular-nums">
                        {formatCurrency(
                          latestSub.plan?.price ?? null,
                          latestSub.plan?.currency ?? null
                        )}
                      </p>
                    </div>
                    <div className="card-soft p-3.5">
                      <p className="content-meta">Estado</p>
                      <p className="mt-1 text-[13px] font-semibold text-surface-900">
                        {subMeta?.label || '—'}
                      </p>
                    </div>
                  </div>

                  <div className="card-soft p-4 space-y-1.5">
                    <p className="text-[13px] font-semibold text-surface-900">Alcance del plan</p>
                    <p className="content-list-item">
                      {latestSub.plan?.is_all_courses
                        ? 'Acceso completo a todos los cursos publicados de la academia.'
                        : latestSub.plan?.description ||
                          'Acceso conforme a las condiciones del plan contratado.'}
                    </p>
                  </div>
                </div>
              ) : hasPayments ? (
                <div className="card p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="content-meta font-semibold uppercase tracking-wider">Plan actual</p>
                      <h2 className="text-base font-bold text-surface-900">
                        Acceso por compra de cursos individuales
                      </h2>
                    </div>
                  </div>
                  <p className="content-list-item">
                    El alumno no tiene una suscripción activa, pero registra {person.payments.length}{' '}
                    {person.payments.length === 1 ? 'pago' : 'pagos'} por cursos individuales.
                  </p>
                </div>
              ) : (
                <div className="card p-6 text-center space-y-2.5">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-surface-100 text-surface-400">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-bold text-surface-900">
                    Sin suscripción ni pagos registrados
                  </h2>
                  <p className="content-meta">
                    {person.courses.length > 0
                      ? 'Acceso mediante cursos gratuitos o asignación manual'
                      : 'Este alumno aún no tiene planes ni pagos registrados'}
                  </p>
                </div>
              )}
            </div>

            {/* Columna derecha: Historial + Información */}
            <div className="lg:col-span-5 space-y-4">
              <div className="card overflow-hidden">
                <div className="border-b border-surface-200 px-5 py-4">
                  <h3 className="card-title">Historial de suscripciones y pagos</h3>
                </div>
                {!hasSubs && !hasPayments ? (
                  <div className="p-6 text-center content-meta">
                    No hay suscripciones ni pagos registrados para este alumno.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-surface-200 uppercase tracking-wider">
                          <th className="py-3 pl-4 pr-2">
                            {hasSubs && !hasPayments ? 'Plan' : !hasSubs && hasPayments ? 'Curso' : 'Concepto'}
                          </th>
                          <th className="py-3 px-2.5">
                            {hasSubs && !hasPayments
                              ? 'Periodo'
                              : !hasSubs && hasPayments
                                ? 'Monto / Fecha'
                                : 'Detalle'}
                          </th>
                          <th className="py-3 pl-2 pr-4 text-right">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-surface-100">
                        {person.subscriptions.map((sub) => {
                          const meta = getSubscriptionStatusMeta(sub.status)
                          return (
                            <tr key={`sub-${sub.id}`} className="bg-white hover:bg-surface-100/60">
                              <td className="py-3 pl-4 pr-2">
                                <p className="content-item-title truncate max-w-[180px]">
                                  {sub.plan?.name || 'Suscripción'}
                                </p>
                              </td>
                              <td className="py-3 px-2.5 whitespace-nowrap">
                                {formatDate(sub.current_period_start || sub.created_at)} –{' '}
                                {formatDate(sub.current_period_end)}
                              </td>
                              <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                                <span className={meta.badge}>{meta.label}</span>
                              </td>
                            </tr>
                          )
                        })}
                        {person.payments.map((pay) => {
                          const meta = getPaymentStatusMeta(pay.status)
                          return (
                            <tr key={`pay-${pay.id}`} className="bg-white hover:bg-surface-100/60">
                              <td className="py-3 pl-4 pr-2">
                                <p className="content-item-title truncate max-w-[180px]">
                                  {pay.course?.title || 'Pago de curso'}
                                </p>
                              </td>
                              <td className="py-3 px-2.5 whitespace-nowrap tabular-nums">
                                <span>{formatCurrency(pay.amount, pay.currency)}</span>
                                <span className="block content-meta">{formatDate(pay.created_at)}</span>
                              </td>
                              <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                                <span className={meta.badge}>{meta.label}</span>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="card-soft p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-primary-600" />
                  <h3 className="card-title">Información</h3>
                </div>
                <p className="content-list-item leading-relaxed">
                  El plan de suscripción o las matrículas individuales determinan el acceso del alumno
                  a los cursos y recursos de la academia.
                </p>
              </div>
            </div>
          </div>
        )
      })()}

      {/* TAB 4: ACTIVIDAD */}
      {activeTab === 'activity' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">Actividad del {entityLabel}</h2>
                <p className="card-subtitle">
                  Registro de acciones y accesos realizados en la plataforma.
                </p>
              </div>
            </div>

            {/* 3 filtros */}
            <div className="grid gap-2.5 sm:grid-cols-3">
              <AcademySelect
                ariaLabel="Periodo"
                value={activityPeriod}
                onChange={setActivityPeriod}
                options={[
                  { value: '30d', label: 'Últimos 30 días' },
                  { value: '7d', label: 'Últimos 7 días' },
                  { value: 'all', label: 'Todo el historial' },
                ]}
              />
              <AcademySelect
                ariaLabel="Tipo de acción"
                value={activityAction}
                onChange={setActivityAction}
                options={[
                  { value: 'all', label: 'Todas las acciones' },
                  { value: 'Acceso', label: 'Accesos' },
                  { value: 'Contenido', label: 'Contenido' },
                  { value: 'Evaluación', label: 'Evaluación' },
                  { value: 'Alumnos', label: 'Alumnos' },
                  { value: 'Configuración', label: 'Configuración' },
                ]}
              />
              <AcademySelect
                ariaLabel="Curso"
                value={activityCourse}
                onChange={setActivityCourse}
                options={[
                  { value: 'all', label: 'Todos los cursos' },
                  ...person.courses.map((c) => ({ value: c.id, label: c.title })),
                ]}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-surface-200 bg-surface-50 uppercase tracking-wider">
                    <th className="py-3 pl-3 pr-2">Fecha y hora</th>
                    <th className="py-3 px-2.5">Actividad</th>
                    <th className="py-3 px-2.5">Detalle</th>
                    <th className="py-3 pl-2 pr-3 text-right">Categoría</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {filteredActivity.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-surface-500">
                        No hay registros de actividad para los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredActivity.map((log) => {
                      const cls = classifyActivity(log.action, log.entity_type)
                      const Icon = cls.icon
                      const metaDetail =
                        (log.metadata?.detail as string) ||
                        (log.metadata?.title as string) ||
                        (log.entity_type ? `Entidad: ${log.entity_type}` : 'Acción registrada')
                      return (
                        <tr key={log.id} className="bg-white hover:bg-surface-100/60">
                          <td className="py-3 pl-3 pr-2 text-surface-500 whitespace-nowrap">
                            {formatDateTime(log.created_at)}
                          </td>
                          <td className="py-3 px-2.5">
                            <div className="flex items-center gap-2">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                              <span className="font-semibold text-surface-900">
                                {log.action}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-2.5 text-surface-600">{metaDetail}</td>
                          <td className="py-3 pl-2 pr-3 text-right whitespace-nowrap">
                            <span className={cls.badge}>{cls.category}</span>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary-600" />
                <h3 className="card-title">Resumen de actividad</h3>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
                <div className="card-soft p-3 text-center">
                  <p className="text-lg font-extrabold text-surface-900 tabular-nums">
                    {activityCounts.accesses}
                  </p>
                  <p className="content-meta">Accesos</p>
                </div>
                <div className="card-soft p-3 text-center">
                  <p className="text-lg font-extrabold text-surface-900 tabular-nums">
                    {activityCounts.updates}
                  </p>
                  <p className="content-meta">Actualizaciones</p>
                </div>
                <div className="card-soft p-3 text-center">
                  <p className="text-lg font-extrabold text-surface-900 tabular-nums">
                    {activityCounts.management}
                  </p>
                  <p className="content-meta">Gestiones</p>
                </div>
                <div className="card-soft p-3 text-center">
                  <p className="text-lg font-extrabold text-surface-900 tabular-nums">
                    {activityCounts.configs}
                  </p>
                  <p className="content-meta">Configuraciones</p>
                </div>
              </div>
            </div>

            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary-600" />
                <h3 className="card-title">Último acceso</h3>
              </div>
              <div className="space-y-2 content-list-item">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary-600" />
                  <span>{formatDateTime(latestAccess)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-primary-600" />
                  <span>Organización: {tenant?.name || 'Qaway Lab'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Asignar Curso (solo modo alumno) */}
      {isStudent && showEnrollModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="acad-enroll-title"
        >
          <div className="card w-full max-w-md bg-white p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="acad-enroll-title" className="text-base font-bold text-surface-900">
                    Asignar curso a {person.full_name || 'alumno'}
                  </h3>
                  <p className="content-meta mt-0.5">
                    Selecciona el curso publicado para inscribir al alumno.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                disabled={enrolling}
                aria-label="Cerrar"
                className="rounded-lg p-1.5 text-surface-400 transition-colors hover:bg-surface-100 hover:text-surface-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {person.availableCourses.length === 0 ? (
              <div className="rounded-xl border border-surface-200 bg-surface-50 p-4 text-sm text-surface-600">
                No hay cursos publicados disponibles para asignar a este alumno.
              </div>
            ) : (
              <div>
                <label className="label-field">Curso</label>
                <AcademySelect
                  ariaLabel="Seleccionar curso"
                  value={selectedCourseId}
                  onChange={setSelectedCourseId}
                  options={person.availableCourses.map((c) => ({ value: c.id, label: c.title }))}
                />
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                disabled={enrolling}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleEnrollStudent}
                disabled={enrolling || !selectedCourseId || person.availableCourses.length === 0}
                className="btn-primary"
              >
                {enrolling ? 'Asignando...' : 'Asignar curso'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AcademyConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction === 'reset_password'
            ? 'Restablecer contraseña'
            : isActive
              ? `Deshabilitar ${entityLabel}`
              : `Habilitar ${entityLabel}`
        }
        message={
          confirmAction === 'reset_password'
            ? `¿Restablecer la contraseña de ${person.full_name || person.id}? Se generará una contraseña provisional y se cerrarán sus sesiones activas.`
            : `¿Deseas ${isActive ? 'deshabilitar' : 'habilitar'} el acceso de ${person.full_name || `este ${entityLabel}`}?`
        }
        confirmLabel={
          confirmAction === 'reset_password'
            ? 'Restablecer'
            : isActive
              ? 'Deshabilitar'
              : 'Habilitar'
        }
        variant={confirmAction === 'toggle_status' && isActive ? 'danger' : 'primary'}
        loading={resetting || togglingStatus}
        onConfirm={() => {
          if (confirmAction === 'reset_password') {
            void executeResetPassword()
          } else if (confirmAction === 'toggle_status') {
            void executeToggleAccountStatus()
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}

export default function TeacherDetail() {
  return <PersonDetailView mode="teacher" />
}

export function AdminStudentDetail() {
  return <PersonDetailView mode="student" />
}
