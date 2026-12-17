import { useState, useRef, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Globe,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Tags,
  Trash2,
  Upload,
  User as UserIcon,
  UserCircle2,
  UserRoundCog,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import AcademySelect, { type AcademySelectOption } from '@/components/common/AcademySelect'
import { PAISES } from '../../../../../../config/paises'
import { esImagenPermitida, optimizarAvatar } from '../../../../y-librerías/services/imageOptimization'
import UpdatePasswordCard from '../../../../../../components/auth/UpdatePasswordCard'
import { lazy, Suspense } from 'react'
import { isSuperAdmin } from '../../../../../../config/auth'
const AdminStudents = lazy(() => import('../admin/Students'))
const AdminTeachers = lazy(() => import('../admin/Teachers'))
const AdminCategories = lazy(() => import('../admin/Categories'))
const AdminPermissions = lazy(() => import('../admin/Permissions'))

type SettingsSection =
  | 'perfil'
  | 'notificaciones'
  | 'preferencias'
  | 'seguridad'
  | 'integraciones'
  | 'admin-estudiantes'
  | 'admin-docentes'
  | 'admin-categorias'
  | 'admin-permisos'

interface PaisOption {
  nombre: string
  codigo: string
  dial: string
  minDigitos?: number | null
  maxDigitos?: number | null
}

interface QawayPrefs {
  idioma: string
  zona_horaria: string
  notif_email: boolean
  notif_plataforma: boolean
  notif_push: boolean
}

interface AcademicMeta {
  profesion: string
  nivel_experiencia: string
  areas_interes: string[]
}

const DEFAULT_PREFS: QawayPrefs = {
  idioma: 'es',
  zona_horaria: 'America/Lima',
  notif_email: true,
  notif_plataforma: true,
  notif_push: false,
}

const DEFAULT_ACADEMIC: AcademicMeta = {
  profesion: '',
  nivel_experiencia: 'Intermedio',
  areas_interes: ['Tecnología', 'Datos', 'Productividad'],
}

const PAISES_LIST = PAISES as PaisOption[]

const LEVEL_OPTIONS: AcademySelectOption[] = [
  { value: 'Principiante', label: 'Principiante' },
  { value: 'Intermedio', label: 'Intermedio' },
  { value: 'Avanzado', label: 'Avanzado' },
]

const LANGUAGE_OPTIONS: AcademySelectOption[] = [
  { value: 'es', label: 'Español (Latinoamérica)' },
  { value: 'en', label: 'English' },
]

const TIMEZONE_OPTIONS: AcademySelectOption[] = [
  { value: 'America/Lima', label: 'America/Lima (UTC-5)' },
  { value: 'America/Bogota', label: 'America/Bogota (UTC-5)' },
  { value: 'America/Mexico_City', label: 'America/Mexico_City (UTC-6)' },
  { value: 'America/Santiago', label: 'America/Santiago (UTC-4)' },
  { value: 'America/Argentina/Buenos_Aires', label: 'America/Buenos_Aires (UTC-3)' },
  { value: 'Europe/Madrid', label: 'Europe/Madrid (UTC+1)' },
]

const SUBNAV_ITEMS: { id: SettingsSection; label: string; icon: typeof UserIcon }[] = [
  { id: 'perfil', label: 'Mi perfil', icon: UserCircle2 },
  { id: 'notificaciones', label: 'Notificaciones', icon: Bell },
  { id: 'preferencias', label: 'Preferencias', icon: SlidersHorizontal },
  { id: 'seguridad', label: 'Seguridad', icon: ShieldCheck },
  { id: 'integraciones', label: 'Integraciones', icon: Link2 },
]

function parsePhoneWithCountry(rawPhone: string): { dial: string; localDigits: string; countryName: string } {
  const raw = rawPhone.trim()
  const digitsOnly = raw.replace(/\D/g, '')
  const matchPais = PAISES_LIST.find((p) => {
    const dialDigits = p.dial.replace(/\D/g, '')
    const maxD = p.maxDigitos ?? 15
    return raw.startsWith(p.dial) || (digitsOnly.length > maxD && digitsOnly.startsWith(dialDigits))
  })
  const selected = matchPais || PAISES_LIST[0]
  const dial = selected.dial
  const dialDigits = dial.replace(/\D/g, '')
  const localDigits = raw.startsWith(dial)
    ? raw.slice(dial.length).replace(/\D/g, '')
    : digitsOnly.length > (selected.maxDigitos ?? 9) && digitsOnly.startsWith(dialDigits)
      ? digitsOnly.slice(dialDigits.length)
      : digitsOnly
  return { dial, localDigits, countryName: selected.nombre }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  }
  return (name.trim().slice(0, 2) || 'Q').toUpperCase()
}

function formatMemberSince(isoDate?: string): string {
  if (!isoDate) return 'Reciente'
  try {
    return new Intl.DateTimeFormat('es-PE', { month: 'short', year: 'numeric' }).format(new Date(isoDate))
  } catch {
    return 'Reciente'
  }
}

