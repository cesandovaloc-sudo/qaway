import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { DEFAULT_AGENTS_DATA } from './data/defaultAgents'
import { TenantAgentWorkspace } from './types/agent.types'
import { EntrenamientoView } from './modules/entrenamiento/EntrenamientoView'
import { SimuladorView } from './modules/simulador/SimuladorView'
import { EstresView } from './modules/estres/EstresView'
import { CorreccionesView } from './modules/correcciones/CorreccionesView'
import { CatalogoView } from './modules/catalogo/CatalogoView'
import { IdentidadView } from './modules/identidad/IdentidadView'
import { VozView } from './modules/voz/VozView'
import { DespliegueView } from './modules/despliegue/DespliegueView'
import { DashboardView } from './modules/dashboard/DashboardView'
import { EntrenamientoVivoView } from './modules/entrenamiento-vivo/EntrenamientoVivoView'
import { InicioView } from './modules/inicio/InicioView'
import { assembleCompleteSystemPrompt } from './services/promptEngine'
import {
  DEFAULT_AGENTES_MODULE,
  agentesModulePath,
  isAgentesModuleSlug,
  slugToModule,
  type AgentesModuleKey
} from './config/routes'
import {
  AGENTES_MODULE_DESCRIPTIONS,
  AGENTES_MODULE_LABELS,
  AGENTES_NAV_ORDER,
  AGENTES_SIDEBAR_LABELS
} from './config/navigation'
import { validateWorkspace } from './validations'
import { WorkspaceShell } from './shared/shell/WorkspaceShell'
import { ModuleHeader } from './shared/shell/ModuleHeader'
import { ModuleFooter } from './shared/shell/ModuleFooter'
import { ModuleDetailDrawer } from './shared/shell/ModuleDetailDrawer'
import { SaveHistoryToolbar } from './shared/shell/SaveHistoryToolbar'
import { AgentesSelect } from './shared/shell/AgentesSelect'
import { useModoSync } from './shared/shell/useModoSync'
import { useWorkspaceHistory } from './shared/shell/useWorkspaceHistory'
import { getModuleRecordCount, formatRecordUnit } from './shared/shell/moduleMetrics'
import { supabase } from '@/config/supabase'
import type { LucideIcon } from 'lucide-react'
import {
  Sparkles,
  Zap,
  ShieldAlert,
  FileEdit,
  Database,
  Bot,
  Volume2,
  Share2,
  Plus,
  ShieldCheck,
  CheckCircle2,
  BarChart2,
  User,
  PanelRightOpen,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  LogOut,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Palette
} from 'lucide-react'

const STORAGE_KEY_AGENTS = 'qaway_responsible_agents_v2'
const STORAGE_KEY_UI_THEME = 'qaway_agentes_ui_theme_v1'
type AgentesUiTheme = 'obsidian-indigo' | 'indigo-clasico'

const NAV_ICONS: Record<AgentesModuleKey, LucideIcon> = {
  home: Home,
  training: Sparkles,
  playground: Zap,
  stresstest: ShieldAlert,
  corrections: FileEdit,
  knowledge: Database,
  identity: Bot,
  voice: Volume2,
  deploy: Share2,
  livetraining: User,
  dashboard: BarChart2
}

