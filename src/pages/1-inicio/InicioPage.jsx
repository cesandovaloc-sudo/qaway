import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Globe,
  Layers,
  FolderKanban,
  Star,
  MessageCircle,
  ShieldCheck,
  Lock,
  Building2,
  Rocket,
  Briefcase,
  Loader2,
} from 'lucide-react'
import { WHATSAPP_LINK } from '@/data/navigation'
import { supabase } from '@/config/supabase'
import { enviarFormularioContacto } from '@/services/contactoService'
import { trackLead } from '@/lib/analytics/metaPixel'
// Shell compartido de la web: vive en 14-web-v2/shared y se importa por alias
// absoluto para que el path fisico del shell no acople a las paginas.
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'
import { WebH1, WebH2, WebCardTitle, WebLead, WebSectionLead } from '@/pages/14-web-v2/shared/WebTypography'
import { V2_ROUTES } from '@/pages/14-web-v2/config/routes'
import { QawayTestimonialsSection } from '@/pages/14-web-v2/landings/desarrollo-web/components/QawayTestimonialsSection'
import '@/pages/14-web-v2/shared/qaway-landing.css'
import heroWebImg from '@/pages/14-web-v2/landings/desarrollo-web/assets/Hero-1.webp'

const PILLAR_CARDS = [
  {
    icon: Layers,
    eyebrow: 'SOFTWARE OPERATIVO',
    title: 'Qaway Hub (Apps SaaS)',
    description:
      'Ecosistema de 14 herramientas reales: Agentes IA, Inventario ERP, Agenda, Academy, Gestor de Proyectos y CRM.',
    cta: 'Explorar Qaway Hub',
    path: V2_ROUTES.hub,
  },
  {
    icon: Globe,
    eyebrow: 'PRESENCIA DIGITAL',
    title: 'Desarrollo Web & Landings',
    description:
      'Sitios corporativos, tiendas online y landing pages optimizadas para captar clientes desde Google y campañas.',
    cta: 'Ver Desarrollo Web',
    path: V2_ROUTES.desarrolloWeb,
  },
  {
    icon: FolderKanban,
    eyebrow: 'CASOS REALES',
    title: 'Proyectos & Implementaciones',
    description:
      'Explora webs y sistemas implementados para inmobiliarias, clínicas, comercio, educación y constructoras.',
    cta: 'Ver Proyectos',
    path: V2_ROUTES.proyectos,
  },
]

const CLIENT_PROFILES = [
  {
    id: 'emprendedores',
    label: 'Emprendedores & Marcas',
    icon: Rocket,
    metricTitle: 'Salida a producción en 7 días',
    metricLabel: 'Tu presencia web lista para recibir consultas por WhatsApp.',
    stack: ['Landing Page o Web Comercial', 'Botón WhatsApp directo', 'Optimización móvil y velocidad'],
    headline: 'Empieza a captar clientes con una web profesional desde el día uno',
    summary:
      'Ideal para negocios que necesitan transmitir confianza rápida en campañas de Meta o Google y convertir visitas en conversaciones.',
    bullets: [
      'Landing page o web comercial adaptada a tu identidad visual',
      'Botón directo a WhatsApp con mensaje prellenado',
      'Velocidad optimizada para celulares y SEO inicial',
    ],
    cta: 'Ver planes de Desarrollo Web',
    path: V2_ROUTES.desarrolloWeb,
  },
  {
    id: 'pymes',
    label: 'Pymes en Crecimiento',
    icon: Briefcase,
    metricTitle: 'Operación centralizada en 1 Hub',
    metricLabel: 'Conecta ventas, inventario, citas y atención en una sola cuenta.',
    stack: ['Qaway Inventario & ERP', 'Qaway Agenda & Citas', 'Agentes IA para WhatsApp'],
    headline: 'Ordena ventas, stock, citas y atención sin hojas sueltas',
    summary:
      'Conecta tu catálogo, control de inventario multisede, agenda de reservas y agentes consultivos en un entorno unificado.',
    bullets: [
      'Control de inventario, Kardex y cotizaciones en tiempo real',
      'Agendamiento público estilo Calendly para clientes',
      'Agentes de IA entrenados con tu catálogo y reglas',
    ],
    cta: 'Explorar herramientas del Hub',
    path: V2_ROUTES.hub,
  },
  {
    id: 'equipos',
    label: 'Empresas & Equipos',
    icon: Building2,
    metricTitle: 'Control multi-sede y por roles',
    metricLabel: 'Supervisión por áreas, sedes, responsables y cronogramas.',
    stack: ['Gestor de Proyectos (Gantt)', 'Permisos por sede y rol', 'Notificaciones y auditoría'],
    headline: 'Supervisa proyectos, obras, áreas y entregas con trazabilidad total',
    summary:
      'Pensado para organizaciones con múltiples frentes de trabajo que necesitan cronogramas Gantt, responsables y auditoría.',
    bullets: [
      'Cronograma Gantt con fases, hitos y seguimiento por sede',
      'Permisos granulares por empresa, área y rol',
      'Notificaciones centralizadas y reportes ejecutivos',
    ],
    cta: 'Ver Gestor de Proyectos',
    path: V2_ROUTES.gestorProyectos,
  },
]

