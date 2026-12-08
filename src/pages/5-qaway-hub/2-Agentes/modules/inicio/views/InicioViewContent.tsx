import React from 'react'
import type { TenantAgentWorkspace } from '../../../types/agent.types'
import type { AgentesModuleKey } from '../../../config/routes'
import {
  Bot,
  Sparkles,
  MessageSquare,
  ShieldAlert,
  FileEdit,
  Database,
  Volume2,
  Share2,
  PhoneCall,
  Layers,
  ShieldCheck,
  ChevronRight,
  Plus,
  Play,
  LayoutGrid,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react'

interface Props {
  workspace: TenantAgentWorkspace
  onNavigateTab: (tab: AgentesModuleKey) => void
}

const HUB_MODULES_CARDS: Array<{
  key: AgentesModuleKey
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
}> = [
  {
    key: 'training',
    title: 'Entrenador de Oro',
    description: 'Inyecta preguntas difíciles y respuestas ideales.',
    icon: Sparkles,
    iconBg: 'bg-[#4F46E5] text-white'
  },
  {
    key: 'playground',
    title: 'Simulador',
    description: 'Prueba y valida tu agente en WhatsApp y Web.',
    icon: MessageSquare,
    iconBg: 'bg-[#0284C7] text-white'
  },
  {
    key: 'stresstest',
    title: 'Batería de Estrés',
    description: 'Evalúa seguridad, límites y comportamiento ético.',
    icon: ShieldAlert,
    iconBg: 'bg-[#E11D48] text-white'
  },
  {
    key: 'corrections',
    title: 'Notas de Corrección',
    description: 'Registra errores y conviértelos en aprendizaje.',
    icon: FileEdit,
    iconBg: 'bg-[#D97706] text-white'
  },
  {
    key: 'knowledge',
    title: 'Catálogo & Traspaso',
    description: 'Gestiona productos, FAQs y reglas de derivación.',
    icon: Database,
    iconBg: 'bg-[#059669] text-white'
  },
  {
    key: 'identity',
    title: 'Identidad & Motor LLM',
    description: 'Define identidad, modelo y parámetros de generación.',
    icon: Bot,
    iconBg: 'bg-[#7C3AED] text-white'
  },
  {
    key: 'voice',
    title: 'Voz, Tono & PAIR',
    description: 'Calibra el estilo de respuesta y alineación PAIR.',
    icon: Volume2,
    iconBg: 'bg-[#0891B2] text-white'
  },
  {
    key: 'deploy',
    title: 'Despliegue WABA & Web',
    description: 'Conecta WhatsApp Business API y el widget web.',
    icon: Share2,
    iconBg: 'bg-[#2563EB] text-white'
  }
]

export const InicioViewContent: React.FC<Props> = ({ workspace, onNavigateTab }) => {
  const handoffPercent =
    workspace.metrics.totalConversations > 0
      ? ((workspace.metrics.handoffCount / workspace.metrics.totalConversations) * 100).toFixed(1)
      : '0.0'

  return (
    <div className="space-y-7">
      {/* Hero de Bienvenida (balanceado entre texto y tarjeta de chat) */}
      <div className="py-2 sm:py-4 relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 lg:pr-6 xl:pr-12 relative z-10">
          <div className="space-y-3.5 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--ag-color-primary)] block">
              AGENTES STUDIO
            </span>
            <h2 className="agentes-hero-title">
              Tu hub para crear, entrenar y desplegar agentes de IA consultivos
            </h2>
            <p className="text-[15px] leading-relaxed text-[#64748B]">
              Gestiona el conocimiento de <strong className="text-[#0F172A]">{workspace.name}</strong>, valida el comportamiento de <strong className="text-[#0F172A]">{workspace.agentName}</strong> y despliega en WhatsApp Business y tu sitio web.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('identity')}
                className="bg-[var(--ag-color-primary)] hover:bg-[var(--ag-color-primary-dark)] text-white px-5 py-3 rounded-xl text-[13.5px] font-semibold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Crear / Configurar Agente
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('playground')}
                className="bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 px-5 py-3 rounded-xl text-[13.5px] font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 text-[var(--ag-color-primary)]" />
                Probar en Simulador
              </button>
            </div>
          </div>

          {/* Tarjeta visual de vista previa del Agente con halo sutil */}
          <div className="w-full lg:w-[340px] shrink-0 relative">
            <div className="absolute -inset-4 rounded-full bg-[var(--ag-color-primary-soft)] blur-2xl opacity-80 pointer-events-none" aria-hidden="true" />
            <div className="relative bg-[#F8FAFC] rounded-2xl border border-slate-200 overflow-hidden shadow-lg lg:-rotate-1 hover:rotate-0 transition-transform duration-300 ease-out">
              <div className="bg-[var(--ag-sidebar-bg)] px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-medium text-slate-300 truncate max-w-[180px]">
                  {workspace.agentName}
                </span>
              </div>
              <div className="p-5 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[var(--ag-color-primary-soft)] border border-[var(--ag-color-primary-border)] text-[var(--ag-color-primary)] flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs px-4 py-3 text-[13.5px] text-[#0F172A] leading-snug shadow-2xs">
                    Hola, ¿en qué podemos ayudarte hoy?
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--ag-color-primary)] text-white shadow-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/85" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/85" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/85" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPIs Principales con iconos sólidos de alto contraste */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Conversaciones (30 días)
            </span>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0F172A]">
                {workspace.metrics.totalConversations}
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[#16845B] text-xs font-semibold shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" />
                +18%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 shadow-xs">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Derivación humana
            </span>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0F172A]">
                {handoffPercent}%
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[#16845B] text-xs font-semibold shrink-0">
                <ArrowDownRight className="w-3.5 h-3.5" />
                -2.1 pp
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 shadow-2xs">
          <div className="w-11 h-11 rounded-xl bg-[#D97706] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Ejemplos de Oro
            </span>
            <div className="flex items-center justify-between gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-[#0F172A]">
                {workspace.goldenExamples.length}
              </span>
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[var(--ag-color-primary)] text-xs font-semibold shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" />
                +{workspace.goldenExamples.length}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200 flex items-center gap-4 shadow-2xs">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs text-white ${workspace.aiSettings.enabled ? 'bg-[#059669]' : 'bg-[#64748B]'}`}>
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Estado del agente
            </span>
            <span className={`text-2xl font-extrabold mt-0.5 block ${workspace.aiSettings.enabled ? 'text-[#16845B]' : 'text-[#64748B]'}`}>
              {workspace.aiSettings.enabled ? 'Activo' : 'Pausado'}
            </span>
          </div>
        </div>
      </div>

      {/* Módulos del Hub (Grilla 4x2) */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--ag-color-primary-soft)] text-[var(--ag-color-primary)] flex items-center justify-center shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[18px] font-bold text-[#0F172A] leading-tight">Módulos del Hub</h3>
            <p className="text-[13.5px] text-[#64748B]">
              Gestiona tu agente de forma integral, desde el entrenamiento hasta el despliegue.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {HUB_MODULES_CARDS.map(mod => {
            const Icon = mod.icon
            return (
              <button
                key={mod.key}
                type="button"
                onClick={() => onNavigateTab(mod.key)}
                className="bg-white hover:bg-[#F8FAFC] border border-slate-200 hover:border-[var(--ag-color-primary-border)] rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors shadow-2xs cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${mod.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[14.5px] font-bold text-[#0F172A] group-hover:text-[var(--ag-color-primary)] block truncate transition-colors">
                      {mod.title}
                    </span>
                    <p className="text-xs text-[#64748B] leading-snug mt-0.5">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[var(--ag-color-primary)] shrink-0 transition-colors" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
