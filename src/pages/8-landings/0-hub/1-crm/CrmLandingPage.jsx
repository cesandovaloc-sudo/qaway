import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  Star,
  Sparkles,
  Bot,
  ChevronDown,
  ChevronUp,
  Clock,
  Users,
  MessageSquare,
  Kanban,
  Workflow,
  Settings2,
  BarChart3,
  Target,
  ShieldCheck,
  Zap,
  Play,
  Menu,
  X,
  CheckSquare,
  Megaphone,
  TrendingUp
} from 'lucide-react'
import { Link } from 'react-router-dom'
import SEO from '@/components/seo/SEO'

const LOGIN_CRM_URL = '/login?redirect=/hub/crm'

// Interactive CRM Modules (strictly mapped to 1-crm/src/modules/ + AsistenteIAView & MetricBuilderModal)
const CRM_MODULES = [
  {
    id: 'leads-pipeline',
    title: 'Leads & Pipeline',
    views: 'LeadsView · PipelineView',
    icon: Kanban,
    heading: 'Captura, califica y mueve cada oportunidad por tu embudo comercial',
    desc: 'Centraliza el ingreso de prospectos en LeadsView y gestiona cada negociación en PipelineView mediante un tablero Kanban por etapas con pronóstico de cierre en tiempo real.',
    bullets: [
      'Captura y calificación ágil de prospectos entrantes',
      'Tablero Kanban visual por etapas comerciales',
      'Pronóstico de cierre ponderado por probabilidad',
      'Asignación directa de responsables y seguimiento'
    ],
    stats: { primary: '3.2x', label: 'Mayor velocidad de avance en embudo' },
    image: '/assets/hub-previews/preview-crm.jpg',
    imageAlt: 'Vista real de Leads y Pipeline Kanban en Qaway CRM',
    windowUrl: 'hub/crm · leads-pipeline'
  },
  {
    id: 'clientes-tareas',
    title: 'Clientes & Tareas',
    views: 'ClientesView · TareasView',
    icon: Users,
    heading: 'Ficha 360° de cada cliente y control diario de tareas del equipo',
    desc: 'Consulta el historial completo de cuentas activas en ClientesView y coordina recordatorios, llamadas y compromisos comerciales desde TareasView sin perder ningún seguimiento.',
    bullets: [
      'Ficha 360° con historial comercial y datos de contacto',
      'Gestión de tareas por prioridad, fecha y responsable',
      'Alertas de seguimiento para cuentas sin actividad',
      'Trazabilidad completa entre prospecto, cliente y tarea'
    ],
    stats: { primary: '0', label: 'Oportunidades olvidadas por seguimiento' },
    image: '/assets/hub-previews/preview-agenda.webp',
    imageAlt: 'Vista real de agenda, clientes y tareas en Qaway CRM',
    windowUrl: 'hub/crm · clientes-tareas'
  },
  {
    id: 'mensajes-campaigns',
    title: 'Mensajes & Campañas',
    views: 'MensajesView · CampaignsView',
    icon: MessageSquare,
    heading: 'Atención multicanal centralizada y campañas orientadas a conversión',
    desc: 'Responde conversaciones desde un solo buzón en MensajesView y mide el retorno real de tus acciones comerciales en CampaignsView conectadas directamente al pipeline.',
    bullets: [
      'Buzón centralizado para atención multicanal y WhatsApp',
      'Historial de conversaciones vinculado al contacto',
      'Seguimiento de campañas activas y tasa de conversión',
      'Atribución directa de leads generados por campaña'
    ],
    stats: { primary: '< 2 min', label: 'Tiempo promedio de primera respuesta' },
    image: '/assets/hub-previews/preview-agentes.webp',
    imageAlt: 'Vista real de mensajería multicanal y campañas en Qaway CRM',
    windowUrl: 'hub/crm · mensajes-campaigns'
  },
  {
    id: 'automatizaciones-resumen',
    title: 'Automatizaciones & Resumen',
    views: 'AutomatizacionesView · ResumenView',
    icon: Workflow,
    heading: 'Flujos automáticos de operación y KPIs ejecutivos listos para exportar',
    desc: 'Reduce el trabajo manual con reglas en AutomatizacionesView y supervisa el rendimiento del negocio en ResumenView con indicadores clave y exportación directa a CSV.',
    bullets: [
      'Reglas automáticas de asignación y cambio de etapa',
      'Panel ejecutivo con KPIs de ventas y conversión',
      'Exportación limpia de reportes y registros en CSV',
      'Monitoreo de metas comerciales por período'
    ],
    stats: { primary: '14 h', label: 'Ahorradas por vendedor cada semana' },
    image: '/assets/hub-previews/hub-portada.webp',
    imageAlt: 'Vista real del resumen ejecutivo y automatizaciones en Qaway Hub',
    windowUrl: 'hub/crm · automatizaciones-resumen'
  },
  {
    id: 'configuracion-ia',
    title: 'Configuración & Asistente IA',
    views: 'ConfiguracionView · AsistenteIAView · MetricBuilderModal',
    icon: Bot,
    heading: 'Roles por perfil, métricas a medida y copiloto comercial inteligente',
    desc: 'Adapta permisos para management, marketing y sales desde ConfiguracionView, diseña indicadores personalizados con MetricBuilderModal y consulta insights en AsistenteIAView.',
    bullets: [
      'Control de acceso por rol: management, marketing y sales',
      'Constructor visual de métricas a medida (MetricBuilderModal)',
      'Copiloto comercial con recomendaciones en AsistenteIAView',
      'Gobernanza y orden operativo en toda la organización'
    ],
    stats: { primary: '100%', label: 'Visibilidad por rol y métrica personalizada' },
    image: '/assets/hub-previews/preview-pagos.png',
    imageAlt: 'Vista real de configuración, métricas y panel administrativo en Qaway CRM',
    windowUrl: 'hub/crm · configuracion-ia'
  }
]

