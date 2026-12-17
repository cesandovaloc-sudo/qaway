import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  GraduationCap,
  KeyRound,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserCog,
  Users as UsersIcon,
  UserX,
  X,
} from 'lucide-react'
import { useData } from '@/hooks/useData'
import { supabase } from '@/lib/supabase'
import { getQuery, invalidateQuery, tenantCacheKey } from '@/lib/services/queryCache'
import { useTenant } from '@/contexts/TenantContext'
import { setScopedTenantId } from '@/lib/services/tenantScope'
import { getAppIdCacheado } from '../../../../../../config/appCatalogCache'
import { academyRoutes } from '@/lib/routes'
import AcademySelect from '@/components/common/AcademySelect'
import AcademyConfirmModal from '@/components/common/AcademyConfirmModal'
import AcademyViewModeToggle, { type AcademyViewMode } from '@/components/common/AcademyViewModeToggle'
import AcademyAvatar, { type AcademyAvatarTone } from '@/components/common/AcademyAvatar'
import AcademyKpiCard from '@/shared/components/AcademyKpiCard'

function buildCredentialsMessage(
  label: string | null | undefined,
  email: string | null | undefined,
  password: string,
  redirectPath: string
): string {
  const safeName = label?.trim() || 'Usuario'
  const loginUrl = `${window.location.origin}/login?redirect=${redirectPath}`
  return [
    `Hola ${safeName},`,
    '',
    'Se han generado tus credenciales provisionales para ingresar a Qaway Academy:',
    ...(email ? [`* Usuario / Correo: ${email}`] : []),
    `* Contraseña temporal: ${password}`,
    `* Enlace de acceso: ${loginUrl}`,
    '',
    'Por seguridad, al ingresar se te pedirá cambiar tu contraseña.',
  ].join('\n')
}

const PAGE_SIZE = 10
const TENANTS_PAGE_SIZE = 20

const PLAN_LABELS: Record<string, string> = {
  basico: 'Básico',
  basic: 'Básico',
  intermedio: 'Intermedio',
  pro: 'Pro',
  premium: 'Premium',
  enterprise: 'Empresarial',
  empresarial: 'Empresarial',
}

function slugifyCompanyName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const INITIAL_NEW_COMPANY_FORM = {
  name: '',
  slug: '',
  slugEdited: false,
  plan: 'basico',
  withPassword: true,
  dni: '',
  fullName: '',
  email: '',
}

const TENANT_STATUS_LABELS: Record<string, { label: string; badge: string }> = {
  active: { label: 'Activo', badge: 'badge-success' },
  trialing: { label: 'Prueba', badge: 'badge-primary' },
  suspended: { label: 'Suspendido', badge: 'badge-danger' },
  archived: { label: 'Archivado', badge: 'badge-warning' },
}

interface DialogState {
  open: boolean
  title: string
  message: string
  variant: 'primary' | 'danger' | 'info'
  confirmLabel?: string
  hideCancel?: boolean
  onConfirm?: () => Promise<void> | void
}

interface UserRow {
  id: string
  full_name: string | null
  email: string | null
  avatar_url: string | null
  role: string
  status: 'active' | 'suspended'
  created_at: string | null
  tenant_id?: string | null
  tenant_name?: string | null
}

interface TenantSummaryRow {
  id: string
  name: string
  slug: string | null
  logoUrl: string | null
  status: string | null
  plan_code: string | null
  sub_status: string | null
  usersCount: number
  coursesCount: number
  adminUserId?: string | null
  adminName?: string | null
  adminEmail?: string | null
  adminStatus?: 'active' | 'suspended'
}

interface TenantsPageResult {
  rows: TenantSummaryRow[]
  totalCount: number
  kpis: {
    total: number
    active: number
    inactive: number
    users: number
    courses: number
  }
}

const EMPTY_TENANTS_RESULT: TenantsPageResult = {
  rows: [],
  totalCount: 0,
  kpis: { total: 0, active: 0, inactive: 0, users: 0, courses: 0 },
}

const ROLE_OPTIONS = [
  { value: 'student', label: 'Alumno', color: 'badge-success' },
  { value: 'teacher', label: 'Docente', color: 'badge-warning' },
  { value: 'editor', label: 'Editor', color: 'badge-primary' },
  { value: 'support', label: 'Soporte', color: 'badge bg-slate-100 text-[#475569] border-slate-200' },
  { value: 'admin', label: 'Admin', color: 'badge-danger' },
]

const STAFF_ROLE_OPTIONS = ROLE_OPTIONS.filter((r) => r.value !== 'student')

const GRANULAR_EDITOR_ROLES = new Set(['teacher', 'editor', 'support'])

const ROLE_LABEL = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.label]))
const ROLE_COLOR = Object.fromEntries(ROLE_OPTIONS.map((r) => [r.value, r.color]))

function resolveDisplayRole(
  membershipRole: string | null | undefined,
  acadRole: string | null | undefined,
  coreRole?: string | null | undefined,
  appRole?: string | null | undefined,
  staffMember?: { funcion?: string | null; status?: string | null } | null
): string {
  const effectiveMembershipRole = appRole || membershipRole
  if (effectiveMembershipRole === 'admin' || coreRole === 'admin') return 'admin'
  if (effectiveMembershipRole === 'viewer') return 'student'

  if (staffMember && staffMember.status === 'active') {
    if (staffMember.funcion === 'teacher') return 'teacher'
    if (staffMember.funcion === 'support') return 'support'
    if (staffMember.funcion === 'staff') return 'editor'
  }

  if (effectiveMembershipRole === 'editor') {
    if (appRole && GRANULAR_EDITOR_ROLES.has(appRole)) return appRole
    if (acadRole === 'support' || acadRole === 'editor') return acadRole
    return 'editor'
  }

  if (acadRole && acadRole !== 'teacher') return acadRole
  return 'student'
}

function mapRoleToMembership(newRole: string): 'admin' | 'viewer' | 'editor' {
  if (newRole === 'admin') return 'admin'
  if (newRole === 'student') return 'viewer'
  return 'editor'
}

async function fetchAcademyTenantOptions(): Promise<{ value: string; label: string; slug?: string | null }[]> {
  return getQuery(
    tenantCacheKey('academy-tenants-v2:options', 'global'),
    async () => {
      const { data: app, error: appErr } = await getAppIdCacheado('academia', supabase)
      if (appErr) throw appErr
      if (!app?.id) return []

      const { data, error } = await supabase
        .from('hub_tenant_app_subscriptions')
        .select('tenant:core_tenants!inner(id, name, slug)')
        .eq('app_id', app.id)
        .eq('status', 'active')
        .order('name', { referencedTable: 'core_tenants', ascending: true })
        .limit(200)

      if (error) throw error

      return (data || [])
        .map((row) => {
          const t = Array.isArray(row.tenant) ? row.tenant[0] : row.tenant
          if (!t) return null
          return { value: t.id, label: t.name, slug: t.slug ?? null }
        })
        .filter((t): t is { value: string; label: string; slug: string | null } => Boolean(t))
        .sort((a, b) => a.label.localeCompare(b.label, 'es'))
    },
    30_000
  )
}

async function fetchAcademyTenantsKpis(appId: string) {
  return getQuery(
    tenantCacheKey('academy-tenants-v2:kpis', 'global'),
    async () => {
      const [totalRes, activeRes, usersRes, coursesRes] = await Promise.all([
        supabase
          .from('hub_tenant_app_subscriptions')
          .select('id', { count: 'exact', head: true })
          .eq('app_id', appId)
          .eq('status', 'active'),
        supabase
          .from('hub_tenant_app_subscriptions')
          .select('id, tenant:core_tenants!inner(id)', { count: 'exact', head: true })
          .eq('app_id', appId)
          .eq('status', 'active')
          .eq('core_tenants.status', 'active'),
        supabase
          .from('core_tenant_memberships')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'active'),
        supabase
          .from('acad_courses')
          .select('id', { count: 'exact', head: true }),
      ])
      const total = totalRes.count || 0
      const active = activeRes.count || 0
      return {
        total,
        active,
        inactive: Math.max(0, total - active),
        users: usersRes.count || 0,
        courses: coursesRes.count || 0,
      }
    },
    30_000
  )
}

