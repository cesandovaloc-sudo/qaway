import { motion } from 'framer-motion'
import {
  Layers,
  Wrench,
  ListTodo,
  Timer,
  CheckCircle2,
  Clock,
  Circle,
  ArrowRight,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react'

const fadeInUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
}

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

const scaleIn = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.4, ease: 'easeOut' } },
}

function Sparkline({ data = [], color = '#ff4b0b', trend } = {}) {
  if (data.length === 0) return null
  const w = 80
  const h = 28
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const points = data
    .map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`)
    .join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="flex-shrink-0">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const SparklineDown = () => (
  <svg width={80} height={28} viewBox="0 0 80 28" className="flex-shrink-0">
    <polyline points="0,6 10,8 20,4 30,12 40,10 50,18 60,14 70,20 79,16" fill="none" stroke="#ff4b0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const SparklineUp = () => (
  <svg width={80} height={28} viewBox="0 0 80 28" className="flex-shrink-0">
    <polyline points="0,20 10,16 20,18 30,10 40,12 50,6 60,8 70,4 79,2" fill="none" stroke="#ff4b0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const SparklineMid = () => (
  <svg width={80} height={28} viewBox="0 0 80 28" className="flex-shrink-0">
    <polyline points="0,14 10,12 20,15 30,10 40,13 50,9 60,11 70,7 79,9" fill="none" stroke="#ff4b0b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const kpis = [
  {
    icon: Layers,
    label: 'Fases Completadas',
    value: '1/5',
    sparkline: <SparklineUp />,
    desc: 'Fase 1 completada',
  },
  {
    icon: Wrench,
    label: 'Herramientas Listas',
    value: '5/6',
    sparkline: <SparklineMid />,
    desc: 'Solo falta Landing',
  },
  {
    icon: ListTodo,
    label: 'Tareas Pendientes',
    value: '28',
    sparkline: <SparklineDown />,
    desc: 'Reduciendo progreso',
  },
  {
    icon: Timer,
    label: 'Dias para Piloto',
    value: '14',
    sparkline: <SparklineMid />,
    desc: 'Faltan 2 semanas',
  },
]

const fases = [
  { id: 1, label: 'Fase 1: Herramientas Web', pct: 60, color: 'bg-green-500', status: 'listo' },
  { id: 2, label: 'Fase 2: Contenido Pre-Armado', pct: 0, color: 'bg-gray-300', status: 'pendiente' },
  { id: 3, label: 'Fase 3: Materiales de Dictado', pct: 0, color: 'bg-gray-300', status: 'pendiente' },
  { id: 4, label: 'Fase 4: Piloto de Prueba', pct: 0, color: 'bg-gray-300', status: 'pendiente' },
  { id: 5, label: 'Fase 5: Iteracion y Escalamiento', pct: 0, color: 'bg-gray-300', status: 'pendiente' },
]

const statusBadge = (status) => {
  if (status === 'listo') return <span className="flex items-center gap-1 text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">✅ Listo</span>
  if (status === 'progreso') return <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">🟡 En progreso</span>
  return <span className="flex items-center gap-1 text-[10px] font-bold text-black/30 bg-black/5 px-2 py-0.5 rounded-full">⬜ Pendiente</span>
}

const tools = [
  { name: 'Calculadora', status: 'listo', note: 'Calculadora de costos funcionando', sparkline: 'up' },
  { name: 'Ficha de Negocio', status: 'listo', note: 'Formulario completado y validado', sparkline: 'up' },
  { name: 'Prompts', status: 'listo', note: 'Biblioteca con 10+ prompts', sparkline: 'mid' },
  { name: 'Links', status: 'listo', note: 'Enlaces verificados y activos', sparkline: 'up' },
  { name: 'Checklist', status: 'listo', note: 'Checklist operativo completo', sparkline: 'mid' },
  { name: 'Landing', status: 'revisar', note: 'Requiere ajustes de diseno', sparkline: 'down' },
]

const timeline = [
  { text: 'Landing redisenada con colores Qaway', time: 'hace 2 horas' },
  { text: 'Calculadora creada', time: 'hace 1 dia' },
  { text: 'Tailwind config actualizado', time: 'hace 1 dia' },
  { text: 'Ficha de negocio implementada', time: 'hace 2 dias' },
  { text: 'Biblioteca de prompts generada', time: 'hace 2 dias' },
  { text: 'Checklist del bootcamp creado', time: 'hace 3 dias' },
  { text: 'Links verificados agregados', time: 'hace 3 dias' },
  { text: 'Diseno del sistema definido', time: 'hace 5 dias' },
  { text: 'Repo del bootcamp inicializado', time: 'hace 6 dias' },
  { text: 'Plan de 5 fases aprobado', time: 'hace 7 dias' },
]

const nextSteps = [
  'Vincular Calculadora con Excel real',
  'Integrar componentes en repo Qaway',
  'Deploy en Hostinger',
  'Generar prompts con ChatGPT Pro',
  'Crear presentaciones Canva',
]

function MotionSection({ children, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      variants={stagger}
      className={className}
    >
      {children}
    </motion.div>
  )
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-[#f5f5f4] text-[#191918] font-sans relative overflow-x-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none opacity-[0.02] bg-[linear-gradient(to_right,#000_1px,transparent_1px),linear-gradient(to_bottom,#000_1px,transparent_1px)] bg-[size:40px_40px]" />

      <div className="relative z-10 max-w-6xl mx-auto p-6 md:p-8 space-y-10">

        {/* ═══════ HEADER ═══════ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div className="space-y-1">
            <h1 style={{ fontFamily: "'Oswald', sans-serif", fontStretch: 'condensed' }} className="text-[32px] font-bold uppercase tracking-tight text-[#191918]">
              Bootcamp Tracker
            </h1>
            <p className="text-black/50 text-sm font-medium">Seguimiento del proyecto Cero a Despliegue</p>
          </div>
          <div className="flex items-center gap-2 text-black/30 text-[11px] font-medium">
            <Clock className="w-3.5 h-3.5" />
            Ultima actualizacion: Julio 2026
          </div>
        </motion.div>

        {/* ═══════ KPI CARDS ═══════ */}
        <MotionSection>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((kpi, i) => {
              const Icon = kpi.icon
              return (
                <motion.div
                  key={kpi.label}
                  variants={scaleIn}
                  className="bg-white border border-black/5 rounded-xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-shadow"
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="text-[10px] font-bold text-black/50 uppercase tracking-widest">{kpi.label}</span>
                    <div className="p-1.5 rounded-full bg-[#ff4b0b]/10 text-[#ff4b0b]">
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-3xl font-black text-[#191918]">{kpi.value}</p>
                      <p className="text-[11px] text-black/40 mt-0.5 font-medium">{kpi.desc}</p>
                    </div>
                    {kpi.sparkline}
                  </div>
                </motion.div>
              )
            })}
          </div>
        </MotionSection>

        {/* ═══════ FASES PROGRESS ═══════ */}
        <MotionSection>
          <motion.div variants={fadeInUp} className="flex items-center gap-2 mb-6">
            <Layers className="w-4 h-4 text-[#ff4b0b]" />
            <h2 style={{ fontFamily: "'Oswald', sans-serif", fontStretch: 'condensed' }} className="text-lg font-bold uppercase tracking-tight text-[#191918]">
              Fases del Proyecto
            </h2>
          </motion.div>
          <div className="bg-white border border-black/5 rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)] divide-y divide-black/5">
            {fases.map((fase) => (
              <motion.div
                key={fase.id}
                variants={fadeInUp}
                className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#191918]">{fase.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#191918]">{fase.pct}%</span>
                      {statusBadge(fase.status)}
                    </div>
                  </div>
                  <div className="h-2 bg-black/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${fase.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                      className={`h-full rounded-full ${fase.color}`}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </MotionSection>

        {/* ═══════ TOOLS STATUS ═══════ */}
        <MotionSection>
          <motion.div variants={fadeInUp} className="flex items-center gap-2 mb-6">
            <Wrench className="w-4 h-4 text-[#ff4b0b]" />
            <h2 style={{ fontFamily: "'Oswald', sans-serif", fontStretch: 'condensed' }} className="text-lg font-bold uppercase tracking-tight text-[#191918]">
              Estado de Herramientas
            </h2>
          </motion.div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((tool) => (
              <motion.div
                key={tool.name}
                variants={scaleIn}
                className="bg-white border border-black/5 rounded-xl p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] hover:shadow-[0_4px_20px_rgba(0,0,0,0.04)] transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded-full ${tool.status === 'listo' ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-500'}`}>
                      {tool.status === 'listo' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                    </div>
                    <span className="text-sm font-bold text-[#191918]">{tool.name}</span>
                  </div>
                  {tool.sparkline === 'up' && <SparklineUp />}
                  {tool.sparkline === 'mid' && <SparklineMid />}
                  {tool.sparkline === 'down' && <SparklineDown />}
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-black/40 font-medium">{tool.note}</p>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    tool.status === 'listo'
                      ? 'text-green-600 bg-green-50'
                      : 'text-amber-600 bg-amber-50'
                  }`}>
                    {tool.status === 'listo' ? '✅ Listo' : '⚠️ Revisar'}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </MotionSection>

        {/* ═══════ TWO COLUMN: ACTIVITY + NEXT STEPS ═══════ */}
        <div className="grid lg:grid-cols-2 gap-6">

          {/* RECENT ACTIVITY */}
          <MotionSection>
            <motion.div variants={fadeInUp} className="flex items-center gap-2 mb-6">
              <Clock className="w-4 h-4 text-[#ff4b0b]" />
              <h2 style={{ fontFamily: "'Oswald', sans-serif", fontStretch: 'condensed' }} className="text-lg font-bold uppercase tracking-tight text-[#191918]">
                Actividad Reciente
              </h2>
            </motion.div>
            <div className="bg-white border border-black/5 rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <div className="relative">
                <div className="absolute left-[11px] top-2 bottom-2 w-px bg-black/10" />
                <div className="space-y-0">
                  {timeline.map((item, i) => (
                    <motion.div
                      key={i}
                      variants={fadeInUp}
                      className="flex items-start gap-4 py-3 group"
                    >
                      <div className="relative z-10 mt-0.5">
                        <Circle className="w-[22px] h-[22px] text-[#ff4b0b]/20 fill-white group-hover:text-[#ff4b0b]/40 transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[#191918]">{item.text}</p>
                        <p className="text-[11px] text-black/40 font-medium mt-0.5">{item.time}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </MotionSection>

          {/* NEXT STEPS */}
          <MotionSection>
            <motion.div variants={fadeInUp} className="flex items-center gap-2 mb-6">
              <ListTodo className="w-4 h-4 text-[#ff4b0b]" />
              <h2 style={{ fontFamily: "'Oswald', sans-serif", fontStretch: 'condensed' }} className="text-lg font-bold uppercase tracking-tight text-[#191918]">
                Proximos Pasos
              </h2>
            </motion.div>
            <div className="bg-white border border-black/5 rounded-xl p-5 md:p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <div className="space-y-1">
                {nextSteps.map((step, i) => (
                  <motion.div
                    key={i}
                    variants={fadeInUp}
                    className="flex items-center gap-3 py-2.5 group cursor-pointer"
                  >
                    <div className="w-5 h-5 rounded-full border-2 border-black/20 group-hover:border-[#ff4b0b]/50 transition-colors flex-shrink-0" />
                    <span className="text-sm font-medium text-black/60 group-hover:text-[#191918] transition-colors">
                      {step}
                    </span>
                  </motion.div>
                ))}
              </div>

              <motion.div variants={fadeInUp} className="mt-6 pt-4 border-t border-black/5">
                <button className="w-full flex items-center justify-between bg-black/5 hover:bg-black/10 rounded-lg px-4 py-2.5 transition-colors group">
                  <span className="text-xs font-bold text-black/40 uppercase tracking-widest">Ver plan completo</span>
                  <ArrowRight className="w-4 h-4 text-black/30 group-hover:text-[#ff4b0b] transition-colors" />
                </button>
              </motion.div>
            </div>
          </MotionSection>
        </div>

        {/* ═══════ FOOTER ═══════ */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="pt-4 pb-2 border-t border-black/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-black/30 font-medium"
        >
          <p>Qaway Academy &mdash; Bootcamp Cero a Despliegue</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              5/6 herramientas listas
            </span>
            <span className="flex items-center gap-1">
              <ExternalLink className="w-3 h-3" />
              v1.0.0
            </span>
          </div>
        </motion.div>

      </div>
    </div>
  )
}