export default function Settings() {
  const { user, profile, refreshProfile, signInWithOAuth } = useAuth()
  const [searchParams] = useSearchParams()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [activeSection, setActiveSection] = useState<SettingsSection>('perfil')
  const [editingSection, setEditingSection] = useState<SettingsSection | null>(null)

  useEffect(() => {
    const requested = searchParams.get('seccion') as SettingsSection | null
    if (requested && SUBNAV_ITEMS.some((s) => s.id === requested)) {
      setActiveSection(requested)
    }
  }, [searchParams])

  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [country, setCountry] = useState('Perú')
  const [dialCode, setDialCode] = useState('+51')
  const [phoneLocal, setPhoneLocal] = useState('')
  const [prefs, setPrefs] = useState<QawayPrefs>(DEFAULT_PREFS)
  const [academic, setAcademic] = useState<AcademicMeta>(DEFAULT_ACADEMIC)
  const [newInterest, setNewInterest] = useState('')
  const [addingInterest, setAddingInterest] = useState(false)

  const [avatarUrl, setAvatarUrl] = useState('')
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false)

  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const dialOptions = useMemo<AcademySelectOption[]>(() => {
    const seen = new Set<string>()
    return PAISES_LIST.filter((p) => {
      if (seen.has(p.dial)) return false
      seen.add(p.dial)
      return true
    }).map((p) => ({
      value: p.dial,
      label: `${p.dial} (${p.codigo})`,
      searchText: `${p.nombre} ${p.codigo} ${p.dial}`,
    }))
  }, [])

  const countryOptions = useMemo<AcademySelectOption[]>(
    () =>
      PAISES_LIST.map((p) => ({
        value: p.nombre,
        label: p.nombre,
        searchText: `${p.nombre} ${p.codigo} ${p.dial}`,
      })),
    []
  )

  function hydrateFromSource() {
    const resolvedName = profile?.full_name || String(user?.user_metadata?.full_name || '')
    setFullName(resolvedName)
    setBio(profile?.bio || '')
    setAvatarUrl(profile?.avatar_url || String(user?.user_metadata?.avatar_url || ''))

    const rawPhone = profile?.phone || user?.phone || ''
    const parsed = parsePhoneWithCountry(rawPhone)
    setDialCode(parsed.dial)
    setPhoneLocal(parsed.localDigits)

    const metaCountry =
      typeof user?.user_metadata?.country === 'string'
        ? user.user_metadata.country
        : typeof user?.user_metadata?.location === 'string' && user.user_metadata.location
          ? user.user_metadata.location
          : parsed.countryName
    setCountry(metaCountry)

    const savedPrefs = user?.user_metadata?.qaway_prefs
    if (savedPrefs && typeof savedPrefs === 'object') {
      const p = savedPrefs as Partial<QawayPrefs> & { notificaciones?: boolean }
      setPrefs({
        idioma: p.idioma || DEFAULT_PREFS.idioma,
        zona_horaria: p.zona_horaria || DEFAULT_PREFS.zona_horaria,
        notif_email: p.notif_email ?? p.notificaciones ?? DEFAULT_PREFS.notif_email,
        notif_plataforma: p.notif_plataforma ?? p.notificaciones ?? DEFAULT_PREFS.notif_plataforma,
        notif_push: p.notif_push ?? DEFAULT_PREFS.notif_push,
      })
    } else {
      setPrefs(DEFAULT_PREFS)
    }

    const savedAcad = user?.user_metadata?.acad_info
    if (savedAcad && typeof savedAcad === 'object') {
      const a = savedAcad as Partial<AcademicMeta>
      setAcademic({
        profesion: a.profesion ?? DEFAULT_ACADEMIC.profesion,
        nivel_experiencia: a.nivel_experiencia || DEFAULT_ACADEMIC.nivel_experiencia,
        areas_interes: Array.isArray(a.areas_interes) ? a.areas_interes : DEFAULT_ACADEMIC.areas_interes,
      })
    } else {
      setAcademic(DEFAULT_ACADEMIC)
    }
  }

  useEffect(() => {
    hydrateFromSource()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.full_name, profile?.bio, profile?.avatar_url, profile?.phone, user])

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const selectedPais = PAISES_LIST.find((p) => p.dial === dialCode) || PAISES_LIST[0]
  const minDigits = selectedPais?.minDigitos ?? 7
  const maxDigits = selectedPais?.maxDigitos ?? 15
  const cleanPhoneDigits = phoneLocal.replace(/\D/g, '')
  const phoneValid =
    !cleanPhoneDigits || (cleanPhoneDigits.length >= minDigits && cleanPhoneDigits.length <= maxDigits)

  const displayedAvatar = pendingPhoto ? previewUrl : photoRemoved ? '' : avatarUrl
  const displayName = fullName.trim() || profile?.full_name || user?.email?.split('@')[0] || 'Usuario Qaway'

  const roleLabel =
    Boolean(user?.email && isSuperAdmin(user.email)) || Boolean(user?.user_metadata?.is_platform_admin)
      ? 'Admin plataforma'
      : profile?.role === 'admin'
        ? 'Administrador'
        : profile?.role === 'teacher'
          ? 'Docente'
          : 'Estudiante'

  const isAdminOrSupport =
    Boolean(user?.email && isSuperAdmin(user.email)) ||
    profile?.role === 'admin' ||
    profile?.role === 'support'

  const connectedProviders = Array.isArray(user?.app_metadata?.providers)
    ? (user.app_metadata.providers as string[])
    : user?.identities?.map((i) => i.provider) || []

  const isEditingPerfil = editingSection === 'perfil'
  const isEditingNotif = editingSection === 'notificaciones'
  const isEditingPrefs = editingSection === 'preferencias'

  const inputBaseClass =
    'block min-h-[42px] w-full rounded-lg border px-3.5 py-2 text-[15px] leading-normal tracking-normal transition-colors'
  const inputEditableClass =
    'border-surface-300 bg-white text-surface-900 placeholder:text-surface-400 focus:border-primary-600 focus:outline-none focus:ring-3 focus:ring-primary-600/15'
  const inputLockedClass =
    'cursor-not-allowed border-surface-200 bg-surface-100 text-surface-500 placeholder:text-surface-400'

  function showSuccessBanner(msg: string) {
    setSavedMsg(msg)
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    savedTimerRef.current = setTimeout(() => setSavedMsg(''), 3500)
  }

  function handleCancelEditing() {
    hydrateFromSource()
    setAddingInterest(false)
    setNewInterest('')
    setError('')
    setEditingSection(null)
  }

  function handleSelectSection(next: SettingsSection) {
    if (editingSection && editingSection !== next) {
      hydrateFromSource()
      setAddingInterest(false)
      setNewInterest('')
      setEditingSection(null)
    }
    setActiveSection(next)
    setError('')
  }

  async function uploadOptimizedAvatar(file: File, userId: string): Promise<string> {
    const optimized = await optimizarAvatar(file)
    const path = `avatars/${userId}.webp`
    const { error: uploadError } = await supabase.storage.from('avatars').upload(path, optimized.blob, {
      upsert: true,
      contentType: 'image/webp',
      cacheControl: '3600',
    })
    if (uploadError) {
      throw new Error(`No se pudo subir la foto a Storage: ${uploadError.message}`)
    }
    const { data: publicData } = supabase.storage.from('avatars').getPublicUrl(path)
    return `${publicData.publicUrl}?v=${Date.now()}`
  }

  async function syncAvatarToDatabases(nextAvatarUrl: string | null) {
    if (!user?.id) return
    const nextMeta = {
      ...(user.user_metadata || {}),
      avatar_url: nextAvatarUrl,
    }
    const [authRes, usersRes, acadRes] = await Promise.all([
      supabase.auth.updateUser({ data: nextMeta }),
      supabase.from('core_users').update({ avatar_url: nextAvatarUrl }).eq('id', user.id),
      supabase.from('acad_profiles').update({ avatar_url: nextAvatarUrl }).eq('id', user.id),
    ])
    if (authRes.error) throw authRes.error
    if (usersRes.error) throw usersRes.error
    if (acadRes.error) throw acadRes.error
  }

  async function processAvatarFile(file: File) {
    if (!user?.id || !isEditingPerfil) return
    if (!esImagenPermitida(file)) {
      setError('Formato no soportado. Usa PNG, JPG o WebP de hasta 10 MB.')
      return
    }

    setError('')
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    const localPreview = URL.createObjectURL(file)
    setPreviewUrl(localPreview)
    setPendingPhoto(file)
    setPhotoRemoved(false)

    setPhotoSaving(true)
    try {
      const finalUrl = await uploadOptimizedAvatar(file, user.id)
      await syncAvatarToDatabases(finalUrl)
      setAvatarUrl(finalUrl)
      setPendingPhoto(null)
      URL.revokeObjectURL(localPreview)
      setPreviewUrl('')
      await refreshProfile()
      showSuccessBanner('Foto de perfil actualizada')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la foto de perfil')
    } finally {
      setPhotoSaving(false)
    }
  }

  function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void processAvatarFile(file)
  }

  async function handleRemovePhoto() {
    if (!user?.id || !isEditingPerfil || (!avatarUrl && !pendingPhoto)) return
    setError('')
    setPhotoSaving(true)
    try {
      const { error: removeError } = await supabase.storage.from('avatars').remove([`avatars/${user.id}.webp`])
      if (removeError) {
        throw new Error(`No se pudo eliminar la foto de Storage: ${removeError.message}`)
      }
      await syncAvatarToDatabases(null)
      setAvatarUrl('')
      setPendingPhoto(null)
      setPhotoRemoved(true)
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
        setPreviewUrl('')
      }
      await refreshProfile()
      showSuccessBanner('Foto de perfil eliminada')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la foto')
    } finally {
      setPhotoSaving(false)
    }
  }

  async function persistAllChanges() {
    if (!user?.id) return

    const cleanName = fullName.trim()
    if (!cleanName) {
      setError('El nombre completo es obligatorio.')
      return
    }
    if (!phoneValid) {
      setError(`El teléfono para ${selectedPais.nombre} debe tener entre ${minDigits} y ${maxDigits} dígitos.`)
      return
    }

    setSaving(true)
    setError('')
    setSavedMsg('')

    try {
      const formattedPhone = cleanPhoneDigits ? `${dialCode}${cleanPhoneDigits}` : null
      const cleanBio = bio.trim()

      const nextMeta = {
        ...(user.user_metadata || {}),
        full_name: cleanName,
        country: country.trim(),
        location: country.trim(),
        acad_info: academic,
        qaway_prefs: {
          ...(typeof user.user_metadata?.qaway_prefs === 'object' ? user.user_metadata.qaway_prefs : {}),
          ...prefs,
          notificaciones: prefs.notif_email || prefs.notif_plataforma,
        },
      }

      const [authRes, usersRes, acadRes] = await Promise.all([
        supabase.auth.updateUser({ data: nextMeta }),
        supabase.from('core_users').update({ full_name: cleanName, phone: formattedPhone }).eq('id', user.id),
        supabase.from('acad_profiles').update({ full_name: cleanName, bio: cleanBio }).eq('id', user.id),
      ])

      if (authRes.error) throw authRes.error
      if (usersRes.error) throw usersRes.error
      if (acadRes.error) throw acadRes.error

      await refreshProfile()
      setEditingSection(null)
      setAddingInterest(false)
      showSuccessBanner('Cambios guardados correctamente')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    void persistAllChanges()
  }

  function handleCountryChange(nextCountryName: string) {
    setCountry(nextCountryName)
    const matched = PAISES_LIST.find((p) => p.nombre === nextCountryName)
    if (matched) setDialCode(matched.dial)
  }

  function handleAddInterest() {
    if (!isEditingPerfil) return
    const val = newInterest.trim()
    if (!val) {
      setAddingInterest(false)
      return
    }
    if (!academic.areas_interes.some((a) => a.toLowerCase() === val.toLowerCase())) {
      setAcademic((prev) => ({ ...prev, areas_interes: [...prev.areas_interes, val] }))
    }
    setNewInterest('')
    setAddingInterest(false)
  }

  function handleRemoveInterest(area: string) {
    if (!isEditingPerfil) return
    setAcademic((prev) => ({
      ...prev,
      areas_interes: prev.areas_interes.filter((a) => a !== area),
    }))
  }

  return (
    <div
      data-settings-root
      className="flex flex-col gap-5 lg:h-[calc(100vh-12rem)] lg:overflow-hidden"
    >
      {/* Encabezado fijo (no hace scroll) */}
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-100 bg-primary-50 text-primary-600">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-surface-900">Configuración</h1>
            <p className="text-[15px] leading-snug text-surface-500">
              Personaliza tu experiencia y administra tu cuenta en Qaway Academy
            </p>
          </div>
        </div>

        {savedMsg && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="flex shrink-0 items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[15px] text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Contenedor 2 columnas: Columna 1 fija, SOLO Columna 2 hace scroll */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 lg:flex-row lg:overflow-hidden">
        {/* Columna 1: Panel izquierdo secundario (fijo, sin scroll) */}
        <aside data-settings-nav className="w-full shrink-0 lg:w-64">
          <nav
            aria-label="Secciones de configuración"
            className="flex gap-1 overflow-x-auto rounded-xl border border-surface-200 bg-white p-2 shadow-xs lg:flex-col lg:overflow-visible"
          >
            {SUBNAV_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[15px] transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-primary-50 font-semibold text-primary-700'
                      : 'font-medium text-surface-600 hover:bg-surface-50 hover:text-surface-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary-600' : 'text-surface-400'}`}
                  />
                  <span>{item.label}</span>
                </button>
              )
            })}
            {isAdminOrSupport && (
              <>
                <div className="hidden lg:block my-2 border-t border-surface-100 pt-2.5 px-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400">
                    Administración
                  </span>
                </div>
                {(
                  [
                    { id: 'admin-estudiantes', label: 'Estudiantes', icon: Users },
                    { id: 'admin-docentes', label: 'Docentes', icon: UserRoundCog },
                    { id: 'admin-categorias', label: 'Categorías', icon: Tags },
                    { id: 'admin-permisos', label: 'Permisos', icon: ShieldCheck },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon
                  const isActive = activeSection === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectSection(item.id)}
                      className={`flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-[15px] transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-primary-50 font-semibold text-primary-700'
                          : 'font-medium text-surface-600 hover:bg-surface-50 hover:text-surface-900'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary-600' : 'text-surface-400'}`}
                      />
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </>
            )}
          </nav>
        </aside>

        {/* Columna 2: ÚNICA columna con scroll vertical */}
        <div data-settings-scroll className="min-w-0 flex-1 space-y-6 lg:overflow-y-auto lg:pr-2">
          {activeSection === 'perfil' && (
            <form onSubmit={handleFormSubmit} className="space-y-6 pb-2">
              {/* Resumen compacto + botón Editar (activa toda la sección) */}
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-surface-200 bg-primary-50 text-xl font-bold text-primary-600">
                      {displayedAvatar ? (
                        <img src={displayedAvatar} alt={displayName} className="h-full w-full object-cover" />
                      ) : (
                        <span>{getInitials(displayName)}</span>
                      )}
                    </div>
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-surface-900">{displayName}</h2>
                      <p className="text-[15px] text-surface-500">{user?.email || '—'}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center rounded-full bg-primary-50 px-2.5 py-0.5 text-sm font-semibold text-primary-700">
                          {roleLabel}
                        </span>
                        <span className="text-sm text-surface-400">
                          Miembro desde {formatMemberSince(user?.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <EditSectionControls
                    isEditing={isEditingPerfil}
                    saving={saving}
                    canSave={phoneValid}
                    onEdit={() => setEditingSection('perfil')}
                    onCancel={handleCancelEditing}
                  />
                </div>
              </section>

              {/* Foto de perfil (sin imagen duplicada; solo dropzone) */}
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-surface-900">Foto de perfil</h2>
                    <p className="text-[15px] text-surface-500">
                      Tu imagen se optimiza automáticamente a formato WebP en toda la plataforma.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div
                    role="button"
                    tabIndex={isEditingPerfil ? 0 : -1}
                    aria-disabled={!isEditingPerfil}
                    onClick={() => isEditingPerfil && !photoSaving && fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && isEditingPerfil && !photoSaving) {
                        e.preventDefault()
                        fileInputRef.current?.click()
                      }
                    }}
                    onDragOver={(e) => {
                      if (!isEditingPerfil) return
                      e.preventDefault()
                      setIsDraggingPhoto(true)
                    }}
                    onDragLeave={() => setIsDraggingPhoto(false)}
                    onDrop={(e) => {
                      if (!isEditingPerfil) return
                      e.preventDefault()
                      setIsDraggingPhoto(false)
                      const dropped = e.dataTransfer.files?.[0]
                      if (dropped && !photoSaving) void processAvatarFile(dropped)
                    }}
                    className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                      !isEditingPerfil
                        ? 'cursor-not-allowed border-surface-200 bg-surface-100 text-surface-400'
                        : isDraggingPhoto
                          ? 'cursor-pointer border-primary-500 bg-primary-50/70'
                          : 'cursor-pointer border-surface-300 bg-surface-50/50 hover:border-primary-400 hover:bg-primary-50/30'
                    }`}
                  >
                    {photoSaving ? (
                      <Loader2 className="mb-2 h-6 w-6 animate-spin text-primary-600" />
                    ) : (
                      <Upload className="mb-2 h-6 w-6 text-surface-400" />
                    )}
                    <p className="text-[15px] font-medium text-surface-700">
                      {photoSaving
                        ? 'Optimizando y subiendo imagen...'
                        : isEditingPerfil
                          ? 'Arrastra una imagen o haz clic para subir'
                          : 'Haz clic en Editar para cambiar tu foto de perfil'}
                    </p>
                    <p className="mt-1 text-sm text-surface-400">JPG, PNG o WebP · Máx. 10 MB</p>
                  </div>

                  {(avatarUrl || pendingPhoto) && !photoRemoved && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        disabled={!isEditingPerfil || photoSaving}
                        className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Eliminar foto actual</span>
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Información académica */}
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-surface-900">Información académica</h2>
                    <p className="text-[15px] text-surface-500">
                      Completa tu perfil académico y áreas de interés.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cfg-profession" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Profesión / Ocupación
                    </label>
                    <input
                      id="cfg-profession"
                      type="text"
                      disabled={!isEditingPerfil}
                      value={academic.profesion}
                      onChange={(e) => setAcademic((p) => ({ ...p, profesion: e.target.value }))}
                      placeholder="Ej. Ingeniero de Sistemas, Analista..."
                      className={`${inputBaseClass} ${isEditingPerfil ? inputEditableClass : inputLockedClass}`}
                    />
                  </div>

                  <div>
                    <label htmlFor="cfg-level" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Nivel de experiencia
                    </label>
                    <AcademySelect
                      id="cfg-level"
                      value={academic.nivel_experiencia}
                      options={LEVEL_OPTIONS}
                      disabled={!isEditingPerfil}
                      onChange={(val) => setAcademic((p) => ({ ...p, nivel_experiencia: val }))}
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <span className="mb-2 block text-sm font-semibold text-surface-700">Áreas de interés</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {academic.areas_interes.map((area) => (
                      <span
                        key={area}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium ${
                          isEditingPerfil
                            ? 'border-primary-200 bg-primary-50 text-primary-700'
                            : 'border-surface-200 bg-surface-100 text-surface-600'
                        }`}
                      >
                        <span>{area}</span>
                        {isEditingPerfil && (
                          <button
                            type="button"
                            onClick={() => handleRemoveInterest(area)}
                            aria-label={`Quitar ${area}`}
                            className="rounded-full p-0.5 hover:bg-primary-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </span>
                    ))}

                    {isEditingPerfil && addingInterest && (
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newInterest}
                          onChange={(e) => setNewInterest(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleAddInterest()
                            } else if (e.key === 'Escape') {
                              setAddingInterest(false)
                              setNewInterest('')
                            }
                          }}
                          autoFocus
                          placeholder="Nueva área..."
                          className="rounded-full border border-surface-300 bg-white px-3 py-1 text-sm focus:border-primary-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddInterest}
                          className="rounded-full bg-primary-600 px-3 py-1 text-sm font-semibold text-white hover:bg-primary-700"
                        >
                          Añadir
                        </button>
                      </div>
                    )}

                    {isEditingPerfil && !addingInterest && (
                      <button
                        type="button"
                        onClick={() => setAddingInterest(true)}
                        className="inline-flex items-center gap-1 rounded-full border border-surface-300 bg-white px-3 py-1 text-sm font-medium text-surface-700 transition-colors hover:bg-surface-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Agregar más</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-primary-100 bg-primary-50/60 px-4 py-3 text-[15px] text-surface-600">
                  <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary-600" />
                  <span>
                    Un perfil completo nos ayuda a recomendar cursos y rutas de aprendizaje más relevantes para ti.
                  </span>
                </div>
              </section>

              {/* Información personal (campos editables debajo) */}
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <UserIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-surface-900">Información personal</h2>
                    <p className="text-[15px] text-surface-500">
                      Tus datos sincronizados en el ecosistema Qaway.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cfg-fullname" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Nombre completo <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="cfg-fullname"
                      type="text"
                      disabled={!isEditingPerfil}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className={`${inputBaseClass} ${isEditingPerfil ? inputEditableClass : inputLockedClass}`}
                      placeholder="Tu nombre completo"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="cfg-email" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Correo electrónico <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        id="cfg-email"
                        type="email"
                        value={user?.email || ''}
                        disabled
                        className={`${inputBaseClass} ${inputLockedClass} pr-10`}
                      />
                      <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                    </div>
                    <p className="mt-1.5 text-sm text-surface-400">El correo no se puede cambiar desde aquí.</p>
                  </div>

                  <div>
                    <label htmlFor="cfg-phone" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Teléfono
                    </label>
                    <div className="flex items-center gap-2">
                      <AcademySelect
                        ariaLabel="Código de país"
                        value={dialCode}
                        options={dialOptions}
                        disabled={!isEditingPerfil}
                        searchable
                        searchPlaceholder="Buscar código..."
                        onChange={setDialCode}
                        className="w-36 shrink-0"
                      />
                      <div className="relative min-w-0 flex-1">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
                        <input
                          id="cfg-phone"
                          type="tel"
                          disabled={!isEditingPerfil}
                          value={phoneLocal}
                          onChange={(e) => setPhoneLocal(e.target.value.replace(/[^\d\s]/g, ''))}
                          className={`${inputBaseClass} ${isEditingPerfil ? inputEditableClass : inputLockedClass} pl-9`}
                          placeholder="987 654 321"
                        />
                      </div>
                    </div>
                    {!phoneValid && (
                      <p className="mt-1.5 text-sm text-red-600">
                        Debe tener entre {minDigits} y {maxDigits} dígitos para {selectedPais.nombre}.
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="cfg-country" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      País
                    </label>
                    <AcademySelect
                      id="cfg-country"
                      value={country}
                      options={countryOptions}
                      disabled={!isEditingPerfil}
                      searchable
                      searchPlaceholder="Buscar país..."
                      leadingIcon={<Globe className="h-4 w-4" />}
                      onChange={handleCountryChange}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="cfg-bio" className="mb-1.5 block text-sm font-semibold text-surface-700">
                    Biografía
                  </label>
                  <textarea
                    id="cfg-bio"
                    disabled={!isEditingPerfil}
                    value={bio}
                    onChange={(e) => setBio(e.target.value.slice(0, 500))}
                    rows={3}
                    maxLength={500}
                    placeholder="Apasionado por la tecnología y la educación digital. Siempre buscando aprender algo nuevo."
                    className={`${inputBaseClass} min-h-[104px] resize-y ${
                      isEditingPerfil ? inputEditableClass : inputLockedClass
                    }`}
                  />
                  <div className="mt-1.5 flex justify-end text-sm text-surface-400 tabular-nums">
                    {bio.length}/500
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-3 border-t border-surface-100 pt-5">
                  <button
                    type="submit"
                    disabled={!isEditingPerfil || saving || !phoneValid}
                    className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
                  </button>
                </div>
              </section>

              {/* Ayuda / Soporte */}
              <section className="rounded-xl border border-primary-100 bg-primary-50/60 p-6">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-primary-600 shadow-xs">
                    <HelpCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-surface-900">¿Necesitas ayuda con tu cuenta?</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-surface-600">
                      Si tienes alguna consulta sobre tus inscripciones, certificados o acceso al Hub, puedes comunicarte con soporte.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <a
                        href="mailto:soporte@qawaylab.com"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700"
                      >
                        <span>Contactar soporte</span>
                        <ArrowRight className="h-4 w-4" />
                      </a>
                      <Link
                        to="/academy/app/panel/recursos"
                        className="text-sm font-medium text-surface-600 hover:text-surface-900"
                      >
                        Ir a Recursos
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            </form>
          )}

          {activeSection === 'notificaciones' && (
            <form onSubmit={handleFormSubmit} className="space-y-6 pb-2">
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                      <Bell className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-surface-900">Preferencias de notificaciones</h2>
                      <p className="text-[15px] text-surface-500">Elige cómo y cuándo quieres recibir avisos.</p>
                    </div>
                  </div>

                  <EditSectionControls
                    isEditing={isEditingNotif}
                    saving={saving}
                    canSave
                    onEdit={() => setEditingSection('notificaciones')}
                    onCancel={handleCancelEditing}
                  />
                </div>

                <div className="space-y-3">
                  <ToggleRow
                    icon={<Mail className="h-4 w-4 text-surface-500" />}
                    title="Correo electrónico"
                    description="Recibe actualizaciones de cursos, certificados y avisos por email."
                    checked={prefs.notif_email}
                    disabled={!isEditingNotif}
                    onChange={(v) => setPrefs((p) => ({ ...p, notif_email: v }))}
                  />
                  <ToggleRow
                    icon={<Bell className="h-4 w-4 text-surface-500" />}
                    title="Notificaciones en la plataforma"
                    description="Alertas y novedades dentro de tu panel de Qaway Academy."
                    checked={prefs.notif_plataforma}
                    disabled={!isEditingNotif}
                    onChange={(v) => setPrefs((p) => ({ ...p, notif_plataforma: v }))}
                  />
                  <ToggleRow
                    icon={<Smartphone className="h-4 w-4 text-surface-500" />}
                    title="Notificaciones push"
                    description="Recordatorios de sesiones en vivo y avance semanal."
                    checked={prefs.notif_push}
                    disabled={!isEditingNotif}
                    onChange={(v) => setPrefs((p) => ({ ...p, notif_push: v }))}
                  />
                </div>

                <div className="mt-5 flex justify-end border-t border-surface-100 pt-5">
                  <button
                    type="submit"
                    disabled={!isEditingNotif || saving}
                    className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
                  </button>
                </div>
              </section>
            </form>
          )}

          {activeSection === 'preferencias' && (
            <form onSubmit={handleFormSubmit} className="space-y-6 pb-2">
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                      <SlidersHorizontal className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-surface-900">Preferencias de la cuenta</h2>
                      <p className="text-[15px] text-surface-500">
                        Idioma y zona horaria sincronizados con tu cuenta del Hub.
                      </p>
                    </div>
                  </div>

                  <EditSectionControls
                    isEditing={isEditingPrefs}
                    saving={saving}
                    canSave
                    onEdit={() => setEditingSection('preferencias')}
                    onCancel={handleCancelEditing}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cfg-lang" className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-surface-700">
                      <Globe className="h-4 w-4 text-surface-400" /> Idioma
                    </label>
                    <AcademySelect
                      id="cfg-lang"
                      value={prefs.idioma}
                      options={LANGUAGE_OPTIONS}
                      disabled={!isEditingPrefs}
                      onChange={(val) => setPrefs((p) => ({ ...p, idioma: val }))}
                    />
                  </div>

                  <div>
                    <label htmlFor="cfg-tz" className="mb-1.5 block text-sm font-semibold text-surface-700">
                      Zona horaria
                    </label>
                    <AcademySelect
                      id="cfg-tz"
                      value={prefs.zona_horaria}
                      options={TIMEZONE_OPTIONS}
                      disabled={!isEditingPrefs}
                      searchable
                      searchPlaceholder="Buscar zona horaria..."
                      onChange={(val) => setPrefs((p) => ({ ...p, zona_horaria: val }))}
                    />
                  </div>
                </div>

                <div className="mt-5 flex justify-end border-t border-surface-100 pt-5">
                  <button
                    type="submit"
                    disabled={!isEditingPrefs || saving}
                    className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-[15px] font-semibold"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
                  </button>
                </div>
              </section>
            </form>
          )}

          {activeSection === 'seguridad' && (
            <div className="space-y-6 pb-2">
              <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-surface-900">Seguridad de la cuenta</h2>
                    <p className="text-[15px] text-surface-500">
                      Actualiza tu contraseña usando el módulo unificado de Qaway Hub.
                    </p>
                  </div>
                </div>
                <UpdatePasswordCard
                  fullWidth
                  supabaseClient={supabase}
                  title="Cambiar contraseña"
                  subtitle="Usa al menos 8 caracteres combinando mayúsculas, minúsculas, números y símbolos."
                  submitLabel="Actualizar contraseña"
                  recoveryEmail={user?.email || ''}
                  onSuccess={() => showSuccessBanner('Contraseña actualizada correctamente')}
                />
              </section>

              <section className="rounded-xl border border-red-200 bg-red-50/50 p-6">
                <div className="mb-3 flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <div>
                    <h2 className="text-base font-bold text-surface-900">Eliminar cuenta</h2>
                    <p className="text-[15px] text-red-600">
                      La baja definitiva elimina tu acceso al Hub, progreso de cursos y certificados emitidos.
                    </p>
                  </div>
                </div>
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
                  >
                    Solicitar eliminación de cuenta
                  </button>
                ) : (
                  <div className="space-y-3 rounded-lg border border-red-200 bg-white p-4 text-[15px] text-surface-700">
                    <p>
                      Por seguridad, las bajas permanentes de cuentas sincronizadas en Qaway Hub se procesan previa validación con soporte.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`mailto:soporte@qawaylab.com?subject=Solicitud%20de%20baja%20de%20cuenta&body=Solicito%20la%20eliminaci%C3%B3n%20de%20mi%20cuenta%20(${encodeURIComponent(user?.email || '')}).`}
                        className="rounded-lg bg-red-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-red-700"
                      >
                        Enviar solicitud a soporte
                      </a>
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(false)}
                        className="rounded-lg border border-surface-200 px-3.5 py-2 text-sm font-medium text-surface-600 hover:bg-surface-50"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {activeSection === 'integraciones' && (
            <section className="rounded-xl border border-surface-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
                  <Link2 className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-surface-900">Integraciones y cuentas vinculadas</h2>
                  <p className="text-[15px] text-surface-500">
                    Métodos de inicio de sesión asociados a tu cuenta.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-surface-200 bg-surface-50 px-4 py-3.5">
                  <div>
                    <p className="text-[15px] font-semibold text-surface-900">Google</p>
                    <p className="text-sm text-surface-500">Acceso rápido con tu cuenta Google en Qaway Hub</p>
                  </div>
                  {connectedProviders.includes('google') ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                      <ShieldCheck className="h-4 w-4" /> Conectado
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signInWithOAuth('google')}
                      className="rounded-lg border border-surface-300 bg-white px-3.5 py-2 text-sm font-semibold text-surface-700 transition-colors hover:bg-surface-100"
                    >
                      Conectar Google
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          {activeSection === 'admin-estudiantes' && isAdminOrSupport && (
            <div className="pb-2">
              <Suspense fallback={<div className="py-8 text-center text-sm text-surface-400">Cargando...</div>}>
                <AdminStudents />
              </Suspense>
            </div>
          )}

          {activeSection === 'admin-docentes' && isAdminOrSupport && (
            <div className="pb-2">
              <Suspense fallback={<div className="py-8 text-center text-sm text-surface-400">Cargando...</div>}>
                <AdminTeachers />
              </Suspense>
            </div>
          )}

          {activeSection === 'admin-categorias' && isAdminOrSupport && (
            <div className="pb-2">
              <Suspense fallback={<div className="py-8 text-center text-sm text-surface-400">Cargando...</div>}>
                <AdminCategories />
              </Suspense>
            </div>
          )}

          {activeSection === 'admin-permisos' && isAdminOrSupport && (
            <div className="pb-2">
              <Suspense fallback={<div className="py-8 text-center text-sm text-surface-400">Cargando...</div>}>
                <AdminPermissions />
              </Suspense>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EditSectionControls({
  isEditing,
  saving,
  canSave,
  onEdit,
  onCancel,
}: {
  isEditing: boolean
  saving: boolean
  canSave: boolean
  onEdit: () => void
  onCancel: () => void
}) {
  if (!isEditing) {
    return (
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-2 self-start rounded-lg border border-surface-300 bg-white px-3.5 py-2 text-sm font-semibold text-surface-700 transition-colors hover:bg-surface-50 sm:self-auto"
      >
        <Pencil className="h-4 w-4 text-surface-500" />
        <span>Editar</span>
      </button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="inline-flex items-center gap-1.5 rounded-lg border border-surface-300 bg-white px-3.5 py-2 text-sm font-medium text-surface-600 transition-colors hover:bg-surface-50 disabled:opacity-50"
      >
        <X className="h-4 w-4" />
        <span>Cancelar</span>
      </button>
      <button
        type="submit"
        disabled={saving || !canSave}
        className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        <span>{saving ? 'Guardando...' : 'Guardar cambios'}</span>
      </button>
    </div>
  )
}

function ToggleRow({
  icon,
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  icon: React.ReactNode
  title: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 transition-colors ${
        disabled ? 'border-surface-200 bg-surface-100/80' : 'border-surface-200 bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-surface-200 bg-white">
          {icon}
        </span>
        <div>
          <p className={`text-[15px] font-semibold ${disabled ? 'text-surface-600' : 'text-surface-900'}`}>
            {title}
          </p>
          <p className="text-sm text-surface-500">{description}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        } ${checked ? 'bg-primary-600' : 'bg-surface-300'}`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}
