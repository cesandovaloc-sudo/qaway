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
  LayoutGrid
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
}> = [
  {
    key: 'training',
    title: 'Entrenador de Oro',
    description: 'Inyecta preguntas difíciles y respuestas ideales.',
    icon: Sparkles
  },
  {
    key: 'playground',
    title: 'Simulador',
    description: 'Prueba y valida tu agente en WhatsApp y Web.',
    icon: MessageSquare
  },
  {
    key: 'stresstest',
    title: 'Batería de Estrés',
    description: 'Evalúa seguridad, límites y comportamiento ético.',
    icon: ShieldAlert
  },
  {
    key: 'corrections',
    title: 'Notas de Corrección',
    description: 'Registra errores y conviértelos en aprendizaje.',
    icon: FileEdit
  },
  {
    key: 'knowledge',
    title: 'Catálogo & Traspaso',
    description: 'Gestiona productos, FAQs y reglas de derivación.',
    icon: Database
  },
  {
    key: 'identity',
    title: 'Identidad & Motor LLM',
    description: 'Define identidad, modelo y parámetros de generación.',
    icon: Bot
  },
  {
    key: 'voice',
    title: 'Voz, Tono & PAIR',
    description: 'Calibra el estilo de respuesta y alineación PAIR.',
    icon: Volume2
  },
  {
    key: 'deploy',
    title: 'Despliegue WABA & Web',
    description: 'Conecta WhatsApp Business API y el widget web.',
    icon: Share2
  }
]

export const InicioViewContent: React.FC<Props> = ({ workspace, onNavigateTab }) => {
  const handoffPercent =
    workspace.metrics.totalConversations > 0
      ? ((workspace.metrics.handoffCount / workspace.metrics.totalConversations) * 100).toFixed(1)
      : '0.0'

  return (
    <div className="space-y-6">
      {/* Hero de Bienvenida */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] block">
              AGENTES STUDIO
            </span>
            <h2 className="text-2xl sm:text-[26px] font-bold text-[#0F172A] leading-tight tracking-tight">
              Tu hub para crear, entrenar y desplegar agentes de IA consultivos
            </h2>
            <p className="text-[13.5px] leading-relaxed text-[#64748B]">
              Gestiona el conocimiento de <strong className="text-[#0F172A]">{workspace.name}</strong>, valida el comportamiento de <strong className="text-[#0F172A]">{workspace.agentName}</strong> y despliega en WhatsApp Business y tu sitio web.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigateTab('identity')}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-4 py-2.5 rounded-xl text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Crear / Configurar Agente
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('playground')}
                className="bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 px-4 py-2.5 rounded-xl text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#2563EB]" />
                Probar en Simulador
              </button>
            </div>
          </div>

          {/* Tarjeta visual de vista previa del Agente */}
          <div className="w-full lg:w-[320px] shrink-0">
            <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="bg-[#182235] px-4 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-medium text-slate-300 truncate max-w-[170px]">
                  {workspace.agentName}
                </span>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl rounded-tl-xs px-3.5 py-2.5 text-[13px] text-[#0F172A] leading-snug shadow-2xs">
                    Hola, ¿en qué podemos ayudarte hoy?
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2563EB] text-white">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                    <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPIs Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Conversaciones (30 días)
            </span>
            <span className="text-xl font-bold text-[#0F172A]">
              {workspace.metrics.totalConversations}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Derivación humana
            </span>
            <span className="text-xl font-bold text-[#0F172A]">
              {handoffPercent}%
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Ejemplos de Oro
            </span>
            <span className="text-xl font-bold text-[#0F172A]">
              {workspace.goldenExamples.length}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#16845B] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-medium text-[#64748B] block truncate">
              Estado del agente
            </span>
            <span className="text-xl font-bold text-[#16845B]">
              {workspace.aiSettings.enabled ? 'Activo' : 'Pausado'}
            </span>
          </div>
        </div>
      </div>

      {/* Módulos del Hub (Grilla 4x2) */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Módulos del Hub</h3>
            <p className="text-[13px] text-[#64748B]">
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
                className="bg-white hover:bg-[#F8FAFC] border border-slate-200 hover:border-[#BFDBFE] rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors shadow-2xs cursor-pointer group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13.5px] font-bold text-[#0F172A] group-hover:text-[#2563EB] block truncate transition-colors">
                      {mod.title}
                    </span>
                    <p className="text-xs text-[#64748B] leading-snug mt-0.5">
                      {mod.description}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] shrink-0 transition-colors" />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
