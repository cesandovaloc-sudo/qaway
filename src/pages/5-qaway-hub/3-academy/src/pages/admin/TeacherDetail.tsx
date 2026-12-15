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
  User,
  Users,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { useTenant } from '@/contexts/TenantContext'
import { supabase } from '@/lib/supabase'
import { academyRoutes } from '@/lib/routes'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import { getPermissionsForRole, updatePermission } from '@/lib/services/permissions'

type ProfileTab = 'info' | 'courses' | 'permissions' | 'activity'
type CourseStatusFilter = 'all' | 'published' | 'draft' | 'archived'

interface TeacherCourseRow {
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
}

interface ActivityLogRow {
  id: string
  action: string
  entity_type: string | null
  entity_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

interface TeacherDetailData {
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
  courses: TeacherCourseRow[]
  permissions: Record<string, boolean>
  activityLogs: ActivityLogRow[]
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

function mapMembershipRoleToPermRole(role: string): string {
  if (role === 'admin') return 'admin'
  if (role === 'support') return 'support'
  return 'teacher'
}

function getRoleLabel(role: string): string {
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

function classifyActivity(action: string, entityType: string | null) {
  const a = action.toLowerCase()
  const e = (entityType || '').toLowerCase()
  if (a.includes('login') || a.includes('session') || a.includes('acceso')) {
    return { category: 'Acceso', badge: 'badge-primary', icon: LogIn }
  }
  if (e.includes('quiz') || e.includes('task') || a.includes('evalua') || a.includes('calif')) {
    return { category: 'Evaluación', badge: 'badge-warning', icon: FileText }
  }
  if (e.includes('enrollment') || e.includes('student') || a.includes('matricul')) {
    return { category: 'Alumnos', badge: 'badge-success', icon: Users }
  }
  if (a.includes('config') || a.includes('setting') || a.includes('permission')) {
    return { category: 'Configuración', badge: 'badge', icon: Settings }
  }
  return { category: 'Contenido', badge: 'badge-primary', icon: Pencil }
}

async function loadTeacherDetail(
  userId: string | undefined,
  tenantId: string | null
): Promise<TeacherDetailData | null> {
  if (!userId) return null

  let coursesQuery = supabase
    .from('acad_courses')
    .select('id, title, slug, short_description, category, status, image_url, created_at, updated_at, enrollments:acad_enrollments(id)')
    .eq('instructor_id', userId)
    .order('updated_at', { ascending: false })

  coursesQuery = tenantId
    ? coursesQuery.eq('tenant_id', tenantId)
    : coursesQuery.is('tenant_id', null)

  const membershipPromise = tenantId
    ? supabase
        .from('core_tenant_memberships')
        .select('role, status, created_at')
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .maybeSingle()
    : Promise.resolve({ data: null, error: null })

  const [userRes, acadRes, membershipRes, coursesRes, activityRes] = await Promise.all([
    supabase
      .from('core_users')
      .select('id, full_name, last_name, email, avatar_url, phone, role, last_active_at, created_at')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('acad_profiles')
      .select('id, full_name, email, avatar_url, bio, role, created_at, updated_at')
      .eq('id', userId)
      .maybeSingle(),
    membershipPromise,
    coursesQuery,
    supabase
      .from('acad_activity_logs')
      .select('id, action, entity_type, entity_id, metadata, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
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
  const permRole = mapMembershipRoleToPermRole(membershipRole)

  const rawPermissions = await getPermissionsForRole(permRole).catch(() => ({} as Record<string, boolean>))
  const permissions: Record<string, boolean> = isAdminAccount
    ? Object.fromEntries(PERMISSION_ITEMS.map((item) => [item.key, true]))
    : rawPermissions

  const courses: TeacherCourseRow[] = (coursesRes.data || []).map((raw) => ({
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
  }))

  const rawLogs: ActivityLogRow[] = activityRes.error ? [] : (activityRes.data || []) as ActivityLogRow[]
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
          metadata: { detail: `Curso: ${c.title} (${c.status === 'published' ? 'Publicado' : c.status === 'archived' ? 'Archivado' : 'Borrador'})` },
          created_at: c.updated_at,
        })
      }
    }
    derivedLogs.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
  }