const FEATURED_SHOWCASE = [
  {
    badge: 'IA & Gobernanza',
    category: 'Inteligencia Artificial',
    title: 'Agentes de IA Responsable',
    description:
      'Entrenamiento, simulador y despliegue de agentes consultivos para WhatsApp Business y web con control de marca.',
    image: '/assets/hub-previews/preview-agentes.webp',
    path: '/hub/agentes',
  },
  {
    badge: 'ERP Comercial',
    category: 'Logística & Ventas',
    title: 'Qaway Inventario & ERP',
    description:
      'Control multisede de stock, Kardex, digitalización de productos con IA, cotizaciones y facturación electrónica.',
    image: '/assets/hub-previews/preview-inventario.png',
    path: V2_ROUTES.inventario,
  },
  {
    badge: 'Alta Conversión',
    category: 'Diseño & Desarrollo',
    title: 'Webs, Landings & Tiendas',
    description:
      'Arquitecturas web rápidas, adaptadas a tu identidad visual y conectadas directamente a tu WhatsApp.',
    image: heroWebImg,
    path: V2_ROUTES.desarrolloWeb,
  },
]

const CONTROL_ITEMS = [
  {
    title: 'Aislamiento real de datos por empresa (RLS)',
    description:
      'Cada organización opera en su propio espacio aislado en PostgreSQL con Row Level Security. Ningún equipo ve información de otra empresa ni se mezclan sesiones entre módulos.',
  },
  {
    title: 'Roles, sedes y permisos por módulo',
    description:
      'Define quién administra, quién edita cronogramas o inventario y quién solo consulta reportes según su sede o unidad asignada.',
  },
  {
    title: 'Diseño y código propios, sin plantillas genéricas',
    description:
      'Tanto nuestras webs como las apps del Hub comparten estándares consistentes de velocidad, accesibilidad móvil y experiencia de uso.',
  },
  {
    title: 'Acompañamiento directo en implementación',
    description:
      'Te ayudamos en la configuración inicial, carga de catálogo o estructura de proyecto y puesta en marcha en producción.',
  },
]

const INTEREST_OPTIONS = [
  'Desarrollo Web & Landing Page',
  'Qaway Hub (Inventario, Agenda, CRM)',
  'Gestor de Proyectos',
  'Agentes de IA para WhatsApp / Web',
  'Asesoría general para mi negocio',
]

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1]