async function fetchAcademyTenants(params: {
  page: number
  pageSize?: number
  search?: string
  statusFilter?: 'all' | 'active' | 'suspended'
}): Promise<TenantsPageResult> {
  const { page, pageSize = TENANTS_PAGE_SIZE, search = '', statusFilter = 'all' } = params
  const cleanQ = search.trim().replace(/[,%()]/g, '')
  return getQuery(
    tenantCacheKey(`academy-tenants-v2:${page}:${statusFilter}:${cleanQ}`, 'global'),
    async () => {
      const { data: app, error: appErr } = await getAppIdCacheado('academia', supabase)
      if (appErr) throw appErr
      if (!app?.id) return EMPTY_TENANTS_RESULT

      let query = supabase
        .from('hub_tenant_app_subscriptions')
        .select('status, plan, tenant:core_tenants!inner(id, name, slug, status, branding)', { count: 'exact' })
        .eq('app_id', app.id)
        .eq('status', 'active')

      if (cleanQ) {
        query = query.or(`name.ilike.%${cleanQ}%,slug.ilike.%${cleanQ}%`, { referencedTable: 'core_tenants' })
      }
      if (statusFilter === 'active') {
        query = query.eq('core_tenants.status', 'active')
      } else if (statusFilter === 'suspended') {
        query = query.neq('core_tenants.status', 'active')
      }

      const from = (page - 1) * pageSize
      const to = page * pageSize - 1
      const [pageRes, kpis] = await Promise.all([
        query.order('name', { referencedTable: 'core_tenants', ascending: true }).range(from, to),
        fetchAcademyTenantsKpis(app.id),
      ])

      if (pageRes.error) throw pageRes.error
      const totalCount = pageRes.count || 0

      const list = (pageRes.data || [])
        .map((row) => {
          const t = Array.isArray(row.tenant) ? row.tenant[0] : row.tenant
          if (!t) return null
          const branding = (t as { branding?: { logo_url?: string | null; logo?: string | null } | null }).branding
          const logoUrl = branding?.logo_url || branding?.logo || null
          return {
            id: t.id,
            name: t.name,
            slug: t.slug ?? null,
            logoUrl,
            status: t.status ?? null,
            plan_code: row.plan ?? null,
            sub_status: row.status ?? null,
          }
        })
        .filter((t): t is Omit<TenantSummaryRow, 'usersCount' | 'coursesCount'> => Boolean(t))

      if (list.length === 0) {
        return { rows: [], totalCount, kpis }
      }
      const tIds = list.map((t) => t.id)
      const [memRes, coursesRes] = await Promise.all([
        supabase
          .from('core_tenant_memberships')
          .select('tenant_id, user_id, role, status')
          .in('tenant_id', tIds)
          .limit(2000),
        supabase
          .from('acad_courses')
          .select('tenant_id')
          .in('tenant_id', tIds)
          .limit(2000),
      ])

      const memRows = memRes.data || []
      const memUserIds = [...new Set(memRows.map((m) => m.user_id).filter(Boolean))]
      const usersById = new Map<string, { id: string; full_name: string | null; email: string | null; role: string | null }>()
      if (memUserIds.length > 0) {
        const { data: cuRows } = await supabase
          .from('core_users')
          .select('id, full_name, email, role')
          .in('id', memUserIds)
          .limit(2000)
        for (const u of cuRows || []) usersById.set(u.id, u)
      }

      const uCounts: Record<string, number> = {}
      const adminByTenant: Record<string, { id: string; name: string | null; email: string | null; status: 'active' | 'suspended' }> = {}
      for (const m of memRows) {
        if (m.status === 'active') {
          uCounts[m.tenant_id] = (uCounts[m.tenant_id] || 0) + 1
        }
        const u = usersById.get(m.user_id)
        const isTenantAdmin = m.role === 'admin' || u?.role === 'admin'
        if (isTenantAdmin && !adminByTenant[m.tenant_id]) {
          adminByTenant[m.tenant_id] = {
            id: m.user_id,
            name: u?.full_name || null,
            email: u?.email || null,
            status: m.status === 'suspended' ? 'suspended' : 'active',
          }
        }
      }
      const cCounts: Record<string, number> = {}
      for (const c of coursesRes.data || []) {
        if (c.tenant_id) cCounts[c.tenant_id] = (cCounts[c.tenant_id] || 0) + 1
      }

      const rows = list.map((t) => {
        const adm = adminByTenant[t.id]
        return {
          ...t,
          usersCount: uCounts[t.id] || 0,
          coursesCount: cCounts[t.id] || 0,
          adminUserId: adm?.id || null,
          adminName: adm?.name || null,
          adminEmail: adm?.email || null,
          adminStatus: adm?.status || 'active',
        }
      })

      return { rows, totalCount, kpis }
    },
    30_000
  )
}

async function fetchAcadProfiles(ids: string[]) {
  if (!ids.length) {
    return new Map<string, { id: string; role: string | null; created_at: string | null }>()
  }
  const res = await supabase
    .from('acad_profiles')
    .select('id, role, created_at')
    .in('id', ids)
    .limit(500)
  if (res.error) return new Map()
  return new Map((res.data || []).map((p) => [p.id, p]))
}

