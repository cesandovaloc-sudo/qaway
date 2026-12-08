import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  GraduationCap,
  Laptop,
  Layers3,
  Loader2,
  Megaphone,
  MessageCircle,
  Play,
  QrCode,
  Rocket,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Check,
  Code2,
} from 'lucide-react'
import { WHATSAPP_LINK } from '@/data/navigation'
import { supabase } from '@/config/supabase'
import { enviarFormularioContacto } from '@/services/contactoService'
import { trackLead } from '@/lib/analytics/metaPixel'
import { featuredCourses, courseCatalog } from '@/data/academyCourses'
import WebV2Layout from '../shared/WebV2Layout'
import { WebH1, WebH2, WebCardTitle, WebLead, WebSectionLead } from '../shared/WebTypography'

const TOOLS_STRIP = [
  { icon: Sparkles, label: 'IA Generativa' },
  { icon: MessageCircle, label: 'WhatsApp Business' },
  { icon: Layers3, label: 'Productividad Digital' },
  { icon: Code2, label: 'Automatización' },
  { icon: Target, label: 'Diseño & Marca' },
]

const LEARNING_TRACKS = [
  { icon: Layers3, title: 'Productividad Digital' },
  { icon: BarChart3, title: 'IA Aplicada' },
  { icon: Target, title: 'Diseño & Marca' },
  { icon: Megaphone, title: 'Marketing & WhatsApp' },
]

const WHY_ACADEMY = [
  {
    icon: Target,
    title: 'Enfoque práctico',
    text: 'Aplica lo aprendido desde la primera semana en proyectos reales.',
  },
  {
    icon: Rocket,
    title: 'Aprendizaje flexible',
    text: 'Avanza a tu ritmo desde cualquier lugar y repite clases cuando quieras.',
  },
  {
    icon: Award,
    title: 'Certificación verificable',
    text: 'Acredita tus competencias con diploma PDF y código único.',
  },
  {
    icon: Users,
    title: 'Pensado en profesionales',
    text: 'Cursos y herramientas útiles para tu trabajo diario o tu negocio.',
  },
]

const CERTIFICATE_FEATURES = [
  {
    icon: ShieldCheck,
    title: 'Código único verificable',
    text: 'Cada certificado tiene un código propio que cualquier empresa puede validar.',
  },
  {
    icon: Download,
    title: 'PDF oficial descargable',
    text: 'Descarga tu diploma en PDF listo para imprimir o adjuntar a tu CV.',
  },
  {
    icon: Share2,
    title: 'Compártelo en tus redes',
    text: 'Publica tu logro en LinkedIn o WhatsApp con el enlace de verificación.',
  },
]

const ACADEMY_TESTIMONIALS = [
  {
    quote:
      'No sentí que estaba aprendiendo a usar un programa. Terminé con un sistema claro para coordinar mis proyectos y presupuestos que ya uso todos los días.',
    name: 'Mariana Torres',
    role: 'Arquitecta · Lima',
    portrait: '/assets/pages/4-academy/testimonials/mariana.png',
  },
  {
    quote:
      'El enfoque fue muy práctico. Pude ordenar el flujo de pedidos por WhatsApp y atender a mis proveedores sin estar pegada al celular las 24 horas.',
    name: 'Lucía Rojas',
    role: 'Administradora · Arequipa',
    portrait: '/assets/pages/4-academy/testimonials/lucia.png',
  },
  {
    quote:
      'Las clases explican el porqué antes de ir al paso a paso. Eso me dio confianza para adaptar lo que aprendí a mis propios proyectos y clientes.',
    name: 'Diego Salvatierra',
    role: 'Freelance · Cusco',
    portrait: '/assets/pages/4-academy/testimonials/diego.png',
  },
]

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1]