function HomeInterestSelect({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5">
      <label
        htmlFor="home-interest-select"
        className="text-[11px] font-extrabold tracking-[0.08em] text-[#71717a]"
      >
        ¿QUÉ NECESITAS?
      </label>
      <button
        id="home-interest-select"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border bg-[#fcfcfd] px-3.5 text-left text-[14px] text-[#18181b] outline-none transition-all ${
          open
            ? 'border-[var(--qw2-primary)] bg-white ring-2 ring-[var(--qw2-primary)]/15'
            : 'border-[#e4e4e7] hover:border-[#cbd5e1]'
        }`}
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#71717a] transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--qw2-primary)]' : ''
          }`}
        />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-labelledby="home-interest-select"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 overflow-hidden rounded-xl border border-[#e4e4e7] bg-white p-1.5 shadow-[0_14px_34px_rgba(17,17,17,0.12)]"
        >
          {INTEREST_OPTIONS.map((opt) => {
            const isSelected = opt === value
            return (
              <li key={opt} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt)
                    setOpen(false)
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13.5px] transition-colors ${
                    isSelected
                      ? 'bg-[#eff4ff] font-semibold text-[var(--qw2-primary)]'
                      : 'text-[#18181b] hover:bg-[#f4f6fa] hover:text-[var(--qw2-primary)]'
                  }`}
                >
                  <span className="truncate">{opt}</span>
                  {isSelected && <Check size={15} className="shrink-0 text-[var(--qw2-primary)]" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export default function InicioPage() {
  const [activeProfileId, setActiveProfileId] = useState(CLIENT_PROFILES[0].id)
  const [openControlIdx, setOpenControlIdx] = useState(0)
  const [selectedInterest, setSelectedInterest] = useState(INTEREST_OPTIONS[0])
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const activeProfile = CLIENT_PROFILES.find((p) => p.id === activeProfileId) || CLIENT_PROFILES[0]
  const ActiveProfileIcon = activeProfile.icon

  const handleContactSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError('')

    const fd = new FormData(e.currentTarget)
    const lead = {
      name: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      email: String(fd.get('email') || '').trim().toLowerCase(),
      interest: selectedInterest,
      message: String(fd.get('message') || '').trim(),
    }

    try {
      try {
        await supabase.from('web_prospectos').insert([
          {
            client_name: lead.name,
            contact_info: lead.phone,
            source: 'Inicio V2',
            stage: 'new',
            metadata: {
              email: lead.email || null,
              interest: lead.interest,
              message: lead.message || 'Sin mensaje adicional',
            },
          },
        ])
      } catch (spErr) {
        console.warn('Supabase insert warning:', spErr)
      }

      await enviarFormularioContacto({
        origen: 'inicio',
        subject: `Nueva consulta Inicio V2: ${lead.interest} - ${lead.name}`,
        nombre: lead.name,
        correo: lead.email || 'no-especificado@qawaylab.com',
        telefono: lead.phone,
        interes: lead.interest,
        mensaje: lead.message || 'Sin mensaje adicional',
      })

      setSubmitted(true)
      trackLead('Inicio V2')
      e.currentTarget.reset()
    } catch (err) {
      setSubmitError(err?.message || 'No se pudo enviar tu consulta. Intenta nuevamente o escríbenos por WhatsApp.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <WebV2Layout>
      {/* 1. HERO EDITORIAL BLANCO (encajado al 100% sobre el fold en laptop) */}
      <section className="bg-white pt-24 pb-12 lg:pt-28 lg:pb-16">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            <motion.div
              className="lg:col-span-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            >
              <span className="mb-3.5 inline-flex items-center rounded-full border border-[var(--qw2-primary)]/20 bg-[var(--qw2-primary-soft)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--qw2-primary)]">
                ECOSISTEMA DIGITAL · QAWAY LAB
              </span>

              <WebH1 compact className="text-[var(--qw2-text-primary)]">
                Construimos soluciones digitales y proyectos web{' '}
                <span className="text-[var(--qw2-primary)]">para escalar tu empresa</span>
              </WebH1>

              <WebLead className="mb-4 max-w-xl text-[#52525b]">
                Ordena tus ventas, inventario, citas y proyectos con software listo para usar, automatización por WhatsApp y sitios web que convierten.
              </WebLead>

              <ul className="mb-6 space-y-2 text-[15px] text-[#3f3f46]">
                <li className="flex items-center gap-2.5">
                  <Check size={18} strokeWidth={2.8} className="shrink-0 text-[var(--qw2-primary)]" />
                  <span>Sistemas de gestión para inventario, proyectos, citas y ventas</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={18} strokeWidth={2.8} className="shrink-0 text-[var(--qw2-primary)]" />
                  <span>Atención automática y seguimiento de clientes por WhatsApp</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={18} strokeWidth={2.8} className="shrink-0 text-[var(--qw2-primary)]" />
                  <span>Webs corporativas, landings y tiendas online a tu medida</span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link to={V2_ROUTES.hub} className="qw2-btn-primary">
                  <span>Explorar Qaway Hub</span>
                  <ArrowRight size={17} />
                </Link>
                <Link to={V2_ROUTES.proyectos} className="qw2-btn-secondary">
                  <span>Ver Proyectos</span>
                </Link>
              </div>
            </motion.div>

            {/* Composición visual dual (SaaS Hub + Web) */}
            <motion.div
              className="relative lg:col-span-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
            >
              <div className="relative mx-auto max-w-[580px]">
                <div className="overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white shadow-[0_24px_60px_rgba(15,23,42,0.12)]">
                  <img
                    src="/assets/hub-previews/preview-agentes.webp"
                    alt="Plataforma Qaway Hub - Agentes de IA"
                    className="block w-full h-auto"
                  />
                </div>
                <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-8 sm:-right-4 sm:w-[56%] overflow-hidden rounded-xl border border-[#e4e4e7] bg-white shadow-[0_20px_45px_rgba(15,23,42,0.16)]">
                  <img
                    src={heroWebImg}
                    alt="Diseño web profesional Qaway Lab"
                    className="block w-full h-auto"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. PILARES DEL ECOSISTEMA (grilla estándar max-w-[1330px]) */}
      <section className="border-y border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
              SOLUCIONES QAWAY LAB
            </span>
            <WebH2 className="text-[#111111]">
              Todo tu ecosistema digital en{' '}
              <span className="text-[var(--qw2-primary)]">un solo lugar</span>
            </WebH2>
            <WebSectionLead className="mt-3 text-[#71717a]">
              Elige por dónde empezar: presencia web comercial, herramientas operativas o casos implementados.
            </WebSectionLead>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PILLAR_CARDS.map((card, idx) => {
              const Icon = card.icon
              return (
                <motion.div
                  key={card.path}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
                >
                  <Link
                    to={card.path}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-[#e4e4e7] bg-white p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(0,0,0,0.08)]"
                  >
                    <div>
                      <div className="mb-5 flex items-center justify-between">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white shadow-xs">
                          <Icon size={20} />
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#71717a]">
                          {card.eyebrow}
                        </span>
                      </div>
                      <WebCardTitle as="h3" className="mb-2.5 text-[#111111]">
                        {card.title}
                      </WebCardTitle>
                      <p className="text-[15px] leading-[1.6] text-[#71717a]">
                        {card.description}
                      </p>
                    </div>
                    <div className="pt-6">
                      <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--qw2-primary)] transition-colors group-hover:text-[var(--qw2-primary-hover)]">
                        <span>{card.cta}</span>
                        <ArrowRight size={16} className="transition-transform duration-300 ease-out group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 3. SELECTOR INTERACTIVO POR PERFIL (inspirado en InicioPageV3) */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
              PARA CADA ETAPA
            </span>
            <WebH2 className="text-[#111111]">
              Una solución diseñada para{' '}
              <span className="text-[var(--qw2-primary)]">tu tipo de negocio</span>
            </WebH2>
          </div>

          <div className="mb-8 flex flex-wrap items-center justify-center gap-2.5">
            {CLIENT_PROFILES.map((profile) => {
              const Icon = profile.icon
              const isSelected = profile.id === activeProfile.id
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setActiveProfileId(profile.id)}
                  className={`qw2-filter-btn gap-2 px-4 py-2.5 text-sm ${isSelected ? 'is-active' : ''}`}
                >
                  <Icon size={16} />
                  <span>{profile.label}</span>
                </button>
              )
            })}
          </div>

          <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#e4e4e7] bg-[#f8f9fc] p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="mb-3 text-2xl font-bold tracking-tight text-[#111111] sm:text-[1.75rem]">
                {activeProfile.headline}
              </h3>
              <p className="mb-6 text-[15.5px] leading-[1.6] text-[#52525b]">
                {activeProfile.summary}
              </p>
              <ul className="mb-7 space-y-2.5 text-[15px] text-[#27272a]">
                {activeProfile.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5">
                    <Check size={18} strokeWidth={2.6} className="mt-0.5 shrink-0 text-[var(--qw2-primary)]" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <Link to={activeProfile.path} className="qw2-btn-primary">
                <span>{activeProfile.cta}</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-7 shadow-[0_12px_34px_rgba(0,0,0,0.05)]">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white">
                    <ActiveProfileIcon size={20} />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--qw2-primary)]">
                    ALCANCE RECOMENDADO
                  </span>
                </div>
                <h4 className="text-xl font-bold tracking-tight text-[#111111]">
                  {activeProfile.metricTitle}
                </h4>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#52525b]">
                  {activeProfile.metricLabel}
                </p>
                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                  {activeProfile.stack.map((item) => (
                    <div key={item} className="flex items-center gap-2 text-[13.5px] font-medium text-[#27272a]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--qw2-primary)]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. VITRINA DESTACADA (mismo formato limpio de tarjeta neutra del Hub) */}
      <section className="border-t border-slate-200/75 bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                DESTACADOS
              </span>
              <WebH2 className="text-[#111111]">
                Plataformas y webs listas{' '}
                <span className="text-[var(--qw2-primary)]">para operar</span>
              </WebH2>
            </div>
            <Link to={V2_ROUTES.hub} className="qw2-btn-secondary self-start sm:self-auto">
              <span>Ver todas las herramientas</span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_SHOWCASE.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.06, ease: EASE_OUT_EXPO }}
              >
                <Link to={item.path} className="group block h-full">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-[#f7f8fb] shadow-[0_12px_36px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_45px_rgba(0,0,0,0.1)]">
                    <div className="flex items-end justify-center overflow-hidden border-b border-slate-200/75 bg-gradient-to-b from-[#ebeff5] to-[#f4f6fa] p-5 pb-0">
                      <div className="aspect-[16/10] w-full overflow-hidden rounded-t-[8px] border border-b-0 border-black/6 shadow-[0_4px_16px_rgba(0,0,0,0.08)]">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover object-top"
                          loading="lazy"
                        />
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-[24px] sm:p-[26px]">
                      <div>
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#191918]/[0.07] px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#191918]">
                            <Star size={11} strokeWidth={2.8} className="text-[var(--qw2-primary)]" />
                            <span>{item.badge}</span>
                          </span>
                          <span className="text-[11px] font-semibold text-[#191918]/65 truncate">
                            {item.category}
                          </span>
                        </div>
                        <WebCardTitle as="h3" className="mb-2.5 text-[#111111]">
                          {item.title}
                        </WebCardTitle>
                        <p className="text-[15px] leading-[1.55] text-[#71717a]">
                          {item.description}
                        </p>
                      </div>
                      <div className="pt-4 flex items-center">
                        <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--qw2-primary)] transition-colors group-hover:text-[var(--qw2-primary-hover)]">
                          <span>Explorar</span>
                          <ArrowRight size={16} className="transition-transform duration-300 ease-out group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </article>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. PRUEBA SOCIAL & MARCAS (formato validado con marquesina dual de Desarrollo Web) */}
      <div className="qaway-landing-root">
        <QawayTestimonialsSection />
      </div>

      {/* 6. CONTROL Y GOBERNANZA + SEGURIDAD (estilo inventario#control) */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                ARQUITECTURA & RESPALDO
              </span>
              <WebH2 className="text-[#111111]">
                Control total sobre tu{' '}
                <span className="text-[var(--qw2-primary)]">operación digital</span>
              </WebH2>
              <WebSectionLead className="mt-4 mb-6 text-[#52525b]">
                Diseñamos cada web y sistema pensando en seguridad de datos, claridad operativa y escalabilidad real para tu equipo.
              </WebSectionLead>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-[var(--qw2-primary)] hover:underline"
              >
                <span>Solicitar asesoría técnica para mi negocio</span>
                <ArrowRight size={16} />
              </a>
            </div>

            <div className="space-y-3 lg:col-span-7">
              {CONTROL_ITEMS.map((item, idx) => {
                const isOpen = openControlIdx === idx
                return (
                  <div
                    key={item.title}
                    className={`overflow-hidden rounded-xl border transition-all ${
                      isOpen
                        ? 'border-[var(--qw2-primary)] bg-[#f8faff] shadow-xs'
                        : 'border-[#e4e4e7] bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenControlIdx(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 p-5 text-left text-base font-semibold text-[#111111] sm:text-lg"
                    >
                      <span>{item.title}</span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform ${
                          isOpen
                            ? 'rotate-180 bg-[var(--qw2-primary)] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <ChevronDown size={16} />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 text-[15px] leading-relaxed text-[#52525b]">
                        {item.description}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="mt-14 border-t border-slate-200/80 pt-10 text-center">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.14em] text-[#71717a]">
              Seguridad y estándares aplicados en todo el ecosistema
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              {[
                { icon: ShieldCheck, label: 'PostgreSQL RLS Security' },
                { icon: Lock, label: 'Encriptación HTTPS & Auth' },
                { icon: ShieldCheck, label: 'Integración WhatsApp & Pagos' },
                { icon: Lock, label: 'Soporte Técnico Directo' },
              ].map((badge) => {
                const BadgeIcon = badge.icon
                return (
                  <div
                    key={badge.label}
                    className="flex items-center gap-2 rounded-lg border border-[#e4e4e7] bg-[#f8f9fc] px-4 py-2 text-xs font-bold text-[#27272a]"
                  >
                    <BadgeIcon size={16} className="text-emerald-600" />
                    <span>{badge.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 7. CONTACTO RÁPIDO (opcional para quien prefiere dejar sus datos) */}
      <section id="contacto" className="border-t border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                CONTACTO DIRECTO
              </span>
              <WebH2 className="text-[#111111]">
                Cuéntanos qué necesitas y te{' '}
                <span className="text-[var(--qw2-primary)]">respondemos hoy</span>
              </WebH2>
              <WebSectionLead className="mt-4 mb-6 text-[#52525b]">
                Si prefieres no abrir WhatsApp todavía, déjanos tu consulta breve y te contactamos con alcance y ruta recomendada.
              </WebSectionLead>
              <div className="space-y-3 text-[14.5px] text-[#3f3f46]">
                <div className="flex items-center gap-2.5">
                  <Check size={17} className="shrink-0 text-[var(--qw2-primary)]" />
                  <span>Respuesta en menos de 24 horas hábiles</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Check size={17} className="shrink-0 text-[var(--qw2-primary)]" />
                  <span>Asesoría sin compromiso sobre Web, Hub o IA</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-6 shadow-[0_14px_40px_rgba(0,0,0,0.05)] sm:p-9">
                {submitted ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--qw2-primary)] text-white">
                      <Check size={24} strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-bold text-[#111111]">¡Consulta enviada!</h3>
                    <p className="mt-1.5 text-sm text-[#71717a]">
                      Nos pondremos en contacto contigo muy pronto.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false)
                        setSubmitError('')
                      }}
                      className="mt-5 cursor-pointer border-b-2 border-[var(--qw2-primary)] text-xs font-bold text-[#111111]"
                    >
                      Enviar otra consulta
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="home-name" className="text-[11px] font-extrabold tracking-[0.08em] text-[#71717a]">
                          NOMBRE
                        </label>
                        <input
                          id="home-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="Carlos Sandoval"
                          className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none transition-colors focus:border-[var(--qw2-primary)] focus:bg-white"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="home-phone" className="text-[11px] font-extrabold tracking-[0.08em] text-[#71717a]">
                          WHATSAPP
                        </label>
                        <input
                          id="home-phone"
                          name="phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          inputMode="tel"
                          placeholder="+51 999 999 999"
                          className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none transition-colors focus:border-[var(--qw2-primary)] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <HomeInterestSelect value={selectedInterest} onChange={setSelectedInterest} />
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="home-email" className="text-[11px] font-extrabold tracking-[0.08em] text-[#71717a]">
                          EMAIL (OPCIONAL)
                        </label>
                        <input
                          id="home-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          placeholder="hola@empresa.com"
                          className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none transition-colors focus:border-[var(--qw2-primary)] focus:bg-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="home-message" className="text-[11px] font-extrabold tracking-[0.08em] text-[#71717a]">
                        CUÉNTANOS BREVEMENTE
                      </label>
                      <textarea
                        id="home-message"
                        name="message"
                        rows={3}
                        placeholder="Ej. Necesito una web comercial o implementar Inventario / Gestor de Proyectos..."
                        className="w-full resize-y rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] p-3.5 text-[14px] text-[#18181b] outline-none transition-colors focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                    </div>

                    {submitError && (
                      <p className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                        {submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="qw2-btn-primary w-full justify-center disabled:opacity-70"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={17} className="animate-spin" />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <span>Enviar consulta</span>
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. BANDA DE CIERRE AZUL MARCA */}
      <section className="bg-[var(--qw2-primary)] py-16 text-white lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6 text-center">
          <WebH2 className="mx-auto mb-4 max-w-3xl text-white">
            ¿Listo para ordenar tu operación o lanzar tu nueva web?
          </WebH2>
          <WebSectionLead className="mx-auto mb-8 max-w-2xl text-white/85">
            Empieza probando las herramientas de Qaway Hub o conversa directo con nuestro equipo para definir tu proyecto.
          </WebSectionLead>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to={V2_ROUTES.hub}
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-[15px] font-bold text-[var(--qw2-primary)] shadow-[0_12px_28px_rgba(0,0,0,0.16)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span>Ir a Qaway Hub</span>
              <ArrowRight size={17} />
            </Link>
            <a
              href={WHATSAPP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/60 px-7 py-3 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-white/10"
            >
              <MessageCircle size={17} />
              <span>Hablar por WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </WebV2Layout>
  )
}