// Stacked Scroll Layers Data (3 sticky cards)
const ARCHITECTURE_LAYERS = [
  {
    id: 'captura-pipeline',
    step: '01 / CAPTURA Y PIPELINE',
    title: 'Del primer contacto al cierre sin fricción',
    subtitle: 'Organiza la entrada de leads y visualiza cada negociación en tiempo real desde LeadsView y PipelineView.',
    badge: 'Embudo Comercial',
    features: [
      {
        title: 'Captura Unificada de Leads',
        desc: 'Registra prospectos desde formularios, campañas o atención directa con datos estructurados.'
      },
      {
        title: 'Tablero Kanban por Etapas',
        desc: 'Arrastra y actualiza oportunidades entre fases comerciales con visibilidad inmediata.'
      },
      {
        title: 'Calificación y Prioridad',
        desc: 'Identifica qué prospectos tienen mayor intención de compra para enfocar al equipo.'
      },
      {
        title: 'Pronóstico de Cierre',
        desc: 'Proyecta ingresos esperados según el valor y probabilidad de cada trato activo.'
      }
    ]
  },
  {
    id: 'comunicacion-seguimiento',
    step: '02 / COMUNICACIÓN Y SEGUIMIENTO',
    title: 'Cada conversación y tarea conectada al cliente',
    subtitle: 'Integra MensajesView, CampaignsView, ClientesView y TareasView en una sola línea de tiempo operativa.',
    badge: 'Relación 360°',
    features: [
      {
        title: 'Mensajería Multicanal / WhatsApp',
        desc: 'Atiende consultas comerciales desde un entorno centralizado sin chats dispersos.'
      },
      {
        title: 'Ficha 360° de Clientes',
        desc: 'Accede al historial completo de interacciones, tratos y estado de cuenta en segundos.'
      },
      {
        title: 'Campañas con Retorno Medible',
        desc: 'Evalúa qué campañas generan prospectos calificados y cierres efectivos.'
      },
      {
        title: 'Tareas y Recordatorios',
        desc: 'Asigna próximos pasos claros con fechas límite para mantener el ritmo comercial.'
      }
    ]
  },
  {
    id: 'control-automatizacion',
    step: '03 / CONTROL Y AUTOMATIZACIÓN',
    title: 'Escala con reglas automáticas, KPIs e IA',
    subtitle: 'Combina AutomatizacionesView, ResumenView, ConfiguracionView, MetricBuilderModal y AsistenteIAView.',
    badge: 'Inteligencia Operativa',
    features: [
      {
        title: 'Flujos Automáticos',
        desc: 'Dispara acciones y asignaciones repetitivas sin intervención manual del equipo.'
      },
      {
        title: 'Resumen Ejecutivo y CSV',
        desc: 'Visualiza métricas globales del negocio y exporta datos en CSV cuando lo necesites.'
      },
      {
        title: 'Roles y Métricas a Medida',
        desc: 'Perfiles diferenciados para management, marketing y sales con indicadores propios.'
      },
      {
        title: 'Asistente IA Comercial',
        desc: 'Detecta cuellos de botella en el embudo y sugiere acciones concretas de cierre.'
      }
    ]
  }
]

// Interactive Plans by Profile / Team Size
const TEAM_PROFILES = {
  sales: {
    name: 'Equipos Comerciales',
    badge: 'Más Popular',
    plans: [
      {
        id: 'sales-starter',
        title: 'Inicial',
        capacity: 'Hasta 5 usuarios',
        priceMonthly: 29,
        priceAnnual: 23,
        featured: false,
        specs: ['LeadsView y PipelineView', 'ClientesView y TareasView', 'Exportación CSV estándar', 'Soporte por correo']
      },
      {
        id: 'sales-pro',
        title: 'Crecimiento',
        capacity: 'Hasta 15 usuarios',
        priceMonthly: 69,
        priceAnnual: 55,
        featured: true,
        badge: 'Recomendado',
        specs: ['Todo lo del plan Inicial', 'MensajesView multicanal', 'AutomatizacionesView activas', 'ResumenView ejecutivo']
      },
      {
        id: 'sales-scale',
        title: 'Escala',
        capacity: 'Hasta 40 usuarios',
        priceMonthly: 139,
        priceAnnual: 111,
        featured: false,
        specs: ['Todo lo de Crecimiento', 'AsistenteIAView comercial', 'MetricBuilderModal ilimitado', 'Roles sales y management']
      },
      {
        id: 'sales-corp',
        title: 'Corporativo',
        capacity: 'Usuarios ilimitados',
        priceMonthly: 249,
        priceAnnual: 199,
        featured: false,
        specs: ['Múltiples pipelines dedicados', 'Gobernanza avanzada de roles', 'Acompañamiento de despliegue', 'Prioridad en soporte']
      }
    ]
  },
  marketing: {
    name: 'Marketing & Captación',
    badge: 'Conversión',
    plans: [
      {
        id: 'mkt-base',
        title: 'Captación',
        capacity: 'Hasta 5 usuarios',
        priceMonthly: 35,
        priceAnnual: 28,
        featured: false,
        specs: ['LeadsView + CampaignsView', 'Atribución básica de leads', 'Exportación CSV', 'Panel de resumen']
      },
      {
        id: 'mkt-growth',
        title: 'Demanda',
        capacity: 'Hasta 15 usuarios',
        priceMonthly: 79,
        priceAnnual: 63,
        featured: true,
        badge: 'Ideal Campañas',
        specs: ['CampaignsView avanzado', 'MensajesView centralizado', 'Automatizaciones de nutrición', 'Métricas personalizadas']
      },
      {
        id: 'mkt-full',
        title: 'Omnicanal',
        capacity: 'Hasta 35 usuarios',
        priceMonthly: 149,
        priceAnnual: 119,
        featured: false,
        specs: ['Rol marketing dedicado', 'AsistenteIAView de conversión', 'Segmentación por etapas', 'Reportes ejecutivos']
      },
      {
        id: 'mkt-agency',
        title: 'Multi-Equipo',
        capacity: 'Equipos ilimitados',
        priceMonthly: 269,
        priceAnnual: 215,
        featured: false,
        specs: ['Gestión multi-campaña', 'Permisos por unidad', 'MetricBuilderModal completo', 'Soporte dedicado']
      }
    ]
  },
  management: {
    name: 'Dirección & Operación',
    badge: 'Control Total',
    plans: [
      {
        id: 'mgmt-core',
        title: 'Control',
        capacity: 'Hasta 10 usuarios',
        priceMonthly: 59,
        priceAnnual: 47,
        featured: false,
        specs: ['ResumenView y KPIs clave', 'Roles management/marketing/sales', 'Auditoría de pipeline', 'Exportación CSV']
      },
      {
        id: 'mgmt-exec',
        title: 'Ejecutivo',
        capacity: 'Hasta 25 usuarios',
        priceMonthly: 119,
        priceAnnual: 95,
        featured: true,
        badge: 'Mejor Control',
        specs: ['MetricBuilderModal a medida', 'AsistenteIAView estratégico', 'AutomatizacionesView totales', 'Trazabilidad 360°']
      },
      {
        id: 'mgmt-ops',
        title: 'Operación Pro',
        capacity: 'Hasta 60 usuarios',
        priceMonthly: 199,
        priceAnnual: 159,
        featured: false,
        specs: ['Múltiples áreas comerciales', 'ConfiguracionView granular', 'Monitoreo de tareas y SLA', 'Acompañamiento continuo']
      },
      {
        id: 'mgmt-ent',
        title: 'Enterprise',
        capacity: 'A medida',
        priceMonthly: 329,
        priceAnnual: 263,
        featured: false,
        specs: ['Despliegue corporativo', 'Capacitación por roles', 'Integración con Qaway Hub', 'Atención prioritaria']
      }
    ]
  }
}

