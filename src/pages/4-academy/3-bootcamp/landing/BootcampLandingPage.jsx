import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronDown,
  MessageCircle,
  CheckCircle2,
  Zap,
  Users,
  Calendar,
  Rocket,
  Target,
  Layout,
  Megaphone,
  TrendingUp,
  Star,
  ArrowRight,
} from 'lucide-react'

const WHATSAPP_URL =
  'https://wa.me/51999999999?text=Hola%2C%20quiero%20mi%20cupo%20en%20el%20bootcamp'

const fadeInUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
}

const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5, ease: 'easeOut' } },
}

function Section({ children, className = '' }) {
  return (
    <motion.section
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
      variants={staggerContainer}
      className={`py-24 md:py-32 ${className}`}
    >
      {children}
    </motion.section>
  )
}

function FadeIn({ children, className = '', variants = fadeInUp }) {
  return (
    <motion.div variants={variants} className={className}>
      {children}
    </motion.div>
  )
}

const painPoints = [
  {
    num: '01',
    title: 'No sabes como crear una marca profesional',
    desc: 'Sin una marca clara, tu negocio se pierde entre miles. No inspires confianza ni generas reconocimiento.',
  },
  {
    num: '02',
    title: 'Inviertes horas en contenido que no genera ventas',
    desc: 'Publicas sin estrategia, sin saber que tipo de contenido realmente conecta con tu audiencia.',
  },
  {
    num: '03',
    title: 'No tienes landing page y pierdes clientes',
    desc: 'Cada dia sin una pagina de venta es un cliente potencial que se va con la competencia.',
  },
  {
    num: '04',
    title: 'No sabes por donde empezar',
    desc: 'La paralisis por analisis te tiene estancado. No publicas, no creces, tu negocio se queda dormido.',
  },
]

const curriculum = [
  { day: 1, title: 'Tu Marca', icon: Target, items: ['Nombre de marca', 'Logo profesional', 'Bio optimizada', 'Identidad visual'] },
  { day: 2, title: 'Tu Contenido', icon: Megaphone, items: ['Posts estrategicos', 'Reels que conectan', 'Calendario de contenido', 'Copy que vende'] },
  { day: 3, title: 'Tu Landing', icon: Layout, items: ['Pagina de venta', 'Hostinger y dominio', 'Diseno optimizado', 'CTA efectivos'] },
  { day: 4, title: 'Tu Lanzamiento', icon: Rocket, items: ['Estrategia de lanzamiento', 'Tecnicas de venta', 'Embudo de ventas', 'Primera venta'] },
  { day: 5, title: 'Tu Futuro', icon: TrendingUp, items: ['Plan de crecimiento', 'Comunidad privada', 'Proximos pasos', 'Mentoria grupal'] },
]

const benefits = [
  { icon: Calendar, text: '5 dias de sesiones en vivo' },
  { icon: Zap, text: 'Herramientas exclusivas (calculadora, ficha, prompts, links)' },
  { icon: Layout, text: 'Plantillas Canva editables' },
  { icon: Users, text: 'Comunidad privada de emprendedores' },
  { icon: Star, text: 'Acceso a las grabaciones' },
  { icon: MessageCircle, text: 'Soporte por WhatsApp' },
]

const forWhom = [
  'Emprendedores que recien empiezan',
  'Quieren crear su negocio online',
  'Ya tienen negocio pero sin presencia digital',
  'Quieren aprender a usar IA para su negocio',
]

const faqs = [
  { q: 'Necesito experiencia previa?', a: 'No. El bootcamp es para principiantes. Si nunca has creado una marca o publicado en redes, este es tu lugar.' },
  { q: 'Que herramientas necesito?', a: 'Computadora con internet, Canva (gratis), ChatGPT (gratis), y ganas de aprender.' },
  { q: 'Tengo acceso a las grabaciones?', a: 'Si. Todas las sesiones se graban y tienes acceso por 30 dias.' },
  { q: 'Que pasa si no puedo asistir en vivo?', a: 'Las grabaciones estan disponibles, pero recomendamos asistir en vivo para el feedback en tiempo real.' },
]