async function loadUsers(tenantId: string | null): Promise<UserRow[]> {
  if (tenantId) {
    const { data: memberships, error: membershipError } = await supabase
      .from('core_tenant_memberships')
      .select('user_id, role, status, created_at')
      .eq('tenant_id', tenantId)
      .limit(500)

    if (membershipError) throw membershipError
    const ids = (memberships || []).map((row) => row.user_id)
    if (!ids.length) return []

    const [usersRes, acadById, appRes, staffRes] = await Promise.all([
      supabase.from('core_users').select('id, full_name, email, avatar_url, role, created_at').in('id', ids).limit(500),
      fetchAcadProfiles(ids),
      getAppIdCacheado('academia', supabase),
      supabase
        .from('acad_staff_members')
        .select('user_id, tenant_id, funcion, status')
        .eq('tenant_id', tenantId)
        .in('user_id', ids)
        .limit(500),
    ])
    if (usersRes.error) throw usersRes.error

    const appRoleByUserId = new Map<string, string>()
    if (appRes.data?.id) {
      const { data: appRolesData } = await supabase
        .from('core_user_app_roles')
        .select('user_id, role')
        .eq('tenant_id', tenantId)
        .eq('app_id', appRes.data.id)
        .in('user_id', ids)
        .limit(500)
      for (const r of appRolesData || []) {
        if (r.user_id && r.role) appRoleByUserId.set(r.user_id, r.role)
      }
    }

    const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
    const staffByUserId = new Map(
      (!staffRes.error ? staffRes.data || [] : []).map((s) => [s.user_id, s])
    )

    return (memberships || [])
      .map((m) => {
        const central = usersById.get(m.user_id)
        const acad = acadById.get(m.user_id)
        const appRole = appRoleByUserId.get(m.user_id) ?? null
        const staff = staffByUserId.get(m.user_id) ?? null
        const role = resolveDisplayRole(m.role, acad?.role, central?.role, appRole, staff)
        return {
          id: m.user_id,
          full_name: central?.full_name || null,
          email: central?.email || null,
          avatar_url: central?.avatar_url || null,
          role,
          status: (m.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
          created_at: m.created_at || central?.created_at || acad?.created_at || null,
          tenant_id: tenantId,
          tenant_name: null,
        }
      })
      .filter((u) => u.role !== 'student')
  }

  // Vista global (tenantId === null): personal de todos los tenants + globales
  const [memRes, globalUsersRes, appRes] = await Promise.all([
    supabase
      .from('core_tenant_memberships')
      .select('tenant_id, user_id, role, status, created_at')
      .in('role', ['admin', 'editor'])
      .order('created_at', { ascending: false })
      .limit(300),
    supabase
      .from('core_users')
      .select('id, full_name, email, avatar_url, role, created_at')
      .is('tenant_id', null)
      .limit(100),
    getAppIdCacheado('academia', supabase),
  ])

  if (memRes.error) throw memRes.error
  if (globalUsersRes.error) throw globalUsersRes.error

  const memRows = memRes.data || []
  const globalRows = globalUsersRes.data || []
  const allUserIds = [...new Set([...memRows.map((m) => m.user_id), ...globalRows.map((u) => u.id)].filter(Boolean))]
  if (!allUserIds.length) return []

  const tenantIds = [...new Set(memRows.map((m) => m.tenant_id).filter(Boolean))]

  const [usersRes, acadById, tenantsRes, staffRes, appRolesRes] = await Promise.all([
    supabase
      .from('core_users')
      .select('id, full_name, email, avatar_url, role, created_at')
      .in('id', allUserIds)
      .limit(400),
    fetchAcadProfiles(allUserIds),
    tenantIds.length > 0
      ? supabase.from('core_tenants').select('id, name').in('id', tenantIds).limit(200)
      : Promise.resolve({ data: [] as { id: string; name: string }[], error: null }),
    supabase
      .from('acad_staff_members')
      .select('user_id, tenant_id, funcion, status')
      .in('user_id', allUserIds)
      .limit(400),
    appRes.data?.id
      ? supabase
          .from('core_user_app_roles')
          .select('user_id, tenant_id, role')
          .eq('app_id', appRes.data.id)
          .in('user_id', allUserIds)
          .limit(400)
      : Promise.resolve({ data: [] as { user_id: string; tenant_id: string; role: string }[], error: null }),
  ])

  if (usersRes.error) throw usersRes.error

  const usersById = new Map((usersRes.data || []).map((u) => [u.id, u]))
  const tenantNameById = new Map((tenantsRes.data || []).map((t) => [t.id, t.name]))
  const staffByKey = new Map(
    (!staffRes.error ? staffRes.data || [] : []).map((s) => [`${s.user_id}:${s.tenant_id ?? 'global'}`, s])
  )
  const appRoleByKey = new Map(
    (!appRolesRes.error ? appRolesRes.data || [] : []).map((r) => [`${r.user_id}:${r.tenant_id ?? 'global'}`, r.role])
  )

  const membershipUserIds = new Set<string>()
  const tenantStaff: UserRow[] = memRows
    .map((m) => {
      membershipUserIds.add(m.user_id)
      const central = usersById.get(m.user_id)
      const acad = acadById.get(m.user_id)
      const key = `${m.user_id}:${m.tenant_id}`
      const appRole = appRoleByKey.get(key) ?? null
      const staff = staffByKey.get(key) ?? null
      const role = resolveDisplayRole(m.role, acad?.role, central?.role, appRole, staff)
      return {
        id: m.user_id,
        full_name: central?.full_name || null,
        email: central?.email || null,
        avatar_url: central?.avatar_url || null,
        role,
        status: (m.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
        created_at: m.created_at || central?.created_at || acad?.created_at || null,
        tenant_id: m.tenant_id,
        tenant_name: tenantNameById.get(m.tenant_id) || 'Empresa',
      }
    })
    .filter((u) => u.role !== 'student')

  const pureGlobalStaff: UserRow[] = globalRows
    .filter((u) => !membershipUserIds.has(u.id))
    .map((u) => {
      const acad = acadById.get(u.id)
      const staff = staffByKey.get(`${u.id}:global`) ?? null
      const role = resolveDisplayRole(u.role, acad?.role, u.role, null, staff)
      return {
        id: u.id,
        full_name: u.full_name || null,
        email: u.email || null,
        avatar_url: u.avatar_url || null,
        role,
        status: 'active' as const,
        created_at: u.created_at || acad?.created_at || null,
        tenant_id: null,
        tenant_name: 'Global',
      }
    })
    .filter((u) => u.role !== 'student')

  return [...tenantStaff, ...pureGlobalStaff]
}

function roleToAvatarTone(role: string): AcademyAvatarTone {
  if (role === 'admin') return 'rose'
  if (role === 'teacher') return 'amber'
  if (role === 'editor') return 'primary'
  if (role === 'support') return 'surface'
  return 'emerald'
}

function UserAvatar({
  name,
  avatarUrl,
  role,
  sizeClass = 'h-10 w-10 text-sm',
}: {
  name: string | null
  avatarUrl: string | null | undefined
  role: string
  sizeClass?: string
}) {
  const size = sizeClass.includes('h-9')
    ? 'md'
    : sizeClass.includes('h-12') || sizeClass.includes('h-14')
      ? 'xl'
      : 'lg'
  return <AcademyAvatar src={avatarUrl} name={name} size={size} tone={roleToAvatarTone(role)} />
}

export interface UsersProps {
  embedded?: boolean
  mode?: 'auto' | 'empresas' | 'personal'
}

export default function Users({ mode }: { mode?: 'auto' | 'empresas' | 'personal' }) {
  return <UsersManagementView mode={mode} />
}

export function UsersManagementView({ embedded = false, mode = 'auto' }: UsersProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all')
  const [viewMode, setViewMode] = useState<AcademyViewMode>('table')
  const [page, setPage] = useState(1)
  const [selectedTenantId, setSelectedTenantId] = useState('')
  const [tenantOptions, setTenantOptions] = useState<{ value: string; label: string; slug?: string | null }[]>([])
  const [tenantsLoaded, setTenantsLoaded] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [modalTenantId, setModalTenantId] = useState('')
  const [createForm, setCreateForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'editor',
    internalMode: false,
    internalCode: '',
  })
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [resetting, setResetting] = useState<string | null>(null)
  const [togglingStatus, setTogglingStatus] = useState<string | null>(null)
  const [creds, setCreds] = useState<{ label: string; email?: string | null; password: string } | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)
  const [dialogState, setDialogState] = useState<DialogState>({
    open: false,
    title: '',
    message: '',
    variant: 'primary',
  })
  const [dialogLoading, setDialogLoading] = useState(false)
  const [showNewCompanyModal, setShowNewCompanyModal] = useState(false)
  const [newCompanyForm, setNewCompanyForm] = useState(INITIAL_NEW_COMPANY_FORM)
  const [creatingCompany, setCreatingCompany] = useState(false)
  const [newCompanyError, setNewCompanyError] = useState('')
  const [createdCompanyResult, setCreatedCompanyResult] = useState<{
    tenantName: string
    slug: string
    adminName: string
    email: string | null
    password: string | null
    withPassword: boolean
  } | null>(null)
  const [copiedCompanyCreds, setCopiedCompanyCreds] = useState(false)
  const [copiedCompanyLink, setCopiedCompanyLink] = useState<string | null>(null)

  const { tenant, tenantId, isPlatformAdmin } = useTenant()
  const [searchParams, setSearchParams] = useSearchParams()
  const isGlobalTenantsView = embedded
    ? false
    : mode === 'empresas'
      ? isPlatformAdmin
      : mode === 'personal'
        ? false
        : isPlatformAdmin && !tenantId
  const effectiveTenantId =
    !isGlobalTenantsView && isPlatformAdmin && !tenantId ? selectedTenantId || null : tenantId
  const activeTenantSlug = useMemo(() => {
    const resolvedTenantId = modalTenantId || effectiveTenantId
    const raw =
      tenantOptions.find((t) => t.value === resolvedTenantId)?.slug ||
      tenant?.name ||
      'qaway'
    return raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'qaway'
  }, [tenant?.name, tenantOptions, effectiveTenantId, modalTenantId])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (searchParams.get('nuevo') === '1' && !isGlobalTenantsView) {
      setCreateError('')
      setModalTenantId('')
      setCreateForm((prev) => ({
        ...prev,
        role: 'editor',
      }))
      setShowCreateModal(true)
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('nuevo')
      setSearchParams(nextParams, { replace: true })
    } else if (searchParams.get('nueva_empresa') === '1' && isGlobalTenantsView) {
      setNewCompanyError('')
      setCreatedCompanyResult(null)
      setCopiedCompanyCreds(false)
      setNewCompanyForm(INITIAL_NEW_COMPANY_FORM)
      setShowNewCompanyModal(true)
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('nueva_empresa')
      setSearchParams(nextParams, { replace: true })
    }
  }, [searchParams, setSearchParams, isGlobalTenantsView])

  const ensureTenantsLoaded = useCallback(async () => {
    if (tenantsLoaded) return
    setTenantsLoaded(true)
    try {
      const list = await fetchAcademyTenantOptions()
      setTenantOptions(list)
    } catch {
      setTenantsLoaded(false)
    }
  }, [tenantsLoaded])

  useEffect(() => {
    if (showCreateModal && !effectiveTenantId) {
      void ensureTenantsLoaded()
    }
  }, [showCreateModal, effectiveTenantId, ensureTenantsLoaded])

  const { data: globalTenants, loading: loadingTenants, refetch: refetchTenants } = useData(
    () =>
      isGlobalTenantsView
        ? fetchAcademyTenants({
            page,
            pageSize: TENANTS_PAGE_SIZE,
            search: debouncedSearch,
            statusFilter,
          })
        : Promise.resolve(EMPTY_TENANTS_RESULT),
    [isGlobalTenantsView, page, debouncedSearch, statusFilter]
  )

  const { data: users, loading, error, refetch } = useData(
    () => (isGlobalTenantsView ? Promise.resolve([]) : loadUsers(effectiveTenantId)),
    [isGlobalTenantsView, effectiveTenantId]
  )

  const editableStaffRoleOptions = useMemo(
    () =>
      STAFF_ROLE_OPTIONS.filter(
        (r) => r.value !== 'teacher' && (r.value !== 'admin' || isPlatformAdmin)
      ),
    [isPlatformAdmin]
  )

  const staffUsers = useMemo(
    () => (users || []).filter((u) => u.role !== 'student'),
    [users]
  )

  const kpis = useMemo(() => {
    let teachers = 0
    let editorsSupport = 0
    let admins = 0
    let active = 0
    for (const u of staffUsers) {
      if (u.role === 'teacher') teachers += 1
      else if (u.role === 'editor' || u.role === 'support') editorsSupport += 1
      else if (u.role === 'admin') admins += 1
      if (u.status === 'active') active += 1
    }
    return { total: staffUsers.length, teachers, editorsSupport, admins, active }
  }, [staffUsers])

  const filtered = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim()
    return staffUsers.filter((s) => {
      const matchSearch =
        !q ||
        (s.full_name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.tenant_name || '').toLowerCase().includes(q)
      const matchRole = roleFilter === 'all' || s.role === roleFilter
      const matchStatus = statusFilter === 'all' || s.status === statusFilter
      return matchSearch && matchRole && matchStatus
    })
  }, [staffUsers, debouncedSearch, roleFilter, statusFilter])

  const handleCopyCredentials = async (c: { label: string; email?: string | null; password: string }) => {
    const redirectPath = isGlobalTenantsView ? '/academy/app/admin' : '/academy/app/panel'
    const message = buildCredentialsMessage(c.label, c.email, c.password, redirectPath)
    await navigator.clipboard?.writeText(message)
    setCopiedCreds(true)
    window.setTimeout(() => setCopiedCreds(false), 2500)
  }

  function handleResetPassword(userId: string, userName: string | null, userEmail?: string | null) {
    setDialogState({
      open: true,
      title: 'Restablecer contraseña',
      message: `¿Restablecer la contraseña de ${userName || userId}? Se generará una contraseña provisional y se cerrarán sus sesiones activas.`,
      variant: 'danger',
      confirmLabel: 'Restablecer',
      onConfirm: async () => {
        setResetting(userId)
        try {
          const { data, error: fnErr } = await supabase.functions.invoke('admin-provision-user', {
            body: { action: 'reset_password', user_id: userId },
          })
          if (fnErr || data?.error) {
            setDialogState({
              open: true,
              title: 'No se pudo restablecer',
              message: String(data?.error || fnErr?.message || 'Error desconocido'),
              variant: 'danger',
              hideCancel: true,
              confirmLabel: 'Entendido',
            })
            return
          }
          setCreds({ label: userName || userId, email: userEmail, password: data.provisional_password })
          setDialogState((prev) => ({ ...prev, open: false }))
        } catch (err) {
          setDialogState({
            open: true,
            title: 'No se pudo restablecer',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        } finally {
          setResetting(null)
        }
      },
    })
  }

  function handleToggleStatus(
    userId: string,
    userName: string | null,
    currentStatus: 'active' | 'suspended',
    targetTenantId?: string
  ) {
    const nextStatus = currentStatus === 'suspended' ? 'active' : 'suspended'
    const isSuspending = nextStatus === 'suspended'

    setDialogState({
      open: true,
      title: isSuspending ? 'Deshabilitar acceso' : 'Habilitar acceso',
      message: isSuspending
        ? `¿Deshabilitar el acceso de "${userName || userId}" a esta empresa? No podrá ingresar hasta que lo vuelvas a habilitar.`
        : `¿Habilitar nuevamente el acceso de "${userName || userId}" a esta empresa?`,
      variant: isSuspending ? 'danger' : 'primary',
      confirmLabel: isSuspending ? 'Deshabilitar' : 'Habilitar',
      onConfirm: async () => {
        setTogglingStatus(userId)
        try {
          const tid = targetTenantId || effectiveTenantId
          if (!tid) {
            throw new Error('Selecciona una empresa activa para cambiar el estado de acceso')
          }
          const { error: memErr } = await supabase
            .from('core_tenant_memberships')
            .update({ status: nextStatus })
            .eq('user_id', userId)
            .eq('tenant_id', tid)
          if (memErr) throw memErr

          setDialogState((prev) => ({ ...prev, open: false }))
          if (isGlobalTenantsView) {
            invalidateQuery(tenantCacheKey('academy-tenants-v2', 'global'))
            refetchTenants()
          } else {
            refetch()
          }
        } catch (err) {
          setDialogState({
            open: true,
            title: 'Error al actualizar acceso',
            message: err instanceof Error ? err.message : String(err),
            variant: 'danger',
            hideCancel: true,
            confirmLabel: 'Entendido',
          })
        } finally {
          setTogglingStatus(null)
        }
      },
    })
  }

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault()
    setNewCompanyError('')

    const cleanName = newCompanyForm.name.trim()
    const cleanAdminName = newCompanyForm.fullName.trim()
    const cleanDni = newCompanyForm.dni.trim()
    const cleanEmail = newCompanyForm.email.trim()
    const baseSlug = (newCompanyForm.slug.trim() || slugifyCompanyName(cleanName)).replace(/-+$/g, '')

    if (cleanName.length < 2 || !baseSlug) {
      setNewCompanyError('Ingresa el nombre de la empresa (mín. 2 caracteres).')
      return
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(baseSlug)) {
      setNewCompanyError('El slug debe contener solo letras minúsculas, números y guiones medios.')
      return
    }
    if (newCompanyForm.withPassword) {
      if (cleanAdminName.length < 2) {
        setNewCompanyError('Ingresa el nombre del administrador (mín. 2 caracteres).')
        return
      }
      if (!/^\d{8}$/.test(cleanDni)) {
        setNewCompanyError('Ingresa un DNI válido de 8 dígitos.')
        return
      }
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setNewCompanyError('El correo ingresado no es válido.')
        return
      }
    }

    const rollbackCompanyCreation = async (
      tenantId: string,
      appId?: string | null,
      inviteEmail?: string | null
    ) => {
      try {
        if (inviteEmail) {
          await supabase
            .from('core_user_invites')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('email', inviteEmail)
            .is('accepted_at', null)
        }
        if (appId) {
          await supabase
            .from('hub_tenant_app_subscriptions')
            .delete()
            .eq('tenant_id', tenantId)
            .eq('app_id', appId)
        }
        await supabase
          .from('core_tenants')
          .delete()
          .eq('id', tenantId)
      } catch {
        // Nunca ocultar el error original de aprovisionamiento o suscripción
      }
    }

    setCreatingCompany(true)
    try {
      let finalSlug = baseSlug
      let { data: tenantData, error: tErr } = await supabase
        .from('core_tenants')
        .insert({
          name: cleanName.slice(0, 120),
          slug: finalSlug,
          status: 'active',
          features: { onboarding_completed: true },
        })
        .select('id, name, slug, status')
        .single()

      if (tErr && (tErr.code === '23505' || String(tErr.message || '').includes('tenants_slug_key'))) {
        finalSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
        const retry = await supabase
          .from('core_tenants')
          .insert({
            name: cleanName.slice(0, 120),
            slug: finalSlug,
            status: 'active',
            features: { onboarding_completed: true },
          })
          .select('id, name, slug, status')
          .single()
        tenantData = retry.data
        tErr = retry.error
      }

      if (tErr || !tenantData) {
        throw new Error(tErr?.message || 'No se pudo crear la empresa.')
      }

      const { data: catalogApp, error: catErr } = await supabase
        .from('hub_app_catalog_c')
        .select('id, slug')
        .eq('slug', 'academia')
        .maybeSingle()

      if (catErr) {
        await rollbackCompanyCreation(tenantData.id)
        throw new Error(catErr.message)
      }

      if (catalogApp?.id) {
        const { error: subErr } = await supabase
          .from('hub_tenant_app_subscriptions')
          .upsert(
            {
              tenant_id: tenantData.id,
              app_id: catalogApp.id,
              plan: newCompanyForm.plan,
              status: 'active',
              billing_type: 'one_time',
              auto_renew: false,
              contracted_price: 0,
            },
            { onConflict: 'tenant_id,app_id' }
          )
        if (subErr) {
          await rollbackCompanyCreation(tenantData.id, catalogApp.id)
          throw new Error(subErr.message)
        }
      }

      const effectiveSlug = tenantData.slug || finalSlug
      let effectiveEmail: string | null = null
      let initialPassword: string | null = null

      if (newCompanyForm.withPassword) {
        effectiveEmail = cleanEmail
          ? cleanEmail.toLowerCase()
          : `${cleanDni}@${effectiveSlug}.local`
        initialPassword = cleanDni
        const adminFullName = cleanAdminName

        const { data: provData, error: provErr } = await supabase.functions.invoke('admin-provision-user', {
          body: {
            action: 'create',
            email: effectiveEmail,
            tenant_id: tenantData.id,
            role: 'admin',
            app_slugs: ['academia'],
            full_name: adminFullName,
            password: cleanDni,
            must_change_password: true,
          },
        })

        if (provErr || provData?.error) {
          await rollbackCompanyCreation(tenantData.id, catalogApp?.id, effectiveEmail)
          throw new Error(
            provData?.error ||
              provErr?.message ||
              'No se pudo aprovisionar el administrador; se revirtió el alta de la empresa.'
          )
        }
      }

      setCreatedCompanyResult({
        tenantName: tenantData.name,
        slug: effectiveSlug,
        adminName: cleanAdminName,
        email: effectiveEmail,
        password: initialPassword,
        withPassword: newCompanyForm.withPassword,
      })
      invalidateQuery(tenantCacheKey('academy-tenants-v2', 'global'))
      refetchTenants()
    } catch (err) {
      setNewCompanyError(err instanceof Error ? err.message : 'Error inesperado al crear la empresa.')
    } finally {
      setCreatingCompany(false)
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault()
    const cleanInternalCode = createForm.internalCode
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '')
    const resolvedEmail = createForm.internalMode
      ? (cleanInternalCode ? `${cleanInternalCode}@${activeTenantSlug}.qaway.local` : '')
      : createForm.email.trim()
    if (!resolvedEmail || !createForm.password) return
    setCreating(true)
    setCreateError('')
    try {
      const targetTenantId = modalTenantId || effectiveTenantId
      if (!targetTenantId) throw new Error('Selecciona una empresa para crear usuarios')
      if (createForm.role === 'admin' && !isPlatformAdmin) {
        throw new Error('Solo un administrador de plataforma puede crear administradores')
      }
      const email = resolvedEmail
      const fullName = createForm.full_name.trim()
      const membershipRole = mapRoleToMembership(createForm.role)

      const { data: fnData, error: fnError } = await supabase.functions.invoke('admin-provision-user', {
        body: {
          action: 'create',
          email,
          password: createForm.password,
          tenant_id: targetTenantId,
          role: membershipRole,
          app_slugs: ['academia'],
          full_name: fullName || null,
          must_change_password: false,
        },
      })
      if (fnError) throw fnError
      if (fnData?.status === 'belongs_to_other_tenant') {
        throw new Error('Este correo ya pertenece a otra empresa y no puede ser agregado a esta empresa.')
      }
      if (fnData?.error) throw new Error(fnData.error)

      if (fnData?.user_id && createForm.role !== 'student') {
        const staffFuncion = createForm.role === 'support' ? 'support' : 'staff'
        await Promise.all([
          supabase
            .from('acad_profiles')
            .update({ role: createForm.role })
            .eq('id', fnData.user_id),
          supabase
            .from('acad_staff_members')
            .upsert(
              {
                user_id: fnData.user_id,
                tenant_id: targetTenantId,
                funcion: staffFuncion,
                status: 'active',
              },
              { onConflict: 'user_id,tenant_id,funcion', ignoreDuplicates: true }
            ),
        ])
      }

      setCreds({
        label: fullName || email,
        email,
        password: fnData?.provisional_password || createForm.password,
      })
      setShowCreateModal(false)
      setModalTenantId('')
      setCreateForm({
        full_name: '',
        email: '',
        password: '',
        role: 'editor',
        internalMode: false,
        internalCode: '',
      })
      refetch()
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : String(err) || 'Error al crear usuario')
    } finally {
      setCreating(false)
    }
  }

  if (loading || (isGlobalTenantsView && loadingTenants)) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="card p-12 text-center text-surface-500">
        Error al cargar usuarios
      </div>
    )
  }

  const credsRedirectPath = isGlobalTenantsView ? '/academy/app/admin' : '/academy/app/panel'
  const credsMessage = creds
    ? buildCredentialsMessage(creds.label, creds.email, creds.password, credsRedirectPath)
    : ''

  const credsBanner = creds ? (
    <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[13px] font-bold uppercase tracking-wider text-emerald-700">
          Credenciales provisionales — cópialas ahora, no se mostrarán de nuevo
        </p>
        <p className="mt-1 text-sm font-bold text-surface-900">
          {creds.label}{creds.email ? ` (${creds.email})` : ''} · {creds.password}
        </p>
        <p className="mt-0.5 content-meta">
          Al copiar se incluye el saludo, contraseña temporal y enlace de acceso para enviárselo al usuario.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleCopyCredentials(creds)}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3.5 text-[13px] font-semibold text-emerald-700 transition hover:border-emerald-400 cursor-pointer"
        >
          {copiedCreds ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedCreds ? 'Mensaje copiado' : 'Copiar mensaje'}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(credsMessage)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 text-[13px] font-semibold text-emerald-700 transition hover:bg-emerald-100 hover:border-emerald-400"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </a>
        <button
          type="button"
          onClick={() => setCreds(null)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-300 bg-white text-surface-600 transition hover:text-surface-900 cursor-pointer"
          aria-label="Cerrar credenciales"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  ) : null

  if (isGlobalTenantsView) {
    const tenantsData = globalTenants || EMPTY_TENANTS_RESULT
    const filteredTenants = tenantsData.rows
    const totalTenantsCount = tenantsData.totalCount
    const totalTenantPages = Math.max(1, Math.ceil(totalTenantsCount / TENANTS_PAGE_SIZE))
    const {
      total: totalTenantsKpi,
      active: activeTenants,
      inactive: inactiveTenants,
      users: totalTenantUsers,
      courses: totalTenantCourses,
    } = tenantsData.kpis

    const selectTenant = (t: TenantSummaryRow) => {
      try {
        sessionStorage.setItem('qaway.scopedTenant', JSON.stringify({ id: t.id, name: t.name }))
      } catch {}
      setScopedTenantId(t.id)
      window.location.reload()
    }

    const confirmSelectTenant = (t: TenantSummaryRow) => {
      setDialogState({
        open: true,
        title: 'Cambiar a vista de empresa',
        message: `¿Deseas ingresar a administrar «${t.name}»? Saldrás de la vista Global de Administrador de Plataforma.`,
        variant: 'info',
        confirmLabel: 'Administrar empresa',
        onConfirm: () => {
          selectTenant(t)
        },
      })
    }

    const formatPlan = (raw: string | null) =>
      PLAN_LABELS[(raw || '').toLowerCase()] || raw || 'Academy'

    const formatStatus = (raw: string | null) =>
      TENANT_STATUS_LABELS[(raw || 'active').toLowerCase()] || {
        label: raw || 'Activo',
        badge: 'badge-primary',
      }

    const renderTenantActions = (t: TenantSummaryRow, isGrid = false) => {
      const btnSize = isGrid ? 'h-9 w-9 shrink-0' : 'h-8 w-8'
      const admId = t.adminUserId
      const admSuspended = t.adminStatus === 'suspended'
      return (
        <>
          <button
            type="button"
            disabled={!admId}
            onClick={() =>
              admId &&
              navigate(`${academyRoutes.adminUserDetail(admId)}?tenant=${encodeURIComponent(t.id)}`, {
                state: { tenantId: t.id, tenantName: t.name },
              })
            }
            data-tooltip={admId ? 'Ver ficha del administrador' : 'Sin administrador asignado'}
            aria-label="Ver ficha del administrador"
            className={`inline-flex ${btnSize} items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!admId || resetting === admId}
            onClick={() => admId && handleResetPassword(admId, t.adminName || t.name, t.adminEmail)}
            data-tooltip={admId ? 'Resetear clave del administrador' : 'Sin administrador asignado'}
            aria-label="Resetear clave del administrador"
            className={`inline-flex ${btnSize} items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <KeyRound className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!admId || togglingStatus === admId}
            onClick={() => admId && handleToggleStatus(admId, t.adminName || t.name, t.adminStatus || 'active', t.id)}
            data-tooltip={
              !admId
                ? 'Sin administrador asignado'
                : admSuspended
                  ? 'Habilitar acceso del administrador'
                  : 'Deshabilitar acceso del administrador'
            }
            aria-label={admSuspended ? 'Habilitar acceso del administrador' : 'Deshabilitar acceso del administrador'}
            className={`inline-flex ${btnSize} items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              admSuspended
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'border-surface-200 bg-white text-surface-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
            }`}
          >
            {admSuspended ? <UserCheck className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => confirmSelectTenant(t)}
            className={`btn-secondary !min-h-0 ${isGrid ? 'flex-1 h-9 !py-0 px-3.5' : 'h-8 !py-0 px-3'} text-[13px] cursor-pointer`}
          >
            Administrar empresa
          </button>
        </>
      )
    }

    return (
      <div className="space-y-6 min-w-0">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="section-title">Empresas</h1>
              <p className="section-subtitle">
                Empresas suscriptoras de Academy en modo Global. Selecciona una para administrar su personal y accesos.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewCompanyError('')
              setCreatedCompanyResult(null)
              setCopiedCompanyCreds(false)
              setNewCompanyForm(INITIAL_NEW_COMPANY_FORM)
              setShowNewCompanyModal(true)
            }}
            className="btn-primary text-sm shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nueva empresa
          </button>
        </div>

        {/* KPIs superiores */}
        <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          <AcademyKpiCard
            icon={<Building2 className="h-5 w-5" />}
            iconClassName="bg-primary-50 text-primary-600"
            value={totalTenantsKpi}
            label="Empresas"
          />
          <AcademyKpiCard
            icon={<UserCheck className="h-5 w-5" />}
            iconClassName="bg-emerald-50 text-emerald-600"
            value={activeTenants}
            label="Empresas activas"
          />
          <AcademyKpiCard
            icon={<UsersIcon className="h-5 w-5" />}
            iconClassName="bg-amber-50 text-amber-600"
            value={totalTenantUsers}
            label="Usuarios activos"
          />
          <AcademyKpiCard
            icon={<BookOpen className="h-5 w-5" />}
            iconClassName="bg-sky-50 text-sky-600"
            value={totalTenantCourses}
            label="Cursos en empresas"
          />
        </section>

        {credsBanner}

        {/* Barra de filtros fuera de tarjeta */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {[
              { id: 'all' as const, label: 'Todos', count: totalTenantsKpi },
              { id: 'active' as const, label: 'Activas', count: activeTenants },
              { id: 'suspended' as const, label: 'Inactivas', count: inactiveTenants },
            ].map((tab) => {
              const active = statusFilter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(tab.id)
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
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
              <input
                type="text"
                placeholder="Buscar empresa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
              />
            </div>
            <AcademyViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {filteredTenants.length === 0 ? (
          <div className="card p-12 text-center text-sm text-surface-400">
            No hay empresas registradas en Academy
          </div>
        ) : viewMode === 'table' ? (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead className="border-b border-surface-200 uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-5 py-3.5">Empresa</th>
                    <th className="text-center px-4 py-3.5">Usuarios</th>
                    <th className="text-center px-4 py-3.5">Cursos</th>
                    <th className="text-center px-4 py-3.5">Plan</th>
                    <th className="text-center px-4 py-3.5">Estado</th>
                    <th className="text-right px-5 py-3.5">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {filteredTenants.map((t) => {
                    const st = formatStatus(t.status || t.sub_status)
                    return (
                      <tr key={t.id} className="hover:bg-surface-50/70 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <AcademyAvatar src={t.logoUrl} name={t.name} size="md" fallback="EM" />
                            <div className="min-w-0">
                              <p className="content-item-title truncate">{t.name}</p>
                              {t.slug && <p className="content-meta truncate">{t.slug}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center tabular-nums font-medium text-surface-700">
                          {t.usersCount}
                        </td>
                        <td className="px-4 py-3.5 text-center tabular-nums font-medium text-surface-700">
                          {t.coursesCount}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className="badge-primary">{formatPlan(t.plan_code)}</span>
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <span className={st.badge}>{st.label}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-2">
                            {renderTenantActions(t)}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTenants.map((t) => {
              const st = formatStatus(t.status || t.sub_status)
              return (
                <div key={t.id} className="card p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AcademyAvatar src={t.logoUrl} name={t.name} size="lg" fallback="EM" />
                      <div className="min-w-0">
                        <p className="content-item-title truncate">{t.name}</p>
                        {t.slug && <p className="content-meta truncate">{t.slug}</p>}
                      </div>
                    </div>
                    <span className={st.badge}>{st.label}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-surface-50 p-3 text-center">
                    <div>
                      <p className="text-sm font-bold text-surface-900 tabular-nums">{t.usersCount}</p>
                      <p className="content-meta">Usuarios</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-surface-900 tabular-nums">{t.coursesCount}</p>
                      <p className="content-meta">Cursos</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-primary-700">{formatPlan(t.plan_code)}</p>
                      <p className="content-meta">Plan</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {renderTenantActions(t, true)}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="card divide-y divide-surface-100">
            {filteredTenants.map((t) => {
              const st = formatStatus(t.status || t.sub_status)
              return (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-surface-50/70">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <AcademyAvatar src={t.logoUrl} name={t.name} size="lg" fallback="EM" />
                    <div className="min-w-0 flex-1">
                      <p className="content-item-title truncate">{t.name}</p>
                      <p className="content-meta">
                        {t.usersCount} usuarios · {t.coursesCount} cursos · Plan {formatPlan(t.plan_code)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={st.badge}>{st.label}</span>
                    {renderTenantActions(t)}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {totalTenantsCount > TENANTS_PAGE_SIZE && (
          <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm text-surface-500">
            <span>
              Mostrando {Math.min((page - 1) * TENANTS_PAGE_SIZE + 1, totalTenantsCount)}–
              {Math.min(page * TENANTS_PAGE_SIZE, totalTenantsCount)} de {totalTenantsCount} · Página {page} de {totalTenantPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-50 cursor-pointer"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={page >= totalTenantPages}
                onClick={() => setPage((p) => Math.min(totalTenantPages, p + 1))}
                className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-50 cursor-pointer"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}

        <AcademyConfirmModal
          open={dialogState.open}
          title={dialogState.title}
          message={dialogState.message}
          variant={dialogState.variant}
          confirmLabel={dialogState.confirmLabel}
          hideCancel={dialogState.hideCancel}
          loading={dialogLoading}
          onCancel={() => {
            if (!dialogLoading) setDialogState((prev) => ({ ...prev, open: false }))
          }}
          onConfirm={async () => {
            const action = dialogState.onConfirm
            if (!action) {
              setDialogState((prev) => ({ ...prev, open: false }))
              return
            }
            setDialogLoading(true)
            try {
              await action()
            } finally {
              setDialogLoading(false)
            }
          }}
        />

        {showNewCompanyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
            <div className="card w-full max-w-lg bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-surface-900">Nueva empresa</h3>
                    <p className="content-meta">Alta directa activa con suscripción a Academy</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewCompanyModal(false)}
                  className="rounded-lg p-1.5 text-surface-400 hover:bg-surface-100 hover:text-surface-700 transition cursor-pointer"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {createdCompanyResult ? (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                    <div className="text-sm text-emerald-900">
                      <p className="font-bold">Empresa "{createdCompanyResult.tenantName}" creada y activada</p>
                      <p className="mt-0.5 text-xs text-emerald-700">
                        Slug: <span className="font-semibold">{createdCompanyResult.slug}</span> · Estado: Activo
                      </p>
                    </div>
                  </div>

                  {createdCompanyResult.withPassword && createdCompanyResult.email && createdCompanyResult.password ? (() => {
                    const companyCredentialsMessage = buildCredentialsMessage(
                      createdCompanyResult.adminName?.trim() || 'Administrador',
                      createdCompanyResult.email,
                      createdCompanyResult.password,
                      '/academy/app/admin'
                    )

                    return (
                      <div className="rounded-xl border border-surface-200 bg-surface-50 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-surface-500">
                            Credenciales de acceso (Admin)
                          </p>
                          <div className="flex items-center gap-2">
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(companyCredentialsMessage)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 hover:border-emerald-400"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(companyCredentialsMessage)
                                setCopiedCompanyCreds(true)
                                window.setTimeout(() => setCopiedCompanyCreds(false), 2000)
                              }}
                              className="btn-secondary text-xs px-2.5 py-1 inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              {copiedCompanyCreds ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copiar
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="rounded-lg border border-surface-200 bg-white p-3.5 text-sm text-surface-800 whitespace-pre-wrap leading-relaxed break-words">
                          {companyCredentialsMessage}
                        </div>
                      </div>
                    )
                  })() : (
                    <div className="rounded-xl border border-surface-200 bg-surface-50 p-4 text-xs text-surface-600">
                      Empresa creada sin administrador inicial. Puedes asignar usuarios desde la pestaña Personal.
                    </div>
                  )}

                  <div className="rounded-xl border border-surface-200 bg-white p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-surface-500">
                      Links de acceso directo
                    </p>
                    {[
                      {
                        key: 'app',
                        label: 'Link App Academy',
                        url: `${window.location.origin}/login?redirect=/academy/app/admin`,
                      },
                      {
                        key: 'hub',
                        label: 'Link Panel Hub',
                        url: `${window.location.origin}/login?redirect=/hub/panel`,
                      },
                    ].map((linkItem) => (
                      <div key={linkItem.key} className="flex items-center justify-between gap-2 rounded-lg border border-surface-100 bg-surface-50 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-surface-700">{linkItem.label}</p>
                          <p className="truncate text-xs text-surface-500">{linkItem.url}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(linkItem.url)
                            setCopiedCompanyLink(linkItem.key)
                            window.setTimeout(() => setCopiedCompanyLink(null), 2000)
                          }}
                          className="btn-secondary shrink-0 text-xs px-2.5 py-1 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedCompanyLink === linkItem.key ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copiar
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNewCompanyModal(false)}
                      className="btn-primary cursor-pointer"
                    >
                      Listo
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateCompany} className="space-y-4">
                  {newCompanyError && (
                    <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
                      {newCompanyError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">
                        Nombre de la empresa *
                      </label>
                      <input
                        type="text"
                        required
                        value={newCompanyForm.name}
                        onChange={(e) => {
                          const name = e.target.value
                          setNewCompanyForm((prev) => ({
                            ...prev,
                            name,
                            slug: prev.slugEdited ? prev.slug : slugifyCompanyName(name),
                          }))
                        }}
                        className="input-field"
                        placeholder="Ej. Instituto Qaway"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">
                        Slug *
                      </label>
                      <input
                        type="text"
                        required
                        value={newCompanyForm.slug}
                        onChange={(e) => {
                          const raw = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, '')
                          setNewCompanyForm((prev) => ({
                            ...prev,
                            slug: raw,
                            slugEdited: raw.length > 0,
                          }))
                        }}
                        className="input-field"
                        placeholder="ej-instituto-qaway"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Plan</label>
                      <AcademySelect
                        ariaLabel="Plan de la empresa"
                        value={newCompanyForm.plan}
                        onChange={(val) => setNewCompanyForm((prev) => ({ ...prev, plan: val }))}
                        options={[
                          { value: 'basico', label: 'Básico' },
                          { value: 'intermedio', label: 'Intermedio' },
                          { value: 'premium', label: 'Premium' },
                        ]}
                      />
                    </div>
                    <div className="flex items-center sm:pt-6">
                      <label className="inline-flex items-center gap-2 text-sm font-medium text-surface-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={newCompanyForm.withPassword}
                          onChange={(e) =>
                            setNewCompanyForm((prev) => ({ ...prev, withPassword: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span>Alta con contraseña</span>
                      </label>
                    </div>
                  </div>

                  {newCompanyForm.withPassword && (
                    <>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-sm font-medium text-surface-700 mb-1 whitespace-nowrap">
                            Nombre del administrador *
                          </label>
                          <input
                            type="text"
                            required
                            value={newCompanyForm.fullName}
                            onChange={(e) =>
                              setNewCompanyForm((prev) => ({ ...prev, fullName: e.target.value }))
                            }
                            className="input-field"
                            placeholder="Ej. María López"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-surface-700 mb-1 whitespace-nowrap">
                            DNI del administrador *
                          </label>
                          <input
                            type="text"
                            required
                            inputMode="numeric"
                            maxLength={8}
                            value={newCompanyForm.dni}
                            onChange={(e) =>
                              setNewCompanyForm((prev) => ({
                                ...prev,
                                dni: e.target.value.replace(/\D/g, '').slice(0, 8),
                              }))
                            }
                            className="input-field"
                            placeholder="Ej. 71234568"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-surface-700 mb-1">
                          Correo electrónico <span className="text-surface-400 font-normal">(opcional)</span>
                        </label>
                        <input
                          type="email"
                          value={newCompanyForm.email}
                          onChange={(e) =>
                            setNewCompanyForm((prev) => ({ ...prev, email: e.target.value }))
                          }
                          className="input-field"
                          placeholder="correo@empresa.com"
                        />
                        <p className="mt-1.5 text-xs text-surface-500">
                          Si queda vacío se generará {(newCompanyForm.dni || '<dni>')}@{(newCompanyForm.slug || '<slug>')}.local · La contraseña inicial será el DNI.
                        </p>
                      </div>
                    </>
                  )}

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowNewCompanyModal(false)}
                      className="btn-secondary cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={creatingCompany}
                      className="btn-primary cursor-pointer disabled:opacity-50"
                    >
                      {creatingCompany ? 'Creando empresa...' : 'Crear empresa'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6 min-w-0">
      {/* Cabecera estándar */}
      {!embedded && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
              <UsersIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="section-title">Personal</h1>
              <p className="section-subtitle">
                Gestiona el equipo, docentes y administradores de la empresa.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateError('')
              setModalTenantId('')
              setCreateForm((prev) => ({
                ...prev,
                role: 'editor',
              }))
              setShowCreateModal(true)
            }}
            className="btn-primary text-sm self-start sm:self-auto cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Nuevo Usuario
          </button>
        </div>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <AcademyKpiCard
          icon={<UsersIcon className="h-5 w-5" />}
          iconClassName="bg-primary-50 text-primary-600"
          value={kpis.total}
          label="Total personal"
        />
        <AcademyKpiCard
          icon={<GraduationCap className="h-5 w-5" />}
          iconClassName="bg-amber-50 text-amber-600"
          value={kpis.teachers}
          label="Docentes"
        />
        <AcademyKpiCard
          icon={<UserCog className="h-5 w-5" />}
          iconClassName="bg-sky-50 text-sky-600"
          value={kpis.editorsSupport}
          label="Editores / Soporte"
        />
        <AcademyKpiCard
          icon={<ShieldCheck className="h-5 w-5" />}
          iconClassName="bg-red-50 text-red-600"
          value={kpis.admins}
          label="Admins"
        />
        <AcademyKpiCard
          icon={<UserCheck className="h-5 w-5" />}
          iconClassName="bg-emerald-50 text-emerald-600"
          value={kpis.active}
          label="Activos"
        />
      </section>

      {/* Credenciales provisionales */}
      {credsBanner}

      {!isGlobalTenantsView && isPlatformAdmin && !tenantId && !selectedTenantId && (
        <div className="rounded-xl border border-primary-100 bg-primary-50/70 px-4 py-3 text-sm text-surface-700">
          Estás en vista Global: se muestra el personal de todas las empresas. Al crear un usuario podrás elegir su empresa.
        </div>
      )}

      {/* Barra de filtros fuera de tarjeta (estándar Courses.tsx) */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {[
            { id: 'all' as const, label: 'Todos', count: staffUsers.length },
            { id: 'active' as const, label: 'Activos', count: staffUsers.filter((u) => u.status === 'active').length },
            { id: 'suspended' as const, label: 'Suspendidos', count: staffUsers.filter((u) => u.status === 'suspended').length },
          ].map((tab) => {
            const active = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatusFilter(tab.id)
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
              placeholder="Buscar por nombre o correo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-surface-300 bg-white pl-10 pr-3 text-[13px] text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
            />
          </div>
          {!isGlobalTenantsView && isPlatformAdmin && !tenantId && (
            <div className="w-full sm:w-52 shrink-0" onClick={ensureTenantsLoaded}>
              <AcademySelect
                ariaLabel="Filtrar por empresa"
                searchable
                searchPlaceholder="Buscar empresa..."
                placeholder="Todos (Global)"
                value={selectedTenantId}
                onChange={(v) => {
                  setSelectedTenantId(v)
                  setPage(1)
                }}
                options={[
                  { value: '', label: 'Todos (Global)' },
                  ...tenantOptions,
                ]}
              />
            </div>
          )}
          <div className="w-full sm:w-44 shrink-0">
            <AcademySelect
              ariaLabel="Filtrar por rol"
              value={roleFilter}
              onChange={(v) => {
                setRoleFilter(v)
                setPage(1)
              }}
              options={[
                { value: 'all', label: 'Todos los perfiles' },
                ...STAFF_ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })),
              ]}
            />
          </div>
          <AcademyViewModeToggle value={viewMode} onChange={setViewMode} />
          {embedded && (
            <button
              type="button"
              onClick={() => {
                setCreateError('')
                setModalTenantId('')
                setShowCreateModal(true)
              }}
              className="btn-primary text-sm shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Nuevo Usuario
            </button>
          )}
        </div>
      </div>

      {/* Contenido en 3 modos: tabla | cuadrícula | lista */}
      {filtered.length === 0 ? (
        <div className="card p-12 text-center text-sm text-surface-400">
          {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
              <div key={`${s.id}-${s.tenant_id || 'global'}`} className="card acad-kpi-card overflow-hidden flex flex-col justify-between">
                <div className="relative bg-gradient-to-br from-primary-50/80 via-surface-50 to-white border-b border-surface-100 p-5">
                  <div className="flex items-center gap-3.5 pr-20">
                    <UserAvatar
                      name={s.full_name || s.email}
                      avatarUrl={s.avatar_url}
                      role={s.role}
                      sizeClass="h-14 w-14 text-base"
                    />
                    <div className="min-w-0">
                      <p className="content-item-title truncate">{s.full_name || '—'}</p>
                      {s.email && <p className="content-meta truncate">{s.email}</p>}
                    </div>
                  </div>
                  <span className={`absolute top-4 right-4 ${s.status === 'suspended' ? 'badge-danger' : 'badge-success'}`}>
                    {s.status === 'suspended' ? 'Suspendido' : 'Activo'}
                  </span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="content-meta">Rol</span>
                    <span className={ROLE_COLOR[s.role] || 'badge-primary'}>{ROLE_LABEL[s.role] || s.role}</span>
                  </div>
                  {!effectiveTenantId && (
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="content-meta">Empresa</span>
                      <span className="badge bg-surface-100 text-surface-700 border border-surface-200 truncate max-w-[180px]">
                        {s.tenant_name || 'Global'}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-surface-100 pt-3">
                    <span className="content-meta">
                      {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : '—'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(academyRoutes.adminUserDetail(s.id))}
                        data-tooltip="Ver ficha"
                        aria-label="Ver ficha"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={resetting === s.id}
                        onClick={() => handleResetPassword(s.id, s.full_name, s.email)}
                        data-tooltip="Resetear clave"
                        aria-label="Resetear clave"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-50"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingStatus === s.id || (!effectiveTenantId && !s.tenant_id)}
                        onClick={() => handleToggleStatus(s.id, s.full_name, s.status, s.tenant_id || undefined)}
                        data-tooltip={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                        aria-label={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                          s.status === 'suspended'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-surface-200 bg-white text-surface-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                        }`}
                      >
                        {s.status === 'suspended' ? <UserCheck className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="card divide-y divide-surface-100">
          {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
            <div key={`${s.id}-${s.tenant_id || 'global'}`} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-surface-50/70">
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <UserAvatar
                  name={s.full_name || s.email}
                  avatarUrl={s.avatar_url}
                  role={s.role}
                  sizeClass="h-12 w-12 text-sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="content-item-title truncate">{s.full_name || '—'}</p>
                    <span className={ROLE_COLOR[s.role] || 'badge-primary'}>{ROLE_LABEL[s.role] || s.role}</span>
                    {!effectiveTenantId && (
                      <span className="badge bg-surface-100 text-surface-700 border border-surface-200">
                        {s.tenant_name || 'Global'}
                      </span>
                    )}
                    <span className={s.status === 'suspended' ? 'badge-danger' : 'badge-success'}>
                      {s.status === 'suspended' ? 'Suspendido' : 'Activo'}
                    </span>
                  </div>
                  <p className="content-meta truncate mt-0.5">
                    {s.email || '—'} · Registro {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : '—'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(academyRoutes.adminUserDetail(s.id))}
                  data-tooltip="Ver ficha"
                  aria-label="Ver ficha"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={resetting === s.id}
                  onClick={() => handleResetPassword(s.id, s.full_name, s.email)}
                  data-tooltip="Resetear clave"
                  aria-label="Resetear clave"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={togglingStatus === s.id || (!effectiveTenantId && !s.tenant_id)}
                  onClick={() => handleToggleStatus(s.id, s.full_name, s.status, s.tenant_id || undefined)}
                  data-tooltip={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                  aria-label={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                    s.status === 'suspended'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'border-surface-200 bg-white text-surface-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                  }`}
                >
                  {s.status === 'suspended' ? <UserCheck className="h-4 w-4" /> : <UserX className="h-4 w-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
      /* Tabla principal */
      <div className="card overflow-hidden">

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="border-b border-surface-200 uppercase tracking-wider">
              <tr>
                <th className="text-left px-5 py-3.5">Personal</th>
                {!effectiveTenantId && <th className="text-left px-4 py-3.5">Empresa</th>}
                <th className="text-center px-4 py-3.5">Rol</th>
                <th className="text-left px-4 py-3.5">Registro</th>
                <th className="text-right px-5 py-3.5">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((s) => (
                <tr key={`${s.id}-${s.tenant_id || 'global'}`} className="hover:bg-surface-50/70 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <AcademyAvatar
                        src={s.avatar_url}
                        name={s.full_name || s.email || 'Usuario'}
                        size="md"
                        tone={roleToAvatarTone(s.role)}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="content-item-title truncate">{s.full_name || '—'}</p>
                          <span className={s.status === 'suspended' ? 'badge-danger' : 'badge-success'}>
                            {s.status === 'suspended' ? 'Suspendido' : 'Activo'}
                          </span>
                        </div>
                        {s.email && <p className="content-meta truncate">{s.email}</p>}
                      </div>
                    </div>
                  </td>
                  {!effectiveTenantId && (
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="badge bg-surface-100 text-surface-700 border border-surface-200">
                        {s.tenant_name || 'Global'}
                      </span>
                    </td>
                  )}
                  <td className="px-4 py-3.5 text-center whitespace-nowrap">
                    <span className={ROLE_COLOR[s.role] || 'badge-primary'}>
                      {ROLE_LABEL[s.role] || s.role}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {s.created_at ? new Date(s.created_at).toLocaleDateString('es-PE') : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(academyRoutes.adminUserDetail(s.id))}
                        data-tooltip="Ver ficha"
                        aria-label="Ver ficha"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={resetting === s.id}
                        onClick={() => handleResetPassword(s.id, s.full_name, s.email)}
                        data-tooltip="Resetear clave"
                        aria-label="Resetear clave"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-600 transition-colors hover:bg-surface-50 hover:text-primary-600 cursor-pointer disabled:opacity-50"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingStatus === s.id || (!effectiveTenantId && !s.tenant_id)}
                        onClick={() => handleToggleStatus(s.id, s.full_name, s.status, s.tenant_id || undefined)}
                        data-tooltip={
                          !effectiveTenantId && !s.tenant_id
                            ? 'Usuario global sin empresa asignada'
                            : s.status === 'suspended'
                              ? 'Habilitar acceso'
                              : 'Deshabilitar acceso'
                        }
                        aria-label={s.status === 'suspended' ? 'Habilitar acceso' : 'Deshabilitar acceso'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                          s.status === 'suspended'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-surface-200 bg-white text-surface-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                        }`}
                      >
                        {s.status === 'suspended' ? (
                          <UserCheck className="h-4 w-4" />
                        ) : (
                          <UserX className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="p-12 text-center text-sm text-surface-400">
            {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
          </div>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-surface-200 px-5 py-3 text-sm text-surface-500">
            <span>
              Mostrando {Math.min((page - 1) * PAGE_SIZE + 1, filtered.length)}–
              {Math.min(page * PAGE_SIZE, filtered.length)} de {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={page * PAGE_SIZE >= filtered.length}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Modal Nuevo Usuario */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-900/50 backdrop-blur-sm p-4">
          <div className="card w-full max-w-md bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-surface-900 mb-4">Crear Nuevo Usuario</h3>
            {createError && (
              <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{createError}</div>
            )}
            <form onSubmit={handleCreateUser} className="space-y-4">
              {!effectiveTenantId && (
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Empresa</label>
                  <AcademySelect
                    ariaLabel="Empresa del usuario"
                    searchable
                    searchPlaceholder="Buscar empresa..."
                    emptyMessage="No hay empresas activas"
                    placeholder="Selecciona una empresa..."
                    value={modalTenantId}
                    onChange={(val) => setModalTenantId(val)}
                    options={tenantOptions}
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Nombre completo</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                  className="input-field"
                  placeholder="Nombre del usuario"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium text-surface-700">
                    {createForm.internalMode ? 'Usuario / DNI interno' : 'Email'}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCreateForm((prev) => ({
                        ...prev,
                        internalMode: !prev.internalMode,
                      }))
                    }
                    className="text-xs font-semibold text-primary-600 hover:text-primary-700 cursor-pointer"
                  >
                    {createForm.internalMode ? 'Usar correo real' : 'Crear sin correo (acceso interno)'}
                  </button>
                </div>
                {createForm.internalMode ? (
                  <>
                    <input
                      type="text"
                      required
                      value={createForm.internalCode}
                      onChange={(e) => setCreateForm({ ...createForm, internalCode: e.target.value })}
                      className="input-field"
                      placeholder="Ej. 71234567 o docente.demo"
                    />
                    <p className="mt-1 content-meta">
                      Acceso generado:{' '}
                      <span className="font-semibold text-surface-700">
                        {(createForm.internalCode
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .toLowerCase()
                          .replace(/[^a-z0-9._-]+/g, '') || 'usuario')}
                        @{activeTenantSlug}.qaway.local
                      </span>
                    </p>
                  </>
                ) : (
                  <input
                    type="email"
                    required
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                    className="input-field"
                    placeholder="usuario@empresa.com"
                  />
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Rol de equipo</label>
                <AcademySelect
                  ariaLabel="Rol del nuevo usuario"
                  value={createForm.role}
                  onChange={(val) => setCreateForm({ ...createForm, role: val })}
                  options={editableStaffRoleOptions.map((opt) => ({ value: opt.value, label: opt.label }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">Contraseña</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  className="input-field"
                  placeholder="Mínimo 8 caracteres"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">
                  Cancelar
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? 'Creando...' : 'Crear Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AcademyConfirmModal
        open={dialogState.open}
        title={dialogState.title}
        message={dialogState.message}
        variant={dialogState.variant}
        confirmLabel={dialogState.confirmLabel}
        hideCancel={dialogState.hideCancel}
        loading={dialogLoading}
        onCancel={() => {
          if (!dialogLoading) setDialogState((prev) => ({ ...prev, open: false }))
        }}
        onConfirm={async () => {
          const action = dialogState.onConfirm
          if (!action) {
            setDialogState((prev) => ({ ...prev, open: false }))
            return
          }
          setDialogLoading(true)
          try {
            await action()
          } finally {
            setDialogLoading(false)
          }
        }}
      />
    </div>
  )
}
