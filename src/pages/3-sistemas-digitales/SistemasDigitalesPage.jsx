import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Check,
  Compass,
  Globe,
  Layers3,
  Loader2,
  MessageCircle,
  Radio,
  Settings,
  Workflow,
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

const IMPACT_METRICS = [
  { value: '01', label: 'Arquitectura conectada', detail: 'Web, WhatsApp, CRM y datos bajo un solo flujo.' },
  { value: '-42%', label: 'Menos fricción operativa', detail: 'Menos tareas manuales y seguimiento más ordenado.' },
  { value: '24/7', label: 'Atención y captura', detail: 'Respuestas automáticas y registro continuo de leads.' },
]

const SYSTEM_CAPABILITIES = [
  {
    icon: Workflow,
    tag: 'FLUJOS & API',
    title: 'Automatización de procesos',
    description:
      'Conectamos formularios, WhatsApp, correos, hojas y base de datos para eliminar trabajo repetitivo.',
    path: V2_ROUTES.hub,
    cta: 'Explorar en Qaway Hub',
  },
  {
    icon: Radio,
    tag: 'OMNICANAL',
    title: 'Canales digitales & WhatsApp',
    description:
      'Ordenamos tu atención comercial con enrutamiento, mensajes rápidos, seguimiento y trazabilidad.',
    path: '/hub/agentes',
    cta: 'Ver Agentes & Canales',
  },
  {
    icon: Globe,
    tag: 'CONVERSIÓN WEB',
    title: 'Webs, landings & tiendas',
    description:
      'Estructuras rápidas orientadas a captar clientes, explicar tu oferta con claridad y cerrar consultas.',
    path: V2_ROUTES.desarrolloWeb,
    cta: 'Ver Desarrollo Web',
  },
  {
    icon: BarChart3,
    tag: 'ERP & MÉTRICAS',
    title: 'Inventario, CRM & Dashboards',
    description:
      'Control multisede de stock, Kardex, cotizaciones, oportunidades comerciales e indicadores en vivo.',
    path: V2_ROUTES.inventario,
    cta: 'Ver Inventario & ERP',
  },
  {
    icon: BrainCircuit,
    tag: 'IA APLICADA',
    title: 'Agentes IA consultivos',
    description:
      'Asistentes entrenados con tu catálogo, reglas de negocio y derivación humana controlada.',
    path: '/hub/agentes',
    cta: 'Probar Agentes IA',
  },
  {
    icon: Settings,
    tag: 'OPERACIÓN INTERNA',
    title: 'Gestor de Proyectos & Sedes',
    description:
      'Cronogramas Gantt, hitos, responsables, reuniones y control territorial para equipos y obras.',
    path: V2_ROUTES.gestorProyectos,
    cta: 'Ver Gestor de Proyectos',
  },
]

const STRATEGY_PHASES = [
  {
    step: '01',
    title: 'Diagnóstico de flujo real',
    text: 'Mapeamos dónde pierdes leads, tiempo o visibilidad entre tu web, WhatsApp, Excel y operación diaria.',
  },
  {
    step: '02',
    title: 'Arquitectura modular',
    text: 'Elegimos qué resolver con web, qué activar en Qaway Hub y qué automatizar sin sobredimensionar costos.',
  },
  {
    step: '03',
    title: 'Implementación y traspaso',
    text: 'Dejamos el sistema operando en producción, con permisos por rol y capacitación práctica para tu equipo.',
  },
]

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1]