// FAQ Items
const FAQ_ITEMS = [
  {
    q: '¿Qué módulos reales incluye Qaway CRM al iniciar sesión?',
    a: 'Incluye LeadsView, PipelineView, ClientesView, TareasView, MensajesView, CampaignsView, AutomatizacionesView, ResumenView, ConfiguracionView, el constructor MetricBuilderModal y el copiloto AsistenteIAView.'
  },
  {
    q: '¿Cómo se manejan los permisos entre dirección, marketing y ventas?',
    a: 'Desde ConfiguracionView puedes asignar roles diferenciados para management, marketing y sales, asegurando que cada perfil acceda a las vistas, acciones y métricas que le corresponden.'
  },
  {
    q: '¿Puedo centralizar conversaciones de WhatsApp y campañas en el mismo CRM?',
    a: 'Sí. MensajesView centraliza la atención multicanal y WhatsApp junto al historial del contacto, mientras CampaignsView conecta el rendimiento de tus campañas directamente con los leads y oportunidades del pipeline.'
  },
  {
    q: '¿Es posible crear indicadores personalizados y exportar la información?',
    a: 'Sí. Con MetricBuilderModal puedes definir métricas a medida para tu operación y desde ResumenView puedes consultar KPIs ejecutivos o exportar tus registros en formato CSV en cualquier momento.'
  },
  {
    q: '¿Qué aporta AsistenteIAView al trabajo diario del equipo?',
    a: 'AsistenteIAView analiza el estado de tu embudo, identifica oportunidades estancadas o con mayor probabilidad de cierre y entrega recomendaciones prácticas para acelerar la conversión.'
  }
]

const HERO_PIPELINE_STAGES = [
  { stage: 'Nuevo Lead', count: 28, amount: '$18,400', color: 'bg-[#38BDF8]' },
  { stage: 'Calificado', count: 16, amount: '$32,900', color: 'bg-[#0066FF]' },
  { stage: 'Propuesta', count: 9, amount: '$41,200', color: 'bg-[#1D4ED8]' },
  { stage: 'Cierre', count: 5, amount: '$24,800', color: 'bg-emerald-400' }
]