export default function AcademyV2Page() {
  const navigate = useNavigate()
  const coursesTrackRef = useRef(null)
  const [certCode, setCertCode] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Todos')
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const scrollCourses = (direction) => {
    const el = coursesTrackRef.current
    if (!el) return
    const step = Math.max(el.clientWidth * 0.85, 340)
    el.scrollBy({ left: direction * step, behavior: 'smooth' })
  }

  const categories = ['Todos', ...Array.from(new Set(courseCatalog.map((c) => c.category).filter(Boolean)))]
  const filteredCourses =
    selectedCategory === 'Todos'
      ? courseCatalog
      : courseCatalog.filter((c) => c.category === selectedCategory)

  const handleAcademyLead = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError('')

    const fd = new FormData(e.currentTarget)
    const lead = {
      name: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      email: String(fd.get('email') || '').trim().toLowerCase(),
      course: String(fd.get('course') || 'Orientación Academy').trim(),
      message: String(fd.get('message') || '').trim(),
    }

    try {
      try {
        await supabase.from('leads').insert([
          {
            client_name: lead.name,
            contact_info: lead.phone,
            source: 'Academy V2',
            stage: 'new',
            metadata: {
              email: lead.email || null,
              course: lead.course,
              message: lead.message || 'Consulta desde Academy V2',
            },
          },
        ])
      } catch (spErr) {
        console.warn('Supabase insert warning:', spErr)
      }

      await enviarFormularioContacto({
        origen: 'academy',
        subject: `Consulta Academy V2: ${lead.course} - ${lead.name}`,
        nombre: lead.name,
        correo: lead.email || 'no-especificado@qawaylab.com',
        telefono: lead.phone,
        interes: lead.course,
        mensaje: lead.message || 'Consulta desde Academy V2',
      })

      setSubmitted(true)
      trackLead('Academy V2')
      e.currentTarget.reset()
    } catch (err) {
      setSubmitError(err?.message || 'No se pudo enviar tu solicitud. Intenta nuevamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <WebV2Layout>
      {/* 1. HERO EDITORIAL (estructura limpia con halo azul marca) */}
      <section className="relative overflow-hidden bg-white pt-24 pb-14 lg:pt-32 lg:pb-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-10 h-[420px] w-[420px] rounded-full bg-[var(--qw2-primary)]/[0.06] blur-3xl"
        />
        <div className="relative mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              className="lg:col-span-6"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
            >
              <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--qw2-primary)]/20 bg-[var(--qw2-primary-soft)] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--qw2-primary)]">
                <GraduationCap size={13} />
                <span>QAWAY ACADEMY</span>
              </span>

              <WebH1 compact className="text-[var(--qw2-text-primary)]">
                Aprende, aplica y potencia{' '}
                <span className="text-[var(--qw2-primary)]">tu trabajo</span>
              </WebH1>

              <WebLead className="mb-6 max-w-xl text-[#52525b]">
                Cursos prácticos, rutas de aprendizaje y herramientas digitales para profesionales y equipos que quieren resultados reales.
              </WebLead>

              <div className="mb-8 flex flex-wrap items-center gap-3.5">
                <a href="#catalogo-academy" className="qw2-btn-primary">
                  <span>Explorar cursos</span>
                  <ArrowRight size={17} />
                </a>
                <Link to="/v2/academy/app/cursos" className="qw2-btn-secondary">
                  <Play size={15} />
                  <span>Ir al Campus Virtual</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-slate-200/80 pt-5 text-[13.5px] font-semibold text-[#3f3f46]">
                <span className="inline-flex items-center gap-2">
                  <Laptop size={17} className="text-[var(--qw2-primary)]" />
                  <span>Aprendizaje práctico</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Layers3 size={17} className="text-[var(--qw2-primary)]" />
                  <span>Rutas guiadas</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Award size={17} className="text-[var(--qw2-primary)]" />
                  <span>Certificación</span>
                </span>
              </div>
            </motion.div>

            <motion.div
              className="lg:col-span-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE_OUT_EXPO }}
            >
              <div className="overflow-hidden rounded-2xl border border-[#e4e4e7] bg-[#f8f9fc] shadow-[0_24px_60px_rgba(15,23,42,0.12)]">
                <img
                  src="/assets/hub-previews/preview-academy.png"
                  alt="Campus Virtual Qaway Academy"
                  className="block w-full h-auto"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. FRANJA AZUL DE HERRAMIENTAS QUE ENSEÑAMOS */}
      <div className="bg-[var(--qw2-primary)] py-5 text-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 sm:justify-between">
          {TOOLS_STRIP.map((tool) => {
            const Icon = tool.icon
            return (
              <div key={tool.label} className="inline-flex items-center gap-2.5 text-sm font-semibold text-white/95">
                <Icon size={17} className="text-white/85" />
                <span>{tool.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. EXPLORA NUESTROS CURSOS (max-w-[1330px]) */}
      <section id="catalogo-academy" className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <WebH2 className="text-[#111111]">
              Explora nuestros{' '}
              <span className="text-[var(--qw2-primary)]">cursos</span>
            </WebH2>
            <WebSectionLead className="mt-3 text-[#71717a]">
              Elige el curso que se adapta a tus objetivos profesionales o a las necesidades de tu equipo.
            </WebSectionLead>
          </div>

          <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat)
                    if (coursesTrackRef.current) {
                      coursesTrackRef.current.scrollTo({ left: 0, behavior: 'smooth' })
                    }
                  }}
                  className={`qw2-filter-btn ${selectedCategory === cat ? 'is-active' : ''}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollCourses(-1)}
                aria-label="Cursos anteriores"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e4e4e7] bg-white text-[#111111] transition-colors hover:border-[var(--qw2-primary)] hover:text-[var(--qw2-primary)]"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => scrollCourses(1)}
                aria-label="Siguientes cursos"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#e4e4e7] bg-white text-[#111111] transition-colors hover:border-[var(--qw2-primary)] hover:text-[var(--qw2-primary)]"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div
            ref={coursesTrackRef}
            className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {filteredCourses.map((course) => {
              const isExternal = Boolean(course.external)
              const isFeatured = Boolean(course.featured || featuredCourses.some((f) => f.title === course.title))
              const slideClass = 'w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] block'
              const cardBody = (
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e4e4e7] bg-white shadow-[0_12px_34px_rgba(0,0,0,0.05)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_45px_rgba(0,0,0,0.09)]">
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-100 bg-[#f4f6fa]">
                    <img
                      src={course.image}
                      alt={course.title}
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                      loading="lazy"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--qw2-primary-soft)] px-3 py-1 text-[11px] font-bold text-[var(--qw2-primary)]">
                        {isFeatured && <Sparkles size={11} />}
                        <span>{course.category || course.featured}</span>
                      </span>
                      <WebCardTitle as="h3" className="mb-2 text-[#111111]">
                        {course.title}
                      </WebCardTitle>
                      <p className="text-[14.5px] leading-[1.55] text-[#71717a]">
                        {course.text}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-4 text-xs font-medium text-[#52525b]">
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen size={14} className="text-[#71717a]" />
                          <span>{course.format}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 size={14} className="text-[#71717a]" />
                          <span>{course.duration}</span>
                        </span>
                      </div>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#e4e4e7] text-[var(--qw2-primary)] transition-colors group-hover:border-[var(--qw2-primary)] group-hover:bg-[var(--qw2-primary)] group-hover:text-white">
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </div>
                </article>
              )

              if (isExternal) {
                return (
                  <a key={course.title} href={course.href} target="_blank" rel="noopener noreferrer" className={slideClass}>
                    {cardBody}
                  </a>
                )
              }

              if (course.href?.startsWith('#')) {
                return (
                  <a key={course.title} href={course.href} className={slideClass}>
                    {cardBody}
                  </a>
                )
              }

              return (
                <Link key={course.title} to={course.href || '/v2/academy/app/cursos'} className={slideClass}>
                  {cardBody}
                </Link>
              )
            })}
          </div>

          <div className="mt-10 text-center">
            <Link to="/v2/academy/app/cursos" className="qw2-btn-secondary">
              <span>Ver todos los cursos en el Campus</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. RUTAS DE APRENDIZAJE CONECTADAS (layout asimétrico 2 columnas) */}
      <section className="border-y border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-20">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <WebH2 className="text-[#111111]">
                Rutas de{' '}
                <span className="text-[var(--qw2-primary)]">aprendizaje</span>
              </WebH2>
              <p className="mt-3 mb-6 text-[15px] leading-relaxed text-[#52525b]">
                Programas estructurados para desarrollar habilidades clave paso a paso sin perder tiempo.
              </p>
              <Link to="/v2/academy/app/cursos" className="qw2-btn-primary">
                <span>Ver rutas</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="relative lg:col-span-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-8 right-8 top-1/2 hidden h-[2px] -translate-y-1/2 bg-[var(--qw2-primary)]/20 md:block"
              />
              <div className="relative grid grid-cols-2 gap-4 md:grid-cols-4">
                {LEARNING_TRACKS.map((track) => {
                  const Icon = track.icon
                  return (
                    <div
                      key={track.title}
                      className="flex flex-col items-center rounded-2xl border border-[#e4e4e7] bg-white px-4 py-6 text-center shadow-[0_8px_24px_rgba(0,0,0,0.04)]"
                    >
                      <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qw2-primary-soft)] text-[var(--qw2-primary)]">
                        <Icon size={20} />
                      </span>
                      <span className="text-[14px] font-bold leading-snug text-[#111111]">
                        {track.title}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ¿POR QUÉ ELEGIR QAWAY ACADEMY? (4 columnas) */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <WebH2 className="text-[#111111]">
              ¿Por qué elegir{' '}
              <span className="text-[var(--qw2-primary)]">Qaway Academy?</span>
            </WebH2>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_ACADEMY.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="text-center">
                  <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--qw2-primary-soft)] text-[var(--qw2-primary)]">
                    <Icon size={22} />
                  </div>
                  <h3 className="mb-2 text-[16.5px] font-bold text-[#111111]">{item.title}</h3>
                  <p className="text-[14.5px] leading-relaxed text-[#71717a]">{item.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 6. CERTIFICACIÓN VERIFICABLE (alineado a /v2/academy/app/panel/certificados) */}
      <section className="border-y border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <span className="mb-3 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                <Award size={13} />
                <span>CERTIFICACIÓN</span>
              </span>
              <WebH2 className="text-[#111111]">
                Certificados que se pueden{' '}
                <span className="text-[var(--qw2-primary)]">verificar</span>
              </WebH2>
              <WebSectionLead className="mt-4 mb-8 text-[#52525b]">
                Al completar un curso al 100% recibes tu certificado en el campus, con código de verificación, PDF oficial y opción para compartirlo.
              </WebSectionLead>
              <div className="space-y-4">
                {CERTIFICATE_FEATURES.map((feat) => {
                  const Icon = feat.icon
                  return (
                    <div key={feat.title} className="flex items-start gap-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--qw2-primary)] text-white">
                        <Icon size={18} />
                      </span>
                      <div>
                        <div className="text-[15px] font-bold text-[#111111]">{feat.title}</div>
                        <p className="text-[14.5px] leading-relaxed text-[#52525b]">{feat.text}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-7 shadow-[0_12px_34px_rgba(0,0,0,0.05)] sm:p-9">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--qw2-primary-soft)] text-[var(--qw2-primary)]">
                  <QrCode size={20} />
                </div>
                <h3 className="text-xl font-bold text-[#111111]">Verifica un certificado</h3>
                <p className="mt-1.5 mb-5 text-[14.5px] text-[#52525b]">
                  Ingresa el código impreso en el diploma para validar su autenticidad.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const code = certCode.trim()
                    if (!code) return
                    navigate(`/v2/academy/app/panel/certificados?codigo=${encodeURIComponent(code)}`)
                  }}
                  className="flex flex-col gap-3 sm:flex-row"
                >
                  <input
                    type="text"
                    value={certCode}
                    onChange={(e) => setCertCode(e.target.value)}
                    placeholder="Ej. QA-2026-XXXX"
                    aria-label="Código del certificado"
                    className="h-12 flex-1 rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                  />
                  <button type="submit" className="qw2-btn-primary justify-center">
                    <span>Verificar</span>
                    <ArrowRight size={16} />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. TESTIMONIOS REALES */}
      <section className="bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-[1330px] px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
              ALUMNOS REALES
            </span>
            <WebH2 className="text-[#111111]">
              Lo que logran quienes pasan por{' '}
              <span className="text-[var(--qw2-primary)]">nuestras sesiones</span>
            </WebH2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {ACADEMY_TESTIMONIALS.map((t) => (
              <article
                key={t.name}
                className="flex flex-col justify-between rounded-2xl border border-[#e4e4e7] bg-[#f8f9fc] p-7"
              >
                <p className="mb-6 text-[15px] leading-[1.65] text-[#27272a]">
                  "{t.quote}"
                </p>
                <div className="flex items-center gap-3 border-t border-slate-200/80 pt-4">
                  <img
                    src={t.portrait}
                    alt={t.name}
                    className="h-11 w-11 rounded-full object-cover"
                    loading="lazy"
                  />
                  <div>
                    <div className="text-[14.5px] font-bold text-[#111111]">{t.name}</div>
                    <div className="text-xs text-[#71717a]">{t.role}</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FORMULARIO DE INSCRIPCIÓN / CONSULTA */}
      <section id="formulario" className="border-t border-slate-200/75 bg-[#f8f9fc] py-16 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="mb-3 inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--qw2-primary)]">
                INSCRIPCIONES & EQUIPO
              </span>
              <WebH2 className="text-[#111111]">
                ¿Quieres unirte o capacitar a{' '}
                <span className="text-[var(--qw2-primary)]">tu equipo?</span>
              </WebH2>
              <WebSectionLead className="mt-4 mb-6 text-[#52525b]">
                Déjanos tus datos para enviarte el temario, fechas de inicio o una ruta a medida para tu empresa.
              </WebSectionLead>
              <a
                href={WHATSAPP_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="qw2-btn-secondary"
              >
                <MessageCircle size={16} />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#e4e4e7] bg-white p-6 shadow-[0_14px_40px_rgba(0,0,0,0.05)] sm:p-9">
                {submitted ? (
                  <div className="py-8 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--qw2-primary)] text-white">
                      <Check size={24} strokeWidth={2.5} />
                    </div>
                    <h3 className="text-xl font-bold text-[#111111]">¡Solicitud enviada!</h3>
                    <p className="mt-1.5 text-sm text-[#52525b]">
                      Te escribiremos con los detalles del programa muy pronto.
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
                  <form onSubmit={handleAcademyLead} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        name="name"
                        type="text"
                        required
                        placeholder="Tu nombre completo"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                      <input
                        name="phone"
                        type="tel"
                        required
                        placeholder="WhatsApp (+51 999 999 999)"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <input
                        name="email"
                        type="email"
                        placeholder="Correo electrónico (opcional)"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                      <input
                        name="course"
                        type="text"
                        placeholder="Curso o tema de interés"
                        className="h-12 w-full rounded-[10px] border border-[#e4e4e7] bg-[#fcfcfd] px-3.5 text-[14px] text-[#18181b] outline-none focus:border-[var(--qw2-primary)] focus:bg-white"
                      />
                    </div>
                    <textarea
                      name="message"
                      rows={3}
                      placeholder="Cuéntanos tu nivel actual o qué te gustaría aprender..."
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
                          <span>Solicitar información</span>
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

      {/* 9. BANDA CTA FINAL EN AZUL MARCA */}
      <section className="bg-[var(--qw2-primary)] py-14 text-white lg:py-16">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div>
            <WebH2 className="text-white">Comienza hoy tu aprendizaje</WebH2>
            <p className="mt-2 max-w-xl text-[15.5px] text-white/85">
              Accede a cursos, rutas guiadas y certificados diseñados para que logres más en tu trabajo.
            </p>
          </div>
          <Link
            to="/v2/academy/app/cursos"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-7 py-3 text-[15px] font-bold text-[var(--qw2-primary)] shadow-[0_12px_28px_rgba(0,0,0,0.16)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span>Ir al Campus Virtual</span>
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </WebV2Layout>
  )
}