export default function SistemasDigitalesPage() {
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const handleDiagnosticSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError('')

    const fd = new FormData(e.currentTarget)
    const lead = {
      name: String(fd.get('name') || '').trim(),
      company: String(fd.get('company') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      bottleNeck: String(fd.get('bottleNeck') || '').trim(),
    }

    try {
      try {
        await supabase.from('web_prospectos').insert([
          {
            client_name: lead.name,
            contact_info: lead.phone,
            source: 'Sistemas Digitales V2',
            stage: 'new',
            metadata: {
              company: lead.company || null,
              message: lead.bottleNeck || 'Diagnóstico de sistemas',
            },
          },
        ])
      } catch (spErr) {
        console.warn('Supabase insert warning:', spErr)
      }

      await enviarFormularioContacto({
        origen: 'sistemas-digitales',
        subject: `Diagnóstico Sistemas V2: ${lead.company || lead.name}`,
        nombre: lead.name,
        empresa: lead.company || 'No especificada',
        telefono: lead.phone,
        correo: 'no-especificado@qawaylab.com',
        mensaje: lead.bottleNeck || 'Solicitud de diagnóstico digital',
      })

      setSubmitted(true)
      trackLead('Sistemas Digitales V2')
      e.currentTarget.reset()
    } catch (err) {
      setSubmitError(err?.message || 'No se pudo enviar tu solicitud. Escríbenos por WhatsApp.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <WebV2Layout>
      {/* 1. HERO EDITORIAL + MÉTRICAS */}
      <section className="bg-white pt-28 pb-16 lg:pt-36 lg:pb-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              className="lg:col-span-7"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            >
              <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--qw2-primary)]/20 bg-[var(--qw2-primary-soft)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--qw2-primary)]">
                <Layers3 size={13} />
                <span>SISTEMAS DIGITALES</span>
              </span>

              <WebH1 compact className="text-[var(--qw2-text-primary)]">
                Sistemas conectados para operar con{' '}
                <span className="text-[var(--qw2-primary)]">orden y velocidad</span>
              </WebH1>

              <WebLead className="mb-6 max-w-2xl text-[#52525b]">
                Dejamos atrás las herramientas aisladas. Conectamos tu captación web, atención en WhatsApp, control interno e inteligencia artificial en una arquitectura clara.
              </WebLead>

              <div className="flex flex-wrap items-center gap-3.5">
                <a href="#diagnostico" className="qw2-btn-primary">
                  <span>Solicitar diagnóstico</span>
                  <ArrowRight size={17} />
                </a>
                <Link to={V2_ROUTES.hub} className="qw2-btn-secondary">
                  <span>Ver apps en Qaway Hub</span>
                </Link>
              </div>
            </motion.div>

            <motion.div
              className="space-y-3.5 lg:col-span-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
            >
              {IMPACT_METRICS.map((m) => (
                <div
                  key={m.label}
                  className="flex items-center gap-5 rounded-2xl border border-[#e4e4e7] bg-[#f8f9fc] p-5"
                >
                  <div className="min-w-[82px] text-3xl font-extrabold tracking-tight text-[var(--qw2-primary)]">
                    {m.value}
                  </div>
                  <div>
                    <div className="text-[15px] font-bold text-[#111111]">{m.label}</div>
                    <p className="text-xs leading-relaxed text-[#52525b]">{m.detail}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. LAS 6 CAPACIDADES CONECTADAS (max-w-[1330px]) */}
      <section className="border-y border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
              ARQUITECTURA MODULAR
            </span>
            <WebH2 className="text-[#111111]">
              Seis frentes que trabajan como{' '}
              <span className="text-[var(--qw2-primary)]">un solo sistema</span>
            </WebH2>
            <WebSectionLead className="mt-3 text-[#71717a]">
              Implementa desde una pieza puntual o integra todo el circuito comercial y operativo.
            </WebSectionLead>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SYSTEM_CAPABILITIES.map((cap, idx) => {
              const Icon = cap.icon
              return (
                <motion.div
                  key={cap.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: EASE_OUT_EXPO }}
                >
                  <Link
                    to={cap.path}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-[#e4e4e7] bg-white p-7 shadow-[0_10px_30px_rgba(0,0,0,0.04)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(0,0,0,0.08)]"
                  >
                    <div>
                      <div className="mb-5 flex items-center justify-between">
                        <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white">
                          <Icon size={20} />
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#71717a]">
                          {cap.tag}
                        </span>
                      </div>
                      <WebCardTitle as="h3" className="mb-2.5 text-[#111111]">
                        {cap.title}
                      </WebCardTitle>
                      <p className="text-[15px] leading-[1.6] text-[#71717a]">
                        {cap.description}
                      </p>
                    </div>
                    <div className="pt-6">
                      <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[var(--qw2-primary)]">
                        <span>{cap.cta}</span>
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

      {/* 3. ESTRATEGIA DIGITAL EN 3 PASOS */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                <Compass size={13} />
                <span>ESTRATEGIA DIGITAL</span>
              </span>
              <WebH2 className="text-[#111111]">
                Cómo implementamos sin frenar{' '}
                <span className="text-[var(--qw2-primary)]">tu operación</span>
              </WebH2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {STRATEGY_PHASES.map((phase) => (
              <div
                key={phase.step}
                className="rounded-2xl border border-[#e4e4e7] bg-[#f8f9fc] p-7"
              >
                <span className="mb-4 inline-block text-sm font-extrabold tracking-widest text-[var(--qw2-primary)]">
                  FASE {phase.step}
                </span>
                <WebCardTitle as="h3" className="mb-2.5 text-[#111111]">
                  {phase.title}
                </WebCardTitle>
                <p className="text-[15px] leading-[1.6] text-[#52525b]">{phase.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. DIAGNÓSTICO DE SISTEMAS */}
      <section id="diagnostico" className="border-t border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                DIAGNÓSTICO INICIAL
              </span>
              <WebH2 className="text-[#111111]">
                Detectemos qué parte de tu flujo{' '}
                <span className="text-[var(--qw2-primary)]">conviene automatizar</span>
              </WebH2>
              <WebSectionLead className="mt-4 mb-6 text-[#52525b]">
                Cuéntanos qué proceso hoy depende de mensajes manuales, Excels o herramientas desconectadas.
              </WebSectionLead>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="qw2-btn-secondary"
              >
                <MessageCircle size={16} />
                <span>Conversar por WhatsApp</span>
              </a>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-6 shadow-[0_14px_40px_rgba(0,0,0,0.05)] sm:p-9">
                {submitted ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--qw2-primary)] text-white">
                      <Check size={24} strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-bold text-[#111111]">¡Diagnóstico solicitado!</h3>
                    <p className="mt-1.5 text-sm text-[#71717a]">
                      Revisaremos tu caso y te responderemos con una ruta clara.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-5 cursor-pointer border-b-2 border-[var(--qw2-primary)] text-xs font-bold text-[#111111]"
                    >
                      Enviar otra consulta
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleDiagnosticSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        name="name"
                        type="text"
                        required
                        placeholder="Tu nombre"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                      <input
                        name="company"
                        type="text"
                        placeholder="Empresa o rubro"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                    </div>
                    <input
                      name="phone"
                      type="tel"
                      required
                      placeholder="WhatsApp (+51 999 999 999)"
                      className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                    />
                    <textarea
                      name="bottleNeck"
                      rows={3}
                      required
                      placeholder="¿Qué proceso quieres ordenar o conectar primero? (ej. ventas, inventario, citas, proyectos)"
                      className="w-full resize-y rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] p-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                    />
                    {submitError && (
                      <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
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
                          <span>Enviar diagnóstico</span>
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
    </WebV2Layout>
  )
}