function PanelPreviewFrame({ src, alt, urlLabel, badgeText, lazy = true, dark = false }) {
  return (
    <div
      className={`rounded-xl border shadow-lg overflow-hidden ${
        dark ? 'bg-[#0F172A] border-slate-700/80' : 'bg-white border-slate-200'
      }`}
    >
      <div
        className={`px-3.5 py-2.5 border-b flex items-center justify-between gap-2 ${
          dark ? 'bg-[#070C17] border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
        </div>
        <span
          className={`text-xs font-medium truncate ${
            dark ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          {urlLabel}
        </span>
        {badgeText ? (
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
              dark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#EFF6FF] text-[#0052CC]'
            }`}
          >
            {badgeText}
          </span>
        ) : (
          <span className="w-8" />
        )}
      </div>
      <div className="aspect-[16/10] w-full overflow-hidden bg-slate-900">
        <img
          src={src}
          alt={alt}
          loading={lazy ? 'lazy' : undefined}
          className="w-full h-full object-cover object-top"
        />
      </div>
    </div>
  )
}

export default function CrmLandingPage() {
  const [timeLeft, setTimeLeft] = useState({ hours: 14, minutes: 35, seconds: 48 })
  const [activeModuleId, setActiveModuleId] = useState('leads-pipeline')
  const [activeProfile, setActiveProfile] = useState('sales')
  const [billingCycle, setBillingCycle] = useState('monthly') // 'monthly' | 'annual'
  const [selectedStageIdx, setSelectedStageIdx] = useState(1)
  const [openFaq, setOpenFaq] = useState(0)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 }
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 }
        return { hours: 24, minutes: 0, seconds: 0 }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const currentProfileData = TEAM_PROFILES[activeProfile]
  const activeStage = HERO_PIPELINE_STAGES[selectedStageIdx]

  return (
    <div className="qaway-landing-root min-h-screen bg-[#09234D] text-[#EFF6FF] font-sans selection:bg-[#0066FF] selection:text-white antialiased overflow-x-hidden">
      <SEO
        title="Qaway CRM | Pipeline Comercial, Mensajería y Asistente IA"
        description="Centraliza leads, pipeline Kanban, clientes 360°, mensajes multicanal, automatizaciones y métricas con IA en Qaway CRM."
      />

      {/* 1. TOP ANNOUNCEMENT BANNER WITH COUNTDOWN */}
      <div className="bg-gradient-to-r from-[#0052CC] to-[#0066FF] text-white text-xs sm:text-sm py-2 px-4 sticky top-0 z-50 shadow-md border-b border-[#38BDF8]/30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium">
            <span className="bg-[#EFF6FF] text-[#06153A] font-bold px-2 py-0.5 rounded text-xs uppercase tracking-wider">
              Acceso Hub
            </span>
            <span>
              Activa tu entorno <strong>Qaway CRM</strong> con onboarding asistido y ahorro anual del <strong>20%</strong>.
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs tabular-nums">
            <div className="flex items-center gap-1.5 bg-[#06153A]/70 px-3 py-1 rounded-full border border-[#38BDF8]/30">
              <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>Cierra en:</span>
              <span className="font-bold text-[#EFF6FF]">
                {String(timeLeft.hours).padStart(2, '0')}h : {String(timeLeft.minutes).padStart(2, '0')}m : {String(timeLeft.seconds).padStart(2, '0')}s
              </span>
            </div>
            <Link
              to={LOGIN_CRM_URL}
              className="hidden md:inline-flex items-center gap-1 font-semibold text-[#EFF6FF] hover:text-[#38BDF8] transition-colors underline decoration-[#38BDF8]/60"
            >
              Solicitar demo <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* 2. MAIN NAVIGATION BAR */}
      <header className="sticky top-[37px] z-40 bg-[#09234D]/92 backdrop-blur-xl border-b border-[#38BDF8]/20 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link to="/landings/crm" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0066FF] via-[#1D4ED8] to-[#38BDF8] p-0.5 flex items-center justify-center shadow-lg shadow-[#0066FF]/25 group-hover:scale-105 transition-transform">
                <div className="w-full h-full bg-[#09234D] rounded-[10px] flex items-center justify-center">
                  <Kanban className="w-5 h-5 text-[#38BDF8]" />
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-bold tracking-tight text-white">Qaway CRM</span>
                  <span className="text-xs bg-[#0066FF]/20 text-[#38BDF8] px-1.5 py-0.5 rounded font-semibold">
                    HUB
                  </span>
                </div>
                <span className="text-xs text-slate-400 tracking-wider uppercase font-medium">Qaway Lab</span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-300">
              <a href="#modulos" className="hover:text-white transition-colors py-2">Módulos</a>
              <a href="#arquitectura" className="hover:text-white transition-colors py-2">Arquitectura</a>
              <a href="#planes" className="hover:text-white transition-colors py-2">Planes</a>
              <a href="#asistente-ia" className="hover:text-white transition-colors py-2 flex items-center gap-1.5">
                Asistente IA
                <span className="bg-gradient-to-r from-[#0066FF] to-[#1D4ED8] text-xs text-white px-1.5 py-0.5 rounded font-bold">
                  IA
                </span>
              </a>
              <a href="#faq" className="hover:text-white transition-colors py-2">FAQ</a>
            </nav>
          </div>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-4">
            <Link
              to={LOGIN_CRM_URL}
              className="text-sm font-medium text-slate-300 hover:text-white px-3 py-2 transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              to={LOGIN_CRM_URL}
              className="inline-flex items-center justify-center gap-2 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-lg shadow-[#0066FF]/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Solicitar demo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 text-slate-400 hover:text-white focus:outline-none"
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-[#09234D] border-b border-[#38BDF8]/20 px-6 py-6 space-y-4"
            >
              <nav className="flex flex-col space-y-3 text-base font-medium text-slate-200">
                <a href="#modulos" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">Módulos</a>
                <a href="#arquitectura" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">Arquitectura</a>
                <a href="#planes" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">Planes</a>
                <a href="#asistente-ia" onClick={() => setMobileMenuOpen(false)} className="hover:text-white flex items-center gap-2">
                  Asistente IA <span className="bg-[#0066FF] text-xs text-white px-1.5 rounded">IA</span>
                </a>
                <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="hover:text-white">FAQ</a>
              </nav>
              <div className="pt-4 border-t border-[#38BDF8]/20 flex flex-col gap-3">
                <Link
                  to={LOGIN_CRM_URL}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center bg-[#0F3268] hover:bg-[#164285] text-white font-semibold py-3 rounded-lg border border-[#38BDF8]/25"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to={LOGIN_CRM_URL}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold py-3 rounded-lg shadow-md"
                >
                  Solicitar demo
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* 3. HERO SECTION */}
      <section className="relative pt-16 pb-24 md:pt-24 md:pb-32 overflow-hidden bg-gradient-to-br from-[#0A3A8A] via-[#0B3275] to-[#09234D]">
        {/* Ambient Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] md:w-[900px] h-[400px] bg-gradient-to-tr from-[#38BDF8]/20 via-[#0066FF]/20 to-[#60A5FA]/15 blur-[130px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 -left-40 w-96 h-96 bg-[#38BDF8]/15 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Content */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-7 space-y-6 text-center lg:text-left"
            >
              {/* Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#09234D]/70 border border-[#38BDF8]/35 text-[#BAE6FD] text-xs font-semibold backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>CRM Comercial de Nueva Generación en Qaway Hub</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.12]">
                Convierte cada lead en cierre con{' '}
                <span className="bg-gradient-to-r from-[#7DD3FC] via-[#FFFFFF] to-[#BAE6FD] bg-clip-text text-transparent">
                  Inteligencia Comercial
                </span>
              </h1>

              {/* Subheadline */}
              <p className="text-lg sm:text-xl text-blue-100/90 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
                Unifica la captura de prospectos, el tablero Kanban de tu pipeline, la ficha 360° de clientes, mensajería multicanal y automatizaciones con Asistente IA en un solo espacio de trabajo.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  to={LOGIN_CRM_URL}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-base px-8 py-4 rounded-xl border border-[#60A5FA]/50 shadow-lg shadow-[#06153A]/40 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>Solicitar demo</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>

                <a
                  href="#modulos"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#09234D]/70 hover:bg-[#0F3268] text-[#EFF6FF] border border-[#38BDF8]/30 font-semibold text-base px-6 py-4 rounded-xl transition-all"
                >
                  <Play className="w-4 h-4 text-[#38BDF8] fill-[#38BDF8]" />
                  <span>Explorar módulos reales</span>
                </a>
              </div>

              {/* Feature Micro-points */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-y-2 gap-x-6 text-xs text-blue-100 pt-2 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Pipeline Kanban en tiempo real
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Roles management, marketing y sales
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Exportación CSV y métricas a medida
                </span>
              </div>

              {/* Social Proof Badges */}
              <div className="pt-6 border-t border-[#38BDF8]/20 grid grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0">
                <div className="flex flex-col items-center lg:items-start">
                  <div className="flex text-amber-400 mb-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-white tabular-nums">4.9 / 5 Valoración</span>
                  <span className="text-xs text-blue-200/80">Equipos B2B y Servicios</span>
                </div>

                <div className="flex flex-col items-center lg:items-start">
                  <div className="flex text-emerald-400 mb-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-white tabular-nums">+38% Conversión</span>
                  <span className="text-xs text-blue-200/80">Seguimiento estructurado</span>
                </div>

                <div className="flex flex-col items-center lg:items-start">
                  <span className="text-sm font-extrabold text-[#7DD3FC] mb-0.5 tabular-nums">10 Módulos</span>
                  <span className="text-xs font-bold text-white">Suite Integrada</span>
                  <span className="text-xs text-blue-200/80">Sin hojas dispersas</span>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive CRM Dashboard Preview */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="lg:col-span-5 relative"
            >
              <div className="relative rounded-2xl bg-[#F8FAFC] p-3 border border-[#BAE6FD]/60 shadow-2xl shadow-[#06153A]/50 space-y-3">
                <PanelPreviewFrame
                  src="/assets/hub-previews/preview-crm.jpg"
                  alt="Vista real del panel Qaway CRM en Qaway Hub"
                  urlLabel="hub/crm · pipeline-comercial"
                  badgeText="ONLINE"
                  lazy={false}
                  dark={false}
                />

                {/* Interactive Pipeline Stage Selector */}
                <div className="bg-[#EFF6FF] p-3.5 rounded-xl border border-[#BFDBFE] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#09234D] uppercase tracking-wider">
                      Etapa del Pipeline
                    </span>
                    <span className="text-xs text-[#0052CC] font-semibold tabular-nums">
                      {activeStage.count} tratos · {activeStage.amount}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HERO_PIPELINE_STAGES.map((item, idx) => (
                      <button
                        key={item.stage}
                        type="button"
                        onClick={() => setSelectedStageIdx(idx)}
                        className={`px-2 py-2 rounded-lg text-center transition-all border ${
                          selectedStageIdx === idx
                            ? 'bg-[#0066FF] text-white border-[#0052CC] shadow-md shadow-[#0066FF]/25'
                            : 'bg-white text-[#0F172A] border-slate-200 hover:border-[#0066FF]/50 hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <div className="font-semibold truncate">{item.stage}</div>
                        <div className="text-xs opacity-80 tabular-nums">{item.count}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating Badge */}
              <div className="absolute -bottom-5 -left-5 bg-[#09234D]/95 border border-[#38BDF8]/35 px-4 py-2.5 rounded-xl shadow-xl items-center gap-3 backdrop-blur-md hidden sm:flex">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white">Datos Centralizados</div>
                  <div className="text-xs text-slate-400">Roles y trazabilidad 360°</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. CAPABILITIES STRIP */}
      <section className="py-10 bg-[#FFFFFF] border-y border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-6">
            Módulos Reales Conectados Dentro del Ecosistema Qaway Hub
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-14">
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">LEADS</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">PIPELINE</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">CLIENTES</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">MENSAJES</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">CAMPAIGNS</span>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[#0F172A]">AUTOMATIZACIONES</span>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE CRM MODULES SELECTOR */}
      <section id="modulos" className="py-24 relative bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
              Módulos Reales de 1-crm
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              Explora cada módulo operativo de Qaway CRM
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Selecciona un bloque funcional para revisar sus vistas reales, capacidades clave y cómo impulsa el cierre comercial de tu equipo.
            </p>
          </div>

          {/* Interactive Module Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 p-2 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] max-w-5xl mx-auto mb-12 shadow-sm">
            {CRM_MODULES.map((mod) => {
              const Icon = mod.icon
              const isActive = activeModuleId === mod.id
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModuleId(mod.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-[#0066FF] text-white shadow-md shadow-[#0066FF]/25'
                      : 'text-slate-700 hover:text-[#0F172A] hover:bg-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0066FF]'}`} />
                  <span>{mod.title}</span>
                </button>
              )
            })}
          </div>

          {/* Active Module Detail Card */}
          <AnimatePresence mode="wait">
            {CRM_MODULES.filter(m => m.id === activeModuleId).map((item) => {
              const ActiveIcon = item.icon
              return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="bg-white border border-[#E2E8F0] rounded-3xl p-8 sm:p-12 shadow-xl shadow-slate-200/60"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6 space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#0066FF] border border-[#0066FF]/15 flex items-center justify-center shrink-0">
                        <ActiveIcon className="w-4 h-4" />
                      </div>
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
                        {item.views}
                      </div>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-bold text-[#0F172A] leading-snug">
                      {item.heading}
                    </h3>
                    <p className="text-slate-600 text-base leading-relaxed">
                      {item.desc}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {item.bullets.map((bullet, idx) => (
                        <div key={idx} className="flex items-start gap-2.5 text-sm text-[#0F172A]">
                          <CheckCircle2 className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" />
                          <span>{bullet}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 flex flex-wrap items-center gap-6">
                      <Link
                        to={LOGIN_CRM_URL}
                        className="inline-flex items-center gap-2 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-sm px-6 py-3 rounded-xl transition-all shadow-md shadow-[#0066FF]/25"
                      >
                        <span>Probar {item.title} en el Hub</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-black text-[#0066FF] tabular-nums">
                          {item.stats.primary}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {item.stats.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <PanelPreviewFrame
                      src={item.image}
                      alt={item.imageAlt}
                      urlLabel={item.windowUrl}
                      badgeText={item.title}
                      lazy
                    />
                  </div>
                </div>
              </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* 6. STACKED STICKY CARDS (3 LAYERS) */}
      <section id="arquitectura" className="py-24 bg-[#09234D] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0F3268] border border-[#38BDF8]/35 text-[#7DD3FC] text-xs font-semibold">
              Arquitectura Comercial
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Diseñado en 3 capas para ordenar tu operación de punta a punta
            </h2>
            <p className="text-blue-100/85 text-base sm:text-lg">
              Cada módulo comparte la misma base de datos para que marketing, ventas y dirección trabajen con información única y actualizada.
            </p>
          </div>

          <div className="space-y-8">
            {ARCHITECTURE_LAYERS.map((layer) => (
              <div
                key={layer.id}
                className="sticky top-28 rounded-3xl p-8 sm:p-12 bg-[#0F3268] border border-[#38BDF8]/25 shadow-2xl transition-all duration-300"
              >
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-8 border-b border-[#38BDF8]/20">
                  <div>
                    <span className="text-xs font-bold tracking-widest text-[#7DD3FC] uppercase tabular-nums">
                      {layer.step}
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
                      {layer.title}
                    </h3>
                    <p className="text-blue-100/85 text-sm sm:text-base mt-2 max-w-2xl">
                      {layer.subtitle}
                    </p>
                  </div>

                  <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#071D42] text-[#7DD3FC] border border-[#38BDF8]/35 whitespace-nowrap">
                    {layer.badge}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-8">
                  {layer.features.map((feat, fIdx) => (
                    <div
                      key={fIdx}
                      className="bg-[#071D42] p-5 rounded-2xl border border-[#38BDF8]/20 hover:border-[#38BDF8]/50 transition-colors space-y-2.5"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#0F3268] border border-[#38BDF8]/30 text-[#7DD3FC] flex items-center justify-center font-bold text-xs tabular-nums">
                        0{fIdx + 1}
                      </div>
                      <h4 className="text-sm font-bold text-white">{feat.title}</h4>
                      <p className="text-xs text-blue-100/80 leading-relaxed">{feat.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. SPEED & CLOSING COMPARISON BENCHMARKS */}
      <section className="py-20 bg-[#FFFFFF] border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
                Comparativa de Velocidad y Cierre
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] leading-tight">
                Deja atrás las hojas sueltas y los seguimientos perdidos
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                Responder tarde o perder el contexto de una conversación reduce drásticamente la tasa de cierre. Centralizar pipeline, mensajes y tareas acelera cada etapa comercial.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[#0F172A]">Qaway CRM (Pipeline + Mensajes + Automatizaciones)</span>
                    <span className="text-[#0066FF] tabular-nums">2 min respuesta · 3.2x cierre</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0066FF] rounded-full w-[92%]" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-600">CRM tradicional sin mensajería integrada</span>
                    <span className="text-amber-600 tabular-nums">45 min respuesta</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-amber-500 rounded-full w-[55%]" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-slate-600">Hojas de cálculo y WhatsApp personal</span>
                    <span className="text-rose-600 tabular-nums">4+ horas (seguimiento manual)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500 rounded-full w-[24%]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4">
              <div className="bg-[#EFF6FF] p-6 rounded-2xl border border-[#0066FF]/15 text-center space-y-2">
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0066FF] tabular-nums">3.2x</div>
                <div className="text-sm font-bold text-[#0F172A]">Agilidad de Cierre</div>
                <p className="text-xs text-slate-600">Con etapas Kanban claras y tareas conectadas</p>
              </div>

              <div className="bg-[#EFF6FF] p-6 rounded-2xl border border-[#0066FF]/15 text-center space-y-2">
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0052CC] tabular-nums">100%</div>
                <div className="text-sm font-bold text-[#0F172A]">Historial Unificado</div>
                <p className="text-xs text-slate-600">Leads, clientes, mensajes y campañas en un lugar</p>
              </div>

              <div className="bg-[#EFF6FF] p-6 rounded-2xl border border-[#0066FF]/15 text-center space-y-2">
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0066FF] tabular-nums">3 Roles</div>
                <div className="text-sm font-bold text-[#0F172A]">Control por Perfil</div>
                <p className="text-xs text-slate-600">Management, marketing y sales bien delimitados</p>
              </div>

              <div className="bg-[#EFF6FF] p-6 rounded-2xl border border-[#0066FF]/15 text-center space-y-2">
                <div className="text-3xl sm:text-4xl font-extrabold text-[#0052CC] tabular-nums">1 Clic</div>
                <div className="text-sm font-bold text-[#0F172A]">Exportación CSV</div>
                <p className="text-xs text-slate-600">KPIs de ResumenView listos para directorio</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. INTERACTIVE PLANS & TEAM SELECTOR */}
      <section id="planes" className="py-24 bg-[#FFFFFF] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
              Planes Flexibles por Perfil
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              Elige el plan ideal según tu equipo y volumen
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Escala usuarios, automatizaciones y analítica conforme crece tu operación comercial.
            </p>

            {/* Profile Selector Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
              {Object.keys(TEAM_PROFILES).map((key) => {
                const profile = TEAM_PROFILES[key]
                const isActive = activeProfile === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveProfile(key)}
                    className={`flex items-center gap-2.5 px-6 py-3 rounded-xl font-bold text-sm transition-all border ${
                      isActive
                        ? 'bg-[#0066FF] text-white border-[#0052CC] shadow-lg shadow-[#0066FF]/25 scale-105'
                        : 'bg-white text-slate-700 border-slate-200 hover:text-[#0F172A] hover:border-[#0066FF]/40'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>{profile.name}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-normal ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {profile.badge}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Monthly / Annual Toggle */}
            <div className="flex items-center justify-center gap-3 pt-3">
              <span className={`text-xs font-semibold ${billingCycle === 'monthly' ? 'text-[#0F172A]' : 'text-slate-500'}`}>
                Facturación Mensual
              </span>
              <button
                type="button"
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
                aria-label="Cambiar ciclo de facturación"
                className="w-12 h-6 bg-slate-300 rounded-full p-0.5 transition-colors relative border border-slate-300"
              >
                <div
                  className={`w-5 h-5 bg-[#0066FF] rounded-full shadow-md transition-transform ${
                    billingCycle === 'annual' ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className={`text-xs font-semibold ${billingCycle === 'annual' ? 'text-[#0F172A]' : 'text-slate-500'}`}>
                Anual <span className="text-[#0052CC] font-bold">(20% dto.)</span>
              </span>
            </div>
          </div>

          {/* Pricing Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {currentProfileData.plans.map((plan) => {
              const price = billingCycle === 'monthly' ? plan.priceMonthly : plan.priceAnnual
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                    plan.featured
                      ? 'bg-gradient-to-b from-[#0066FF] to-[#0052CC] text-white border-2 border-[#38BDF8]/60 shadow-2xl shadow-[#0066FF]/30 scale-[1.03] z-10'
                      : 'bg-[#F8FAFC] border border-slate-200 hover:border-[#0066FF]/40 shadow-sm'
                  }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#09234D] text-[#7DD3FC] text-xs font-bold px-3.5 py-1 rounded-full uppercase tracking-wider shadow-md whitespace-nowrap border border-[#38BDF8]/40">
                      {plan.badge}
                    </div>
                  )}

                  <div className="space-y-6">
                    <div>
                      <div
                        className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                          plan.featured ? 'text-[#EFF6FF]' : 'text-[#0066FF]'
                        }`}
                      >
                        {currentProfileData.name}
                      </div>
                      <div className={`text-2xl font-black ${plan.featured ? 'text-white' : 'text-[#0F172A]'}`}>
                        {plan.title}
                      </div>
                      <div className={`text-xs mt-1 ${plan.featured ? 'text-blue-100' : 'text-slate-500'}`}>
                        {plan.capacity}
                      </div>
                      <div className={`text-3xl font-extrabold tabular-nums mt-3 ${plan.featured ? 'text-white' : 'text-[#0F172A]'}`}>
                        ${price}
                        <span className={`text-sm font-normal ${plan.featured ? 'text-blue-100' : 'text-slate-500'}`}>
                          /mes
                        </span>
                      </div>
                      <div className={`text-xs mt-1 ${plan.featured ? 'text-blue-100' : 'text-slate-500'}`}>
                        {billingCycle === 'monthly' ? 'Facturado mensualmente' : 'Facturado anualmente'}
                      </div>
                    </div>

                    <div className={`border-t pt-5 space-y-3 ${plan.featured ? 'border-white/20' : 'border-slate-200'}`}>
                      {plan.specs.map((spec, idx) => (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 text-xs ${plan.featured ? 'text-white' : 'text-slate-700'}`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              plan.featured ? 'text-emerald-300' : 'text-[#0066FF]'
                            }`}
                          />
                          <span>{spec}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-8">
                    <Link
                      to={LOGIN_CRM_URL}
                      className={`w-full py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-center block transition-all ${
                        plan.featured
                          ? 'bg-white hover:bg-[#EFF6FF] text-[#0052CC] shadow-lg'
                          : 'bg-[#EFF6FF] hover:bg-[#0066FF] text-[#0052CC] hover:text-white border border-[#0066FF]/20'
                      }`}
                    >
                      Solicitar demo
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-12 text-center text-xs text-slate-600">
            * Todos los planes incluyen acceso seguro por roles en Qaway Hub, respaldo automático y exportación de datos en CSV.
          </div>
        </div>
      </section>

      {/* 9. ASISTENTE IA CRM SHOWCASE */}
      <section id="asistente-ia" className="py-24 bg-[#F1F6FD]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
                <Bot className="w-3.5 h-3.5 text-[#0066FF]" />
                <span>AsistenteIAView · MetricBuilderModal</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] leading-tight">
                Tu Copiloto Comercial con Inteligencia Artificial dentro del CRM
              </h2>
              <p className="text-slate-600 text-base leading-relaxed">
                AsistenteIAView analiza el movimiento de tu pipeline, detecta tratos sin seguimiento y te ayuda a interpretar métricas personalizadas creadas con MetricBuilderModal para tomar mejores decisiones comerciales.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start gap-3 text-sm text-slate-600">
                  <CheckCircle2 className="w-5 h-5 text-[#0066FF] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#0F172A]">Detección de cuellos de botella:</strong> Identifica en qué etapa del Kanban se detienen más oportunidades.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm text-slate-600">
                  <CheckCircle2 className="w-5 h-5 text-[#0066FF] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#0F172A]">Métricas a medida con MetricBuilderModal:</strong> Crea indicadores específicos para ventas, marketing o dirección.
                  </div>
                </div>

                <div className="flex items-start gap-3 text-sm text-slate-600">
                  <CheckCircle2 className="w-5 h-5 text-[#0066FF] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[#0F172A]">Priorización diaria accionable:</strong> Sugiere próximos pasos y tareas clave para aumentar la conversión.
                  </div>
                </div>
              </div>
            </div>

            {/* AI Assistant Showcase with Real Preview */}
            <div className="lg:col-span-6 space-y-4">
              <PanelPreviewFrame
                src="/assets/hub-previews/preview-agentes.webp"
                alt="Vista real del Asistente IA y agentes comerciales en Qaway CRM"
                urlLabel="hub/crm · asistente-ia"
                badgeText="IA Activa"
                lazy
                dark={false}
              />

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-lg space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#0F172A] font-bold">
                    <Sparkles className="w-4 h-4 text-[#0066FF]" />
                    <span>Recomendación de AsistenteIAView</span>
                  </div>
                  <span className="text-xs bg-[#EFF6FF] text-[#0052CC] px-2.5 py-0.5 rounded-full border border-[#0066FF]/20 font-semibold">
                    PipelineView
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  Hay <strong className="text-[#0F172A] tabular-nums">6 oportunidades</strong> en etapa Propuesta con más de <strong className="text-[#0F172A] tabular-nums">48 horas</strong> sin tarea asignada (<strong className="text-[#0066FF] tabular-nums">$28,500</strong> en juego).
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to={LOGIN_CRM_URL}
                    className="bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold px-3.5 py-2 rounded-lg text-xs transition-colors"
                  >
                    Ejecutar en CRM
                  </Link>
                  <a
                    href="#modulos"
                    className="bg-[#F8FAFC] hover:bg-slate-100 text-[#0F172A] px-3.5 py-2 rounded-lg text-xs border border-slate-200 transition-colors font-medium"
                  >
                    Ver módulos
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. TESTIMONIALS */}
      <section className="py-24 bg-[#FFFFFF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#0066FF]/20 text-[#0052CC] text-xs font-semibold">
              Casos Reales de Equipos Comerciales
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              Equipos que ordenaron su embudo con Qaway CRM
            </h2>
            <p className="text-slate-600 text-base">
              Empresas de servicios, agencias y áreas comerciales B2B que centralizaron su seguimiento en el Hub.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-[#F8FAFC] p-8 rounded-3xl border border-slate-200 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed italic">
                  "Pasamos de tener leads en hojas de cálculo a controlar todo el embudo en PipelineView. Nuestro tiempo de respuesta bajó a menos de 5 minutos."
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#0066FF] to-[#38BDF8] flex items-center justify-center font-bold text-white">
                  CR
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0F172A]">Carlos Ramírez</div>
                  <div className="text-xs text-slate-500">Director Comercial, Grupo Andino</div>
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAFC] p-8 rounded-3xl border border-slate-200 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed italic">
                  "Tener MensajesView y CampaignsView conectados nos permitió saber exactamente qué campaña traía clientes reales y no solo clics."
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-[#38BDF8] flex items-center justify-center font-bold text-white">
                  VL
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0F172A]">Valeria López</div>
                  <div className="text-xs text-slate-500">Líder de Marketing, Soluciones Norte</div>
                </div>
              </div>
            </div>

            <div className="bg-[#F8FAFC] p-8 rounded-3xl border border-slate-200 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-sm leading-relaxed italic">
                  "Con ResumenView y las métricas personalizadas de MetricBuilderModal preparamos los comités semanales en segundos y exportamos CSV al instante."
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-slate-200">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#1D4ED8] to-[#0066FF] flex items-center justify-center font-bold text-white">
                  DM
                </div>
                <div>
                  <div className="text-sm font-bold text-[#0F172A]">Diego Mendoza</div>
                  <div className="text-xs text-slate-500">Gerente General, Nexo Digital</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. ADOPTION PROMISE BANNER */}
      <section className="py-20 bg-gradient-to-r from-[#0066FF] to-[#0052CC] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8 text-center lg:text-left">
            <div className="space-y-3 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-[#EFF6FF]">
                Implementación Guiada
              </span>
              <h2 className="text-3xl font-extrabold text-white">
                Pasa tus leads y clientes a Qaway CRM sin detener tus ventas
              </h2>
              <p className="text-blue-100 text-sm sm:text-base">
                Configura tus etapas de pipeline, roles de equipo y automatizaciones desde el primer día con acceso directo al Hub.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <Link
                to={LOGIN_CRM_URL}
                className="bg-white hover:bg-[#EFF6FF] text-[#0052CC] font-bold px-8 py-3.5 rounded-xl shadow-lg transition-all hover:scale-105"
              >
                Iniciar sesión en CRM
              </Link>
              <a
                href="#planes"
                className="text-white hover:text-[#EFF6FF] font-semibold text-sm px-4 py-3 underline decoration-white/70"
              >
                Comparar planes
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 12. FAQ ACCORDION */}
      <section id="faq" className="py-24 bg-[#F8FAFC]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFF6FF] text-[#0052CC] text-xs font-semibold border border-[#0066FF]/20">
              Preguntas Frecuentes
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A]">
              Todo sobre Qaway CRM
            </h2>
            <p className="text-slate-600 text-sm sm:text-base">
              Resolvemos las dudas más comunes sobre módulos, roles, mensajería e inteligencia artificial.
            </p>
          </div>

          <div className="space-y-4">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index
              return (
                <div
                  key={index}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden transition-all shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-bold text-[#0F172A] text-base focus:outline-none"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-[#0066FF] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="px-6 pb-6 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3"
                      >
                        {item.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 13. BOTTOM HIGH-CONVERSION CTA BANNER */}
      <section className="py-24 bg-[#09234D] relative overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 text-center relative z-10 space-y-8">
          <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
            ¿Listo para acelerar tus cierres con Qaway CRM?
          </h2>
          <p className="text-blue-100/85 text-lg max-w-2xl mx-auto">
            Centraliza Leads, Pipeline, Clientes, Mensajes, Automatizaciones y Asistente IA en un solo entorno profesional.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={LOGIN_CRM_URL}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-bold text-base px-9 py-4 rounded-xl border border-[#60A5FA]/50 shadow-xl shadow-[#06153A]/40 transition-all hover:scale-105"
            >
              <span>Solicitar demo</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to={LOGIN_CRM_URL}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0F3268] hover:bg-[#164285] text-[#EFF6FF] border border-[#38BDF8]/30 font-semibold text-base px-8 py-4 rounded-xl transition-all"
            >
              <span>Iniciar sesión</span>
            </Link>
          </div>
          <div className="text-xs text-blue-200/80">
            Acceso directo en /hub/crm · Roles configurables · Exportación CSV incluida
          </div>
        </div>
      </section>

      {/* 14. FOOTER */}
      <footer className="bg-[#06153A] text-slate-300 text-xs py-16 border-t border-[#38BDF8]/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <Kanban className="w-6 h-6 text-[#38BDF8]" />
                <span className="text-lg font-bold text-white tracking-tight">Qaway CRM</span>
              </div>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Plataforma CRM comercial integrada en Qaway Hub para gestionar prospectos, pipeline, clientes, mensajes multicanal y automatizaciones con IA.
              </p>
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>ONLINE · Todos los módulos operativos</span>
              </div>
            </div>

            <div>
              <div className="text-white font-bold text-sm mb-4">Módulos CRM</div>
              <ul className="space-y-2.5">
                <li><a href="#modulos" className="hover:text-white transition-colors">Leads & Pipeline</a></li>
                <li><a href="#modulos" className="hover:text-white transition-colors">Clientes & Tareas</a></li>
                <li><a href="#modulos" className="hover:text-white transition-colors">Mensajes & Campañas</a></li>
                <li><a href="#modulos" className="hover:text-white transition-colors">Automatizaciones & Resumen</a></li>
              </ul>
            </div>

            <div>
              <div className="text-white font-bold text-sm mb-4">Plataforma</div>
              <ul className="space-y-2.5">
                <li><a href="#arquitectura" className="hover:text-white transition-colors">Arquitectura 3 Capas</a></li>
                <li><a href="#asistente-ia" className="hover:text-white transition-colors">Asistente IA CRM</a></li>
                <li><a href="#planes" className="hover:text-white transition-colors">Planes y Perfiles</a></li>
                <li><a href="#faq" className="hover:text-white transition-colors">Preguntas Frecuentes</a></li>
              </ul>
            </div>

            <div>
              <div className="text-white font-bold text-sm mb-4">Acceso</div>
              <ul className="space-y-2.5">
                <li><Link to={LOGIN_CRM_URL} className="hover:text-white transition-colors">Iniciar sesión</Link></li>
                <li><Link to={LOGIN_CRM_URL} className="hover:text-white transition-colors">Solicitar demo</Link></li>
                <li><Link to="/" className="hover:text-white transition-colors">Qaway Lab Inicio</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-[#38BDF8]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <div>
              © {new Date().getFullYear()} Qaway Lab. Todos los derechos reservados.
            </div>
            <div className="flex items-center gap-6">
              <Link to="/" className="hover:text-slate-300 transition-colors">Inicio</Link>
              <Link to="/landings/crm" className="text-[#38BDF8] font-semibold">Qaway CRM</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