function AccordionItem({ item, isOpen, onToggle }) {
  return (
    <div className="border-b border-[#dcd9cf]">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between py-5 text-left group"
      >
        <span className="text-[#1a1a1a] font-medium group-hover:text-[#ff4b0b] transition-colors pr-4">
          {item.q}
        </span>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.3 }} className="flex-shrink-0">
          <ChevronDown className="w-5 h-5 text-[#9a9590]" />
        </motion.span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <p className="pb-5 text-[#6b6560] leading-relaxed">{item.a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function StickyHeader({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed top-0 left-0 right-0 z-50 bg-[#efede8]/95 backdrop-blur-md border-b border-[#dcd9cf] shadow-sm"
        >
          <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
            <p className="font-display font-bold text-[#1a1a1a] text-sm">
              Cero a Despliegue
            </p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#ff4b0b] text-white font-bold px-5 py-2 rounded-lg text-sm hover:bg-[#e63e00] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Inscribirme
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function FloatingWA({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.a
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          whileHover={{ scale: 1.1 }}
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-6 right-6 z-50 bg-[#25D366] text-white p-4 rounded-full shadow-lg shadow-[#25D366]/30 hover:bg-[#20BA5C] transition-colors"
        >
          <MessageCircle className="w-6 h-6" />
        </motion.a>
      )}
    </AnimatePresence>
  )
}

export default function BootcampLandingPage() {
  const [openFaq, setOpenFaq] = useState(null)
  const [showSticky, setShowSticky] = useState(false)
  const [showFloating, setShowFloating] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setShowSticky(y > 500)
      setShowFloating(y > 1000)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-[#efede8] text-[#1a1a1a] font-sans overflow-x-hidden">
      <StickyHeader visible={showSticky} />
      <FloatingWA visible={showFloating} />

      {/* ═══════ HERO ═══════ */}
      <section className="relative min-h-screen flex items-center justify-center px-6 pt-20 pb-16">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-[#ff4b0b]/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 bg-[#ff4b0b]/10 text-[#ff4b0b] border border-[#ff4b0b]/20 rounded-full px-4 py-1.5 text-sm font-medium mb-8"
          >
            <Zap className="w-4 h-4" />
            Bootcamp Intensivo — 5 Dias
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="font-display font-black text-5xl sm:text-6xl md:text-7xl lg:text-[6rem] leading-[0.92] tracking-tight mb-6"
          >
            De Cero a{' '}
            <span className="text-[#ff4b0b]">Despliegue</span>{' '}
            <br className="hidden sm:block" />
            en 5 Dias
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="text-[#6b6560] text-lg md:text-xl max-w-2xl mx-auto mb-12 leading-relaxed"
          >
            Crea tu marca, contenido, landing page y lanza tu negocio online.
            Todo en un bootcamp intensivo de 5 dias.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45 }}
            className="flex flex-col items-center gap-4"
          >
            <motion.a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-3 bg-[#ff4b0b] text-white font-bold px-10 py-5 rounded-xl text-lg shadow-lg shadow-[#ff4b0b]/20 hover:bg-[#e63e00] transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              Quiero mi cupo
            </motion.a>
            <p className="text-[#9a9590] text-sm flex items-center gap-2">
              <Users className="w-4 h-4" />
              4-5 participantes por cohorte
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.2 }}
            className="mt-20"
          >
            <div className="w-6 h-10 border-2 border-[#dcd9cf] rounded-full mx-auto flex justify-center pt-2">
              <motion.div
                animate={{ y: [0, 12, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="w-1.5 h-1.5 bg-[#ff4b0b] rounded-full"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════ PROBLEMA ═══════ */}
      <Section className="bg-[#f2f1ef]">
        <div className="max-w-5xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <span className="text-[#ff4b0b] font-medium text-sm uppercase tracking-widest">
              El Problema
            </span>
            <h2 className="font-display font-bold text-3xl md:text-5xl mt-4 mb-6 tracking-tight">
              El <span className="text-[#ff4b0b]">90% de emprendedores</span>{' '}
              fracasan en los primeros 3 meses
            </h2>
            <p className="text-[#6b6560] text-lg max-w-2xl mx-auto">
              No por falta de ganas. Por no tener las herramientas correctas para empezar.
            </p>
          </FadeIn>

          <div className="grid md:grid-cols-2 gap-5">
            {painPoints.map((pain, i) => (
              <FadeIn key={i}>
                <div className="bg-white border border-[#dcd9cf] rounded-xl p-6 hover:border-[#ff4b0b]/30 hover:shadow-md transition-all group">
                  <div className="flex items-start gap-4">
                    <span className="text-[#ff4b0b] font-display font-bold text-2xl opacity-30 group-hover:opacity-100 transition-opacity">
                      {pain.num}
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-lg mb-2 text-[#1a1a1a]">
                        {pain.title}
                      </h3>
                      <p className="text-[#6b6560] leading-relaxed text-sm">{pain.desc}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════ CURRICULUM ═══════ */}
      <Section>
        <div className="max-w-5xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <span className="text-[#ff4b0b] font-medium text-sm uppercase tracking-widest">
              La Solucion
            </span>
            <h2 className="font-display font-bold text-3xl md:text-5xl mt-4 mb-6 tracking-tight">
              5 dias que transforman tu negocio
            </h2>
            <p className="text-[#6b6560] text-lg max-w-2xl mx-auto">
              Un plan de accion paso a paso para que salgas con tu negocio listo para vender.
            </p>
          </FadeIn>

          <div className="space-y-4">
            {curriculum.map((day) => {
              const Icon = day.icon
              return (
                <FadeIn key={day.day}>
                  <div className="bg-white border border-[#dcd9cf] rounded-xl p-6 md:p-8 hover:border-[#ff4b0b]/30 hover:shadow-md transition-all">
                    <div className="flex flex-col md:flex-row md:items-center gap-6">
                      <div className="flex items-center gap-4 md:w-56 flex-shrink-0">
                        <div className="w-12 h-12 rounded-xl bg-[#ff4b0b]/10 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-[#ff4b0b]" />
                        </div>
                        <div>
                          <p className="text-[#ff4b0b] text-xs font-bold uppercase tracking-wider">
                            Dia {day.day}
                          </p>
                          <h3 className="font-display font-bold text-lg text-[#1a1a1a]">
                            {day.title}
                          </h3>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 md:ml-8">
                        {day.items.map((item, j) => (
                          <div key={j} className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#ff4b0b] flex-shrink-0" />
                            <span className="text-[#6b6560] text-sm">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </FadeIn>
              )
            })}
          </div>
        </div>
      </Section>

      {/* ═══════ BENEFICIOS ═══════ */}
      <Section className="bg-[#f2f1ef]">
        <div className="max-w-5xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <span className="text-[#ff4b0b] font-medium text-sm uppercase tracking-widest">
              Beneficios
            </span>
            <h2 className="font-display font-bold text-3xl md:text-5xl mt-4 tracking-tight">
              Todo lo que obtienes
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {benefits.map((b, i) => {
              const Icon = b.icon
              return (
                <FadeIn key={i} variants={scaleIn}>
                  <div className="bg-white border border-[#dcd9cf] rounded-xl p-6 text-center hover:border-[#ff4b0b]/30 hover:shadow-md transition-all h-full">
                    <div className="w-11 h-11 rounded-xl bg-[#ff4b0b]/10 flex items-center justify-center mx-auto mb-4">
                      <Icon className="w-5 h-5 text-[#ff4b0b]" />
                    </div>
                    <p className="text-[#1a1a1a] font-medium text-sm">{b.text}</p>
                  </div>
                </FadeIn>
              )
            })}
          </div>
        </div>
      </Section>

      {/* ═══════ PARA QUIEN ═══════ */}
      <Section>
        <div className="max-w-4xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <span className="text-[#ff4b0b] font-medium text-sm uppercase tracking-widest">
              Para Quien Es
            </span>
            <h2 className="font-display font-bold text-3xl md:text-5xl mt-4 tracking-tight">
              Este bootcamp es para ti si...
            </h2>
          </FadeIn>

          <div className="grid sm:grid-cols-2 gap-4">
            {forWhom.map((item, i) => (
              <FadeIn key={i}>
                <div className="flex items-center gap-4 bg-white border border-[#dcd9cf] rounded-xl p-5 hover:border-[#ff4b0b]/30 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-[#ff4b0b]/10 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-[#ff4b0b]" />
                  </div>
                  <p className="text-[#1a1a1a] font-medium text-sm">{item}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════ ES GRATIS ═══════ */}
      <Section className="bg-[#f2f1ef]">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <div className="bg-white border border-[#dcd9cf] rounded-2xl p-10 md:p-14 relative overflow-hidden">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-[#ff4b0b]/5 rounded-full blur-3xl -translate-y-1/2" />

              <div className="relative">
                <div className="inline-flex items-center gap-2 bg-[#ff4b0b]/10 text-[#ff4b0b] rounded-full px-4 py-1.5 text-sm font-bold mb-6">
                  <Star className="w-4 h-4" />
                  Edicion Piloto
                </div>

                <h2 className="font-display font-bold text-4xl md:text-5xl mb-4 tracking-tight">
                  Este bootcamp es{' '}
                  <span className="text-[#ff4b0b]">gratuito</span>
                </h2>

                <p className="text-[#6b6560] text-lg mb-6 max-w-xl mx-auto">
                  Valor referencial de{' '}
                  <span className="line-through text-[#9a9590]">S/ 497</span>{' '}
                  por participante. En esta edicion piloto, el acceso es sin costo para un grupo reducido.
                </p>

                <p className="text-[#9a9590] text-sm mb-10">
                  A cambio: compromiso, asistencia completa, entregables diarios y feedback honesto.
                </p>

                <motion.a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center gap-3 bg-[#ff4b0b] text-white font-bold px-10 py-5 rounded-xl text-lg shadow-lg shadow-[#ff4b0b]/20 hover:bg-[#e63e00] transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                  Quiero mi cupo
                </motion.a>

                <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-[#9a9590] text-sm">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#ff4b0b]" />
                    Sin costo
                  </span>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#ff4b0b]" />
                    5 dias intensivos
                  </span>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#ff4b0b]" />
                    Cupos limitados
                  </span>
                </div>
              </div>
            </div>
          </FadeIn>
        </div>
      </Section>

      {/* ═══════ FAQ ═══════ */}
      <Section>
        <div className="max-w-3xl mx-auto px-6">
          <FadeIn className="text-center mb-16">
            <span className="text-[#ff4b0b] font-medium text-sm uppercase tracking-widest">
              Preguntas Frecuentes
            </span>
            <h2 className="font-display font-bold text-3xl md:text-5xl mt-4 tracking-tight">
              FAQ
            </h2>
          </FadeIn>

          <FadeIn>
            <div className="bg-white border border-[#dcd9cf] rounded-xl divide-y divide-[#dcd9cf]">
              {faqs.map((faq, i) => (
                <AccordionItem
                  key={i}
                  item={faq}
                  isOpen={openFaq === i}
                  onToggle={() => setOpenFaq(openFaq === i ? null : i)}
                />
              ))}
            </div>
          </FadeIn>
        </div>
      </Section>

      {/* ═══════ CTA FINAL ═══════ */}
      <Section className="bg-[#f2f1ef]">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <FadeIn>
            <h2 className="font-display font-bold text-3xl md:text-4xl mb-4 tracking-tight">
              Asegura tu cupo ahora
            </h2>
            <p className="text-[#6b6560] text-lg mb-10 max-w-xl mx-auto">
              Unete a la primera edicion del bootcamp y transforma tu negocio en 5 dias.
            </p>
            <motion.a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.97 }}
              className="inline-flex items-center gap-3 bg-[#ff4b0b] text-white font-bold px-10 py-5 rounded-xl text-xl shadow-lg shadow-[#ff4b0b]/20 hover:bg-[#e63e00] transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              Quiero mi cupo
            </motion.a>
          </FadeIn>
        </div>
      </Section>

      {/* ═══════ FOOTER ═══════ */}
      <footer className="border-t border-[#dcd9cf] py-10 bg-[#efede8]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <p className="font-display font-bold text-[#1a1a1a]">Cero a Despliegue</p>
            <p className="text-[#9a9590] text-sm">by Qaway Academy</p>
          </div>
          <div className="flex items-center gap-6">
            {['Instagram', 'TikTok', 'YouTube'].map((s) => (
              <a key={s} href="#" className="text-[#9a9590] hover:text-[#ff4b0b] transition-colors text-sm">
                {s}
              </a>
            ))}
          </div>
          <p className="text-[#9a9590] text-xs">
            &copy; {new Date().getFullYear()} Qaway Academy
          </p>
        </div>
      </footer>
    </div>
  )
}