  const activityLogs = rawLogs.length > 0 ? rawLogs : derivedLogs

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
    permissions,
    activityLogs,
  }
}

export default function TeacherDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { tenant, tenantId } = useTenant()

  const [activeTab, setActiveTab] = useState<ProfileTab>('info')
  const [courseStatus, setCourseStatus] = useState<CourseStatusFilter>('all')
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

  const { data: teacher, loading, error, refetch } = useData(
    () => loadTeacherDetail(id, tenantId),
    [id, tenantId]
  )

  useEffect(() => {
    if (teacher?.permissions) {
      setLocalPermissions(teacher.permissions)
    }
  }, [teacher?.permissions])

  useEffect(() => {
    if (teacher) {
      const { firstName: f, lastName: l } = splitName(teacher.full_name)
      setEditForm({
        firstName: f === '—' ? '' : f,
        lastName: l === '—' ? '' : l,
        phone: teacher.phone || '',
        bio: teacher.bio || '',
      })
    }
  }, [teacher])

  const courseStats = useMemo(() => {
    const list = teacher?.courses || []
    let published = 0
    let draft = 0
    let archived = 0
    for (const c of list) {
      if (c.status === 'published') published += 1
      else if (c.status === 'archived') archived += 1
      else draft += 1
    }
    return { total: list.length, published, draft, archived }
  }, [teacher?.courses])

  const categoryOptions = useMemo(() => {
    const set = new Set<string>()
    for (const c of teacher?.courses || []) {
      if (c.category) set.add(c.category)
    }
    return [
      { value: 'all', label: 'Todas las categorías' },
      ...[...set].sort().map((cat) => ({ value: cat, label: cat })),
    ]
  }, [teacher?.courses])

  const filteredCourses = useMemo(() => {
    const q = courseSearch.toLowerCase().trim()
    const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

  return (teacher?.courses || []).filter((c) => {
      if (courseStatus === 'published' && c.status !== 'published') return false
      if (courseStatus === 'archived' && c.status !== 'archived') return false
      if (courseStatus === 'draft' && (c.status === 'published' || c.status === 'archived')) return false
      if (courseCategory !== 'all' && c.category !== courseCategory) return false
      if (!q) return true
      const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

  return (
        c.title.toLowerCase().includes(q) ||
        (c.short_description || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q)
      )
    })
  }, [teacher?.courses, courseStatus, courseCategory, courseSearch])

  const filteredActivity = useMemo(() => {
    const logs = teacher?.activityLogs || []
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
  }, [teacher?.activityLogs, activityPeriod, activityAction, activityCourse])

  const activityCounts = useMemo(() => {
    let accesses = 0
    let updates = 0
    let management = 0
    let configs = 0
    for (const log of teacher?.activityLogs || []) {
      const cat = classifyActivity(log.action, log.entity_type).category
      if (cat === 'Acceso') accesses += 1
      else if (cat === 'Alumnos') management += 1
      else if (cat === 'Configuración') configs += 1
      else updates += 1
    }
    return { accesses, updates, management, configs }
  }, [teacher?.activityLogs])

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
    if (!teacher) return
    setResetting(true)
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('admin-provision-user', {
        body: { action: 'reset_password', user_id: teacher.id },
      })
      if (fnErr || data?.error) {
        showFeedback('error', 'No se pudo restablecer: ' + (data?.error || fnErr?.message))
        return
      }
      setCreds({
        label: teacher.full_name || teacher.id,
        email: teacher.email,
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
    if (!teacher) return
    if (!tenantId) {
      showFeedback('error', 'Selecciona una organización activa para cambiar el estado del docente.')
      setConfirmAction(null)
      return
    }
    const nextStatus = teacher.membershipStatus === 'active' ? 'suspended' : 'active'
    setTogglingStatus(true)
    try {
      const { error: updErr } = await supabase
        .from('core_tenant_memberships')
        .update({ status: nextStatus })
        .eq('user_id', teacher.id)
        .eq('tenant_id', tenantId)
      if (updErr) throw updErr
      await refetch()
      showFeedback(
        'success',
        nextStatus === 'suspended' ? 'Acceso del docente deshabilitado.' : 'Acceso del docente habilitado.'
      )
    } catch (err) {
      showFeedback('error', 'No se pudo actualizar el estado: ' + (err instanceof Error ? err.message : String(err)))
    } finally {
      setTogglingStatus(false)
      setConfirmAction(null)
    }
  }

  async function handleSaveInfo() {
    if (!teacher) return
    const nextFullName = `${editForm.firstName.trim()} ${editForm.lastName.trim()}`.trim()
    if (!nextFullName) {
      showFeedback('error', 'El nombre del docente no puede quedar vacío.')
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
          .eq('id', teacher.id),
        supabase
          .from('acad_profiles')
          .update({
            full_name: nextFullName,
            bio: editForm.bio.trim() || null,
          })
          .eq('id', teacher.id),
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
    if (teacher) {
      const { firstName: f, lastName: l } = splitName(teacher.full_name)
      setEditForm({
        firstName: f === '—' ? '' : f,
        lastName: l === '—' ? '' : l,
        phone: teacher.phone || '',
        bio: teacher.bio || '',
      })
    }
    setIsEditingInfo(false)
  }

  async function handleTogglePermission(actionKey: string, currentValue: boolean) {
    if (!teacher) return
    const permRole = mapMembershipRoleToPermRole(teacher.membershipRole)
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error || !teacher) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => navigate(academyRoutes.adminTeachers())}
          className="btn-ghost text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a docentes
        </button>
        <div className="card p-10 text-center text-sm text-surface-500">
          No se encontró el perfil del docente solicitado.
        </div>
      </div>
    )
  }

  const split = splitName(teacher.full_name)
  const firstName = teacher.last_name
    ? (teacher.full_name || '').replace(new RegExp(`\\s*${teacher.last_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '').trim() || split.firstName
    : split.firstName
  const lastName = teacher.last_name || split.lastName
  const roleLabel = teacher.isAdminAccount ? 'Administrador · Docente' : getRoleLabel(teacher.membershipRole)
  const isActive = teacher.membershipStatus === 'active'
  const latestAccess =
    teacher.activityLogs[0]?.created_at ||
    teacher.lastActiveAt ||
    teacher.updated_at ||
    teacher.created_at
  const activePermissionsList = PERMISSION_ITEMS.filter((p) => Boolean(localPermissions[p.key]))

  const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-surface-500">
        <button
          type="button"
          onClick={() => navigate(academyRoutes.adminTeachers())}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-surface-900"
          aria-label="Volver a docentes"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Link to={academyRoutes.adminDashboard()} className="hover:text-surface-900">
          Administración
        </Link>
        <span>/</span>
        <Link to={academyRoutes.adminTeachers()} className="hover:text-surface-900">
          Docentes
        </Link>
        <span>/</span>
        <span className="font-semibold text-surface-900">Perfil del docente</span>
      </div>

      {/* Título principal */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <h1 className="section-title">Perfil del docente</h1>
          <p className="section-subtitle">
            Gestiona la información, cursos, permisos y accesos del docente.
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
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
              Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo
            </p>
            <p className="mt-1 font-mono text-sm font-bold text-surface-900">
              {creds.label} · {creds.password}
            </p>
            <p className="mt-0.5 text-xs text-surface-500">
              Entrégalas por un canal distinto al correo y pide que la cambien al ingresar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopyCredentials(creds)}
              className="btn-secondary text-xs"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
            </button>
            <button
              type="button"
              onClick={() => setCreds(null)}
              className="btn-ghost text-xs"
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
              {teacher.avatar_url ? (
                <img
                  src={teacher.avatar_url}
                  alt={teacher.full_name || 'Docente'}
                  className="h-full w-full object-cover"
                />
              ) : (
                (teacher.full_name || teacher.email || '?').charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-surface-900 truncate">
                {teacher.full_name || 'Sin nombre'}
              </h2>
              <p className="text-sm text-surface-500 truncate">{teacher.email || 'Sin correo'}</p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {teacher.isAdminAccount && (
                  <span className="badge-danger gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Administrador
                  </span>
                )}
                <span className="badge-primary gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Docente
                </span>
                <span className={isActive ? 'badge-success gap-1.5' : 'badge-danger gap-1.5'}>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isActive ? 'bg-emerald-600' : 'bg-red-600'
                    }`}
                  />
                  {isActive ? 'Activo' : 'Inactivo'}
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
            {!teacher.isAdminAccount && (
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
                {teacher.email && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(teacher.email || '')
                      setShowMoreMenu(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-surface-700 hover:bg-surface-100"
                  >
                    <Copy className="h-3.5 w-3.5 text-surface-400" />
                    Copiar correo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false)
                    navigate(academyRoutes.adminTeachers())
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-surface-700 hover:bg-surface-100"
                >
                  <Users className="h-3.5 w-3.5 text-surface-400" />
                  Ver todos los docentes
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Pestañas */}
      <div className="border-b border-surface-200">
        <nav className="-mb-px flex flex-wrap gap-6" role="tablist" aria-label="Secciones del perfil">
          {[
            { id: 'info' as ProfileTab, label: 'Información', icon: User },
            { id: 'courses' as ProfileTab, label: `Cursos (${courseStats.total})`, icon: Layers },
            { id: 'permissions' as ProfileTab, label: 'Permisos', icon: ShieldCheck },
            { id: 'activity' as ProfileTab, label: 'Actividad', icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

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
              {teacher.isAdminAccount ? (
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

            {teacher.isAdminAccount && (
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
                  value={isEditingInfo ? editForm.phone : teacher.phone || 'No registrado'}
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
                  value={teacher.email || '—'}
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
                value={isEditingInfo ? editForm.bio : teacher.bio || 'Sin biografía registrada.'}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
                placeholder="Describe brevemente la experiencia del docente..."
                className={`${isEditingInfo ? 'input-field' : readOnlyFieldClass} resize-none`}
              />
            </div>
          </div>

          <div className="space-y-4">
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
                  {isActive ? 'Activo' : 'Inactivo'}
                </span>
              </div>
              <p className="content-list-item leading-relaxed">
                {isActive
                  ? 'El docente puede acceder a la plataforma, crear y gestionar sus cursos.'
                  : 'El acceso del docente está deshabilitado temporalmente en esta organización.'}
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
                    {formatDate(teacher.created_at)}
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
                <h2 className="text-base font-bold text-surface-900">Cursos del docente</h2>
                <p className="card-subtitle">Cursos que crea, gestiona o imparte.</p>
              </div>
            </div>
            <Link to={academyRoutes.adminCourseNew()} className="btn-primary text-sm self-start sm:self-auto">
              <Plus className="h-4 w-4" />
              Asignar curso
            </Link>
          </div>

          {/* 4 KPIs */}
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <div className="card-soft p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.total}</p>
                <p className="text-xs font-medium text-surface-500">Cursos asignados</p>
              </div>
            </div>
            <div className="card-soft p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Play className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.published}</p>
                <p className="text-xs font-medium text-surface-500">Publicado</p>
              </div>
            </div>
            <div className="card-soft p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.draft}</p>
                <p className="text-xs font-medium text-surface-500">En borrador</p>
              </div>
            </div>
            <div className="card-soft p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-200 text-surface-600">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-surface-900 tabular-nums">{courseStats.archived}</p>
                <p className="text-xs font-medium text-surface-500">Archivado</p>
              </div>
            </div>
          </div>

          {/* Filtros */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="tablist">
              {[
                { id: 'all' as CourseStatusFilter, label: 'Todos', count: courseStats.total },
                { id: 'published' as CourseStatusFilter, label: 'Publicado', count: courseStats.published },
                { id: 'draft' as CourseStatusFilter, label: 'Borrador', count: courseStats.draft },
                { id: 'archived' as CourseStatusFilter, label: 'Archivado', count: courseStats.archived },
              ].map((pill) => {
                const active = courseStatus === pill.id
                const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

  return (
                  <button
                    key={pill.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCourseStatus(pill.id)}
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
                  <th className="py-3 px-2.5">Alumnos</th>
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
                      </td>
                      <td className="py-3 px-2.5 font-medium text-surface-700 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-surface-400" />
                          {c.enrollmentsCount}
                        </span>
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
                          <Link
                            to={academyRoutes.adminCourseEdit(c.slug)}
                            title="Editar curso"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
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

      {/* TAB 3: PERMISOS */}
      {activeTab === 'permissions' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">Permisos del docente</h2>
                <p className="card-subtitle">
                  Define a qué puede acceder y qué acciones puede realizar en la plataforma.
                </p>
              </div>
            </div>

            <div className="space-y-1.5 max-w-md">
              <label className="label-field">Rol principal</label>
              <div className={`${readOnlyFieldClass} flex items-center gap-2 font-medium`}>
                <GraduationCap className="h-4 w-4 text-primary-600 shrink-0" />
                <span>{roleLabel}</span>
              </div>
              <p className="content-meta">
                Rol base con permisos de enseñanza y gestión de cursos. La asignación de roles de usuario se gestiona desde Usuarios y Roles.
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
                  const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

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
                          <p className="text-xs text-surface-500 truncate">{item.description}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        disabled={isSaving || teacher.isAdminAccount}
                        onClick={() => handleTogglePermission(item.key, enabled)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                          enabled ? 'bg-primary-600' : 'bg-surface-300'
                        } ${isSaving || teacher.isAdminAccount ? 'opacity-50 cursor-not-allowed' : ''}`}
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
              <div className="divide-y divide-surface-100 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Rol:</span>
                  <span className="badge-primary">{roleLabel}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Estado:</span>
                  <span className={isActive ? 'badge-success' : 'badge-danger'}>
                    {isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Alcance:</span>
                  <span className="font-semibold text-surface-800">Sus cursos asignados</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="text-surface-500">Última actualización:</span>
                  <span className="font-semibold text-surface-800">
                    {formatDateTime(teacher.updated_at || teacher.created_at)}
                  </span>
                </div>
              </div>
            </div>

            <div className="card-soft p-5 space-y-2.5">
              <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-primary-600" />
                <h3 className="card-title">Sobre los permisos</h3>
              </div>
              <ul className="space-y-2 text-xs text-surface-600">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary-600" />
                  <span>El rol principal asignado al docente es individual en esta organización.</span>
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

      {/* TAB 4: ACTIVIDAD */}
      {activeTab === 'activity' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="card p-6 space-y-5 lg:col-span-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-surface-900">Actividad del docente</h2>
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
                  ...teacher.courses.map((c) => ({ value: c.id, label: c.title })),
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
                      const readOnlyFieldClass =
    'w-full rounded-lg border border-surface-200 bg-surface-100 px-3.5 py-2 text-[13px] text-surface-500 cursor-not-allowed'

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

      <AcademyConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction === 'reset_password'
            ? 'Restablecer contraseña'
            : isActive
              ? 'Deshabilitar docente'
              : 'Habilitar docente'
        }
        message={
          confirmAction === 'reset_password'
            ? `¿Restablecer la contraseña de ${teacher.full_name || teacher.id}? Se generará una contraseña provisional y se cerrarán sus sesiones activas.`
            : `¿Deseas ${isActive ? 'deshabilitar' : 'habilitar'} el acceso de ${teacher.full_name || 'este docente'}?`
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