export default function AgentesHubPage() {
  // 1. Estados de Agentes y Tenants (sin localStorage como fuente de verdad de negocio)
  const {
    present: workspaces,
    setPresent: setWorkspaces,
    undo,
    redo,
    canUndo,
    canRedo,
    isDirty,
    markSaved,
    resetHistory,
  } = useWorkspaceHistory<TenantAgentWorkspace[]>(DEFAULT_AGENTS_DATA)

  const { mode: syncMode, setMode: setSyncMode } = useModoSync()

  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    DEFAULT_AGENTS_DATA[0]?.id || 'tenant-qaway-master'
  )

  // 2. Navegación por módulos con URL propia (deep link, recarga y botón Atrás)
  const navigate = useNavigate()
  const { module: moduleSlug } = useParams<{ module?: string }>()
  const activeTab = slugToModule(moduleSlug)

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [uiTheme, setUiTheme] = useState<AgentesUiTheme>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_UI_THEME)
      return saved === 'indigo-clasico' ? 'indigo-clasico' : 'obsidian-indigo'
    } catch {
      return 'obsidian-indigo'
    }
  })

  const toggleUiTheme = () => {
    setUiTheme(prev => {
      const next: AgentesUiTheme = prev === 'obsidian-indigo' ? 'indigo-clasico' : 'obsidian-indigo'
      try {
        localStorage.setItem(STORAGE_KEY_UI_THEME, next)
      } catch {
        // ignorar
      }
      return next
    })
  }

  const setActiveTab = (tab: AgentesModuleKey) => {
    setIsMobileNavOpen(false)
    navigate(agentesModulePath(tab))
  }

  useEffect(() => {
    if (!isMobileNavOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isMobileNavOpen])

  // Base y slugs inexistentes se canonizan al módulo por defecto.
  useEffect(() => {
    if (!moduleSlug || !isAgentesModuleSlug(moduleSlug)) {
      navigate(agentesModulePath(DEFAULT_AGENTES_MODULE), { replace: true })
    }
  }, [moduleSlug, navigate])

  // 3. Estados de Guardado y Feedback
  const [isSaving, setIsSaving] = useState(false)
  const [saveToast, setSaveToast] = useState<string | null>(null)
  const [showModuleDetail, setShowModuleDetail] = useState(false)

  // 4. Modal para registrar una nueva marca/empresa
  const [showNewBrandModal, setShowNewBrandModal] = useState(false)
  const [newBrandName, setNewBrandName] = useState('')
  const [newBrandIndustry, setNewBrandIndustry] = useState('')

  // 5. Perfil real del usuario autenticado + desplegable (esquina superior derecha)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const [sessionUser, setSessionUser] = useState<{
    name: string
    subtitle: string
    initials: string
  }>({
    name: 'Usuario',
    subtitle: 'Sesión activa',
    initials: 'US',
  })

  useEffect(() => {
    if (!isProfileMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsProfileMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isProfileMenuOpen])

  const handleSignOut = async () => {
    setIsProfileMenuOpen(false)
    try {
      await supabase?.auth?.signOut?.()
    } catch {
      // continuar redirección
    }
    window.location.assign('/login')
  }

  useEffect(() => {
    let cancelled = false
    async function loadSessionProfile() {
      try {
        if (!supabase?.auth?.getUser) return
        const { data } = await supabase.auth.getUser()
        const user = data?.user
        if (!user || cancelled) return
        const rawName =
          (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
          (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
          (user.email ? user.email.split('@')[0] : 'Usuario')
        const words = rawName.split(/\s+/).filter(Boolean)
        const initials =
          words.length >= 2
            ? `${words[0][0]}${words[1][0]}`.toUpperCase()
            : rawName.slice(0, 2).toUpperCase()
        setSessionUser({
          name: rawName,
          subtitle: user.email || 'Sesión activa',
          initials: initials || 'US',
        })
      } catch {
        // mantener fallback neutro si no hay sesión
      }
    }
    void loadSessionProfile()
    return () => {
      cancelled = true
    }
  }, [])

  const activeWorkspace = workspaces.find(w => w.id === activeWorkspaceId) || workspaces[0]

  // La ficha de detalle pertenece al módulo activo: se cierra al cambiar de módulo.
  useEffect(() => {
    setShowModuleDetail(false)
  }, [activeTab])

  const moduleRecordCount = getModuleRecordCount(activeTab, activeWorkspace)

  // Retirar caché legacy de negocio en localStorage (Sección 5.2 del estándar)
  useEffect(() => {
    try {
      localStorage.removeItem(STORAGE_KEY_AGENTS)
    } catch {
      // ignorar
    }
  }, [])

  const tenantSlugToUuidRef = useRef<Map<string, string>>(new Map())

  // Sincronizar con Supabase Cloud (tenants + ag_agentes en paralelo)
  useEffect(() => {
    async function syncWithRemoteTenants() {
      try {
        const [tenantsRes, agentesRes] = await Promise.all([
          supabase.from('core_tenants').select('id, name, slug, ai_settings'),
          supabase
            .from('ag_agentes')
            .select('empresa_id, slug, nombre_agente, rol_codigo, tono_codigo, estado, config')
            .eq('is_deleted', false),
        ])

        const remoteTenants = !tenantsRes.error && tenantsRes.data ? tenantsRes.data : []
        const remoteAgentes = !agentesRes.error && agentesRes.data ? agentesRes.data : []

        if (remoteTenants.length === 0) return

        const slugMap = new Map<string, string>()
        const tenantBySlug = new Map<string, typeof remoteTenants[number]>()
        for (const t of remoteTenants) {
          if (t.slug && t.id) {
            slugMap.set(t.slug, t.id)
            tenantBySlug.set(t.slug, t)
          }
        }
        tenantSlugToUuidRef.current = slugMap

        const agenteByEmpresaSlug = new Map<string, typeof remoteAgentes[number]>()
        for (const a of remoteAgentes) {
          if (a.empresa_id && a.slug) {
            agenteByEmpresaSlug.set(`${a.empresa_id}:${a.slug}`, a)
          }
        }

        const hydrated = DEFAULT_AGENTS_DATA.map(ws => {
          const t = tenantBySlug.get(ws.slug)
          if (!t) return ws
          const ag = agenteByEmpresaSlug.get(`${t.id}:${ws.slug}`)
          const remoteSettings = (ag?.config || t.ai_settings || {}) as Partial<TenantAgentWorkspace['aiSettings']>
          return {
            ...ws,
            name: t.name || ws.name,
            agentName: ag?.nombre_agente || ws.agentName,
            role: (ag?.rol_codigo as TenantAgentWorkspace['role']) || ws.role,
            tone: (ag?.tono_codigo as TenantAgentWorkspace['tone']) || ws.tone,
            aiSettings: { ...ws.aiSettings, ...remoteSettings },
          }
        })

        resetHistory(hydrated)
      } catch (err) {
        console.warn('[AgentesHub] Modo local / fallback para tenants:', err)
      }
    }
    void syncWithRemoteTenants()
  }, [resetHistory])

  // Modificador inmutable del Workspace Activo (registra en historial Undo/Redo)
  const updateActiveWorkspace = useCallback(
    (updater: (prev: TenantAgentWorkspace) => TenantAgentWorkspace) => {
      setWorkspaces(prev =>
        prev.map(w => (w.id === activeWorkspace.id ? updater(w) : w))
      )
    },
    [activeWorkspace.id, setWorkspaces],
  )

  const lastAutoAttemptRef = useRef<string | null>(null)

  // Guardar y sincronizar con la nube (Supabase `tenants.ai_settings`)
  const handleSaveAll = useCallback(async () => {
    // Candado de validacion: ningun modulo persiste si su esquema falla.
    const validation = validateWorkspace(activeWorkspace)
    if (!validation.ok) {
      setSaveToast(`No se guardo: ${validation.issues[0].message}`)
      setTimeout(() => setSaveToast(null), 4000)
      return
    }

    setIsSaving(true)
    const compiledPrompt = assembleCompleteSystemPrompt(activeWorkspace)

    const updatedPayload = {
      ...activeWorkspace.aiSettings,
      system_prompt: compiledPrompt,
      enabled: true,
    }

    const nextWorkspaces = workspaces.map(w =>
      w.id === activeWorkspace.id ? { ...w, aiSettings: updatedPayload } : w
    )
    setWorkspaces(nextWorkspaces)

    try {
      const empresaUuid =
        tenantSlugToUuidRef.current.get(activeWorkspace.slug) ||
        (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activeWorkspace.id)
          ? activeWorkspace.id
          : null)

      const requests: Array<PromiseLike<{ error: unknown }>> = [
        supabase
          .from('core_tenants')
          .update({ ai_settings: updatedPayload })
          .eq('slug', activeWorkspace.slug),
      ]

      if (empresaUuid) {
        requests.push(
          (async () => {
            const { data: existing } = await supabase
              .from('ag_agentes')
              .select('id')
              .eq('empresa_id', empresaUuid)
              .eq('slug', activeWorkspace.slug)
              .eq('is_deleted', false)
              .maybeSingle()

            const rowPayload = {
              empresa_id: empresaUuid,
              slug: activeWorkspace.slug,
              nombre_agente: activeWorkspace.agentName,
              rol_codigo: activeWorkspace.role,
              tono_codigo: activeWorkspace.tone,
              estado: 'publicado',
              config: updatedPayload,
            }

            if (existing?.id) {
              return supabase.from('ag_agentes').update(rowPayload).eq('id', existing.id)
            }
            return supabase.from('ag_agentes').insert(rowPayload)
          })(),
        )
      }

      const results = await Promise.all(requests)
      const hasError = results.some(r => !!r.error)

      if (hasError) {
        setSaveToast('Cambios aplicados en el workspace. No se pudo sincronizar con Supabase.')
      } else {
        lastAutoAttemptRef.current = null
        markSaved(nextWorkspaces)
        setSaveToast('¡Sincronizado con éxito con Supabase Cloud (tenants + ag_agentes)!')
      }
    } catch {
      setSaveToast('Cambios aplicados en el workspace, pero falló la sincronización.')
    } finally {
      setIsSaving(false)
      setTimeout(() => setSaveToast(null), 3500)
    }
  }, [activeWorkspace, workspaces, setWorkspaces, markSaved])

  // Sincronización automática con debounce seguro cuando useModoSync === 'auto'
  const saveRef = useRef(handleSaveAll)
  saveRef.current = handleSaveAll

  useEffect(() => {
    if (syncMode !== 'auto' || !isDirty || isSaving) return
    const snapshot = JSON.stringify(workspaces)
    if (lastAutoAttemptRef.current === snapshot) return
    const timer = setTimeout(() => {
      lastAutoAttemptRef.current = snapshot
      void saveRef.current()
    }, 1500)
    return () => clearTimeout(timer)
  }, [syncMode, isDirty, workspaces, isSaving])

  // Atajos de teclado estándar: Ctrl+Z (Undo), Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      const mod = e.ctrlKey || e.metaKey
      if (!mod) return
      const key = e.key.toLowerCase()
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault()
        redo()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [undo, redo])

  // Crear nueva marca
  const handleCreateNewBrand = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newBrandName.trim()) return

    const slug = newBrandName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
    const newWs: TenantAgentWorkspace = {
      id: `tenant-${Date.now()}`,
      slug,
      name: newBrandName.trim(),
      industry: newBrandIndustry.trim() || 'Servicios Generales',
      role: 'consultoria_ventas',
      agentName: `${newBrandName.trim()} Bot`,
      tone: 'ejecutivo_formal',
      welcomeGreeting: `¡Hola! Soy el Asistente Virtual Oficial de ${newBrandName.trim()} (IA). ¿En qué podemos asesorarte hoy?`,
      handoverMessage: `Comprendo. He notificado a nuestro equipo humano para que te asistan a la brevedad.`,
      channel: 'whatsapp',
      aiSettings: {
        enabled: true,
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        mode: 'managed',
        api_key: null,
        temperature: 0.3,
        waba_phone_number_id: null,
        human_handoff_keywords: ['humano', 'asesor', 'persona', 'queja', 'reclamo'],
        system_prompt: ''
      },
      knowledgeBase: [],
      faqs: [],
      goldenExamples: [],
      correctionLogs: [],
      metrics: {
        totalConversations: 0,
        simulationsRun: 0,
        handoffCount: 0,
        complianceScore: 100
      }
    }

    setWorkspaces(prev => [...prev, newWs])
    setActiveWorkspaceId(newWs.id)
    setShowNewBrandModal(false)
    setNewBrandName('')
    setNewBrandIndustry('')
  }

  // Navegación enfocada en entrenamiento real y calibración.
  // Las etiquetas y el orden viven en config/navigation.ts.
  const navBadges: Partial<Record<AgentesModuleKey, string | number>> = {
    training: (activeWorkspace.goldenExamples || []).length,
    playground: 'Play',
    stresstest: '1 Día',
    corrections: (activeWorkspace.correctionLogs || []).filter(c => c.status === 'pendiente').length || undefined,
    knowledge: activeWorkspace.knowledgeBase.length,
    livetraining: activeWorkspace.aiSettings.trainingMode ? 'ACTIVO' : undefined
  }

  const navItems = AGENTES_NAV_ORDER.map(key => ({
    key,
    label: AGENTES_MODULE_LABELS[key],
    icon: NAV_ICONS[key],
    badge: navBadges[key]
  }))

  return (
    <div
      data-theme={uiTheme}
      className="agentes-v1 min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--ag-color-canvas)] text-[var(--ag-color-ink)] selection:bg-[var(--ag-color-primary)] selection:text-white font-sans flex flex-col"
    >
      <div className="flex-1 flex flex-col lg:flex-row w-full relative lg:h-full lg:overflow-hidden">

        {/* Backdrop móvil/tablet (< 1024px) */}
        {isMobileNavOpen && (
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px] z-30 lg:hidden"
            onClick={() => setIsMobileNavOpen(false)}
            aria-hidden="true"
          />
        )}
        
        {/* PANEL IZQUIERDO ESTILO 13-Gestor_Proyectos (colapsable en >= 1024px, scroll independiente) */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-[min(82vw,264px)] lg:static ${
            isSidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-60'
          } shrink-0 bg-[var(--ag-sidebar-bg)] text-white h-full lg:h-screen overflow-y-auto flex flex-col justify-between ${
            isSidebarCollapsed ? 'px-2.5 py-5' : 'px-4 py-5'
          } border-r border-white/10 transition-all duration-200 ease-out ${
            isMobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="space-y-6">
            
            {/* Cabecera del Sidebar como botón único de Inicio + colapsar */}
            <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center flex-col gap-2.5' : 'justify-between gap-2'} pt-1 pb-4 border-b border-white/10`}>
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                title="Ir a Inicio"
              >
                <div className="w-10 h-10 rounded-xl bg-white text-[var(--ag-sidebar-bg)] flex items-center justify-center font-extrabold text-lg shadow-xs shrink-0">
                  Q
                </div>
                {!isSidebarCollapsed && (
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-[14px] font-bold text-white leading-none block">
                      qaway
                    </span>
                    <span className="text-xs font-semibold text-indigo-200/80 tracking-normal block whitespace-nowrap">
                      AGENTES STUDIO
                    </span>
                  </div>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(prev => !prev)}
                className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                aria-label={isSidebarCollapsed ? 'Expandir panel izquierdo' : 'Colapsar panel izquierdo'}
                title={isSidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
              >
                {isSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(false)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Cerrar menú lateral"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selector de Marca / Cliente (oculto en modo colapsado) */}
            {!isSidebarCollapsed && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="font-semibold text-slate-400 uppercase tracking-wider text-xs">
                    Marca activa
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewBrandModal(true)}
                    className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-0.5 cursor-pointer"
                    title="Añadir otra empresa al Hub"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Nueva
                  </button>
                </div>

                <AgentesSelect
                  value={activeWorkspaceId}
                  onChange={setActiveWorkspaceId}
                  options={workspaces.map(w => ({ value: w.id, label: w.name }))}
                  variant="sidebar"
                  ariaLabel="Seleccionar marca activa"
                />
              </div>
            )}

            {/* Menú de Navegación Vertical limpio */}
            <nav className="space-y-1.5">
              {navItems.map(item => {
                const isActive = activeTab === item.key
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    title={AGENTES_SIDEBAR_LABELS[item.key]}
                    className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-lg text-[13px] text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ag-color-primary)] text-white font-semibold shadow-xs'
                        : 'text-slate-300 font-medium hover:text-white hover:bg-white/[0.07]'
                    }`}
                  >
                    <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    {!isSidebarCollapsed && (
                      <span className="whitespace-nowrap truncate leading-snug">{AGENTES_SIDEBAR_LABELS[item.key]}</span>
                    )}
                  </button>
                )
              })}

              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                title={AGENTES_SIDEBAR_LABELS.dashboard}
                className={`w-full flex items-center ${isSidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-lg text-[13px] text-left transition-colors cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-[var(--ag-color-primary)] text-white font-semibold shadow-xs'
                    : 'text-slate-300 font-medium hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <BarChart2 className={`w-4 h-4 shrink-0 ${activeTab === 'dashboard' ? 'text-white' : 'text-slate-400'}`} />
                {!isSidebarCollapsed && (
                  <span className="whitespace-nowrap truncate leading-snug">{AGENTES_SIDEBAR_LABELS.dashboard}</span>
                )}
              </button>
            </nav>

          </div>

          {/* Pie Institucional */}
          {!isSidebarCollapsed && (
            <div className="pt-4 border-t border-slate-700/60">
              <p className="text-xs leading-relaxed text-slate-400">
                Sistema creado por Qaway Lab · Derechos reservados
              </p>
            </div>
          )}
        </aside>

        {/* ÁREA PRINCIPAL DE CONTENIDO (scroll independiente del sidebar en >= 1024px) */}
        <main className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-y-auto">
          
          {/* BARRA SUPERIOR DE 1 LÍNEA CON AIRE (64px) */}
          <header className="bg-white border-b border-slate-200 px-4 sm:px-7 min-h-[64px] py-3 flex items-center justify-between gap-4 sticky top-0 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 shrink-0 cursor-pointer"
                aria-label="Abrir menú de módulos"
                aria-expanded={isMobileNavOpen}
              >
                <Menu className="w-4 h-4" />
              </button>
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0 truncate">
                <span className="text-[#64748B] font-medium hidden sm:inline">Hub</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:inline" />
                <span className="text-[#64748B] font-medium truncate max-w-[160px] sm:max-w-[220px]">
                  {activeWorkspace.name}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-[#0F172A] font-semibold truncate">
                  {AGENTES_MODULE_LABELS[activeTab]}
                </span>
              </nav>
            </div>

            {/* Acciones discretas + Selector rápido de paleta + Perfil con desplegable */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={toggleUiTheme}
                title={
                  uiTheme === 'obsidian-indigo'
                    ? 'Tema activo: Obsidian Índigo (#5B4EF0) — clic para cambiar a Índigo Clásico'
                    : 'Tema activo: Índigo Clásico (#3B49DF) — clic para cambiar a Obsidian Índigo'
                }
                className="bg-white hover:bg-slate-50 text-[var(--ag-color-ink)] border border-slate-200 px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[var(--ag-color-primary)]" />
                <span className="hidden lg:inline">
                  {uiTheme === 'obsidian-indigo' ? 'Obsidian' : 'Índigo'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('playground')}
                className="bg-[var(--ag-color-primary)] hover:bg-[var(--ag-color-primary-dark)] text-white px-3.5 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-white" />
                <span className="hidden sm:inline">Simular</span>
              </button>

              <div className="hidden sm:block h-6 w-px bg-slate-200" aria-hidden="true" />

              {/* Perfil de Usuario con menú desplegable */}
              <div ref={profileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsProfileMenuOpen(prev => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={isProfileMenuOpen}
                  className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-[var(--ag-color-primary-soft)] text-[var(--ag-color-primary)] flex items-center justify-center text-xs font-bold border border-[var(--ag-color-primary-border)] shrink-0">
                    {sessionUser.initials}
                  </div>
                  <div className="leading-tight hidden md:block text-left">
                    <span className="text-[13px] font-semibold text-[#0F172A] block">
                      {sessionUser.name}
                    </span>
                    <span className="text-xs text-[#64748B] block">
                      {sessionUser.subtitle}
                    </span>
                  </div>
                  <ChevronDown className={`w-3.5 h-3.5 text-[#64748B] transition-transform ${isProfileMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isProfileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2.5 border-b border-slate-100">
                      <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                        {sessionUser.name}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">
                        {sessionUser.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        setActiveTab('dashboard')
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 text-left cursor-pointer"
                    >
                      <BarChart2 className="w-4 h-4 text-[#64748B]" />
                      <span>Dashboard Ejecutivo</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        setActiveTab('identity')
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-[#0F172A] hover:bg-slate-50 text-left cursor-pointer"
                    >
                      <Bot className="w-4 h-4 text-[#64748B]" />
                      <span>Identidad & Motor LLM</span>
                    </button>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void handleSignOut()}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] font-medium text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Cerrar sesión</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Toast de Guardado */}
          {saveToast && (
            <div className="mx-4 sm:mx-8 mt-4 p-3.5 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
              <span>{saveToast}</span>
            </div>
          )}

          {/* VISTAS MODULARES DENTRO DEL SHELL ÚNICO */}
          <div className="p-4 sm:px-8 sm:pt-4 sm:pb-6 flex-1 w-full">
            <WorkspaceShell
              header={
                activeTab === 'home' ? undefined : (
                  <ModuleHeader
                    eyebrow={`Hub / Agentes / ${AGENTES_MODULE_LABELS[activeTab]}`}
                    title={AGENTES_MODULE_LABELS[activeTab]}
                    description={AGENTES_MODULE_DESCRIPTIONS[activeTab]}
                    icon={NAV_ICONS[activeTab]}
                    badge={moduleRecordCount.total}
                    actions={
                      <>
                        <SaveHistoryToolbar
                          canUndo={canUndo}
                          canRedo={canRedo}
                          onUndo={undo}
                          onRedo={redo}
                          mode={syncMode}
                          onModeChange={setSyncMode}
                          onSave={() => void handleSaveAll()}
                          pendingCount={isDirty ? 1 : 0}
                          isSaving={isSaving}
                        />
                        <button
                          type="button"
                          className="agentes-btn agentes-btn-primary"
                          onClick={() => setShowModuleDetail(true)}
                        >
                          <PanelRightOpen size={14} />
                          <span>Ver ficha</span>
                        </button>
                      </>
                    }
                  />
                )
              }
              footer={
                <ModuleFooter
                  start={moduleRecordCount.total > 0 ? 1 : 0}
                  end={moduleRecordCount.total}
                  total={moduleRecordCount.total}
                  unit={formatRecordUnit(moduleRecordCount)}
                  onDetail={() => setShowModuleDetail(prev => !prev)}
                  detailOpen={showModuleDetail}
                />
              }
            >
            {activeTab === 'home' && (
              <InicioView
                workspace={activeWorkspace}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'training' && (
              <EntrenamientoView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'playground' && (
              <SimuladorView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'stresstest' && (
              <EstresView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
                onNavigateToTraining={() => setActiveTab('training')}
              />
            )}

            {activeTab === 'corrections' && (
              <CorreccionesView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'knowledge' && (
              <CatalogoView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'identity' && (
              <IdentidadView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'voice' && (
              <VozView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'deploy' && (
              <DespliegueView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

            {activeTab === 'dashboard' && (
              <DashboardView
                workspace={activeWorkspace}
                onNavigateTab={tab => setActiveTab(tab)}
                onRunSimulation={() => setActiveTab('playground')}
              />
            )}

            {activeTab === 'livetraining' && (
              <EntrenamientoVivoView
                workspace={activeWorkspace}
                onUpdateWorkspace={updateActiveWorkspace}
              />
            )}

              <ModuleDetailDrawer
                module={activeTab}
                workspace={activeWorkspace}
                open={showModuleDetail}
                onClose={() => setShowModuleDetail(false)}
              />
            </WorkspaceShell>
          </div>

        </main>
      </div>

      {/* MODAL: REGISTRAR NUEVA EMPRESA / TENANT */}
      {showNewBrandModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-slate-800">
                Registrar Nueva Empresa en el Hub
              </h3>
              <button
                type="button"
                onClick={() => setShowNewBrandModal(false)}
                className="text-slate-400 hover:text-slate-600 font-black text-lg"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleCreateNewBrand} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Nombre de la Empresa o Marca *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Clínica San Lucas, Inmobiliaria Norte..."
                  value={newBrandName}
                  onChange={e => setNewBrandName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Sector o Rubro Industrial
                </label>
                <input
                  type="text"
                  placeholder="Ej. Salud, Gastronomía, Educación, Retail..."
                  value={newBrandIndustry}
                  onChange={e => setNewBrandIndustry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4f46e5]"
                />
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Se inicializarán automáticamente los guardrails de la Ley Nº 31814, el motor de Ejemplos de Oro y la arquitectura multi-tenant en 3 capas.
              </p>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewBrandModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#4f46e5] hover:bg-[#4338ca] text-white py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer shadow-xs"
                >
                  Crear Espacio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
