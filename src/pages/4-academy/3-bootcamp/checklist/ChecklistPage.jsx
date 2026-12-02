import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Circle,
  ChevronRight,
  MessageCircle,
  Sparkles,
  PartyPopper,
  ExternalLink,
  Star,
  Zap,
  Rocket,
  Target,
  Trophy,
} from "lucide-react";

const STORAGE_KEY = "bootcamp-checklist";

const DAYS = [
  {
    id: 1,
    title: "Tu Marca",
    icon: Star,
    color: "from-amber-500 to-orange-500",
    badge: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    accent: "amber",
    tasks: [
      "Definir nombre del negocio (usa la Ficha de Negocio)",
      "Crear frase gancho / tagline",
      "Definir tu cliente ideal",
      "Configurar cuenta de Instagram Business",
      "Configurar WhatsApp Business",
      "Crear logo basico con Canva/IA",
      "Escribir bio de Instagram",
    ],
    upsell: {
      title: "¿Quieres tu identidad visual profesional?",
      product: "Curso Identidad Visual con IA",
      price: "S/147",
      link: "https://wa.me/51999999999?text=Hola%20quiero%20el%20Curso%20de%20Identidad%20Visual%20con%20IA",
    },
  },
  {
    id: 2,
    title: "Tu Contenido",
    icon: Zap,
    color: "from-violet-500 to-purple-500",
    badge: "bg-violet-500/20 text-violet-400 border-violet-500/30",
    accent: "violet",
    tasks: [
      "Crear 5 ideas de posts con IA",
      "Disenar 3 posts en Canva",
      "Crear 1 reel corto",
      "Planificar contenido de 1 semana",
      "Configurar horarios de publicacion",
    ],
    upsell: {
      title: "¿Necesitas mas contenido?",
      product: "Pack Notion de Contenidos",
      price: "S/97",
      link: "https://wa.me/51999999999?text=Hola%20quiero%20el%20Pack%20Notion%20de%20Contenidos",
    },
  },
  {
    id: 3,
    title: "Tu Landing",
    icon: Rocket,
    color: "from-cyan-500 to-blue-500",
    badge: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    accent: "cyan",
    tasks: [
      "Elegir plantilla de landing",
      "Escribir headline principal",
      "Agregar beneficios (minimo 3)",
      "Agregar testimonios",
      "Configurar CTA (Call to Action)",
      "Conectar dominio en Hostinger",
    ],
    upsell: {
      title: "¿Quieres automatizar?",
      product: "WhatsApp Business Avanzado",
      price: "S/147",
      link: "https://wa.me/51999999999?text=Hola%20quiero%20el%20curso%20de%20WhatsApp%20Business%20Avanzado",
    },
  },
  {
    id: 4,
    title: "Tu Lanzamiento",
    icon: Target,
    color: "from-rose-500 to-pink-500",
    badge: "bg-rose-500/20 text-rose-400 border-rose-500/30",
    accent: "rose",
    tasks: [
      "Revisar toda la landing",
      "Preparar posts de lanzamiento",
      "Crear stories de countdown",
      "Configurar enlace de WhatsApp",
      "Testear formulario de contacto",
    ],
    upsell: {
      title: "¿Necesitas organizar tus clientes?",
      product: "CRM para Emprendedores",
      price: "S/197",
      link: "https://wa.me/51999999999?text=Hola%20quiero%20el%20CRM%20para%20Emprendedores",
    },
  },
  {
    id: 5,
    title: "Tu Futuro",
    icon: Trophy,
    color: "from-emerald-500 to-teal-500",
    badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    accent: "emerald",
    tasks: [
      "Publicar primer post",
      "Compartir landing en stories",
      "Enviar mensaje a 10 contactos potenciales",
      "Definir proximos 30 dias de contenido",
      "Unirte a la comunidad de emprendedores",
    ],
    upsell: {
      title: "¿Quieres escalar?",
      product: "Mentoria 1:1",
      price: "S/497",
      link: "https://wa.me/51999999999?text=Hola%20quiero%20la%20Mentoria%201%3A1",
    },
  },
];

const TOTAL_TASKS = DAYS.reduce((acc, day) => acc + day.tasks.length, 0);

function loadChecked() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const initial = {};
  DAYS.forEach((day) => {
    initial[day.id] = new Array(day.tasks.length).fill(false);
  });
  return initial;
}

function saveChecked(checked) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
  } catch {}
}

function ConfettiParticle({ color, delay }) {
  const x = Math.random() * 400 - 200;
  const y = -(Math.random() * 300 + 100);
  const r = Math.random() * 360;
  const size = Math.random() * 8 + 4;

  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{
        width: size,
        height: size,
        borderRadius: Math.random() > 0.5 ? "50%" : "2px",
        background: color,
      }}
      initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      animate={{
        opacity: [1, 1, 0],
        x: x,
        y: y,
        rotate: r,
        scale: [1, 1.2, 0.5],
      }}
      transition={{
        duration: 1.2,
        delay: delay,
        ease: "easeOut",
      }}
    />
  );
}

function DayCompleteConfetti({ colors }) {
  const particles = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    delay: Math.random() * 0.3,
  }));

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-visible z-50">
      {particles.map((p) => (
        <ConfettiParticle key={p.id} color={p.color} delay={p.delay} />
      ))}
    </div>
  );
}

function ProgressBar({ current, total, color }) {
  const pct = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
      <motion.div
        className={`h-full rounded-full bg-gradient-to-r ${color}`}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

function Checkbox({ checked, onChange }) {
  return (
    <button
      onClick={onChange}
      className="relative flex-shrink-0 w-6 h-6 rounded-lg border-2 transition-all duration-200 flex items-center justify-center"
      style={{
        borderColor: checked ? "#ff4b0b" : "rgba(255,255,255,0.15)",
        background: checked ? "#ff4b0b" : "transparent",
      }}
    >
      <AnimatePresence>
        {checked && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 25 }}
          >
            <Check size={14} strokeWidth={3} className="text-white" />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}

function TaskItem({ text, checked, onToggle, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      onClick={onToggle}
      className={`group flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all duration-200 ${
        checked
          ? "bg-qaway-accent/5 border border-qaway-accent/10"
          : "bg-white/[0.02] border border-transparent hover:bg-white/[0.05] hover:border-white/5"
      }`}
    >
      <Checkbox checked={checked} onChange={(e) => e.stopPropagation() && onToggle()} />
      <span
        className={`flex-1 text-sm leading-relaxed transition-all duration-300 ${
          checked
            ? "text-qaway-muted line-through decoration-qaway-accent/40"
            : "text-gray-200"
        }`}
      >
        {text}
      </span>
      <span
        className={`text-xs font-mono transition-all duration-200 ${
          checked ? "text-qaway-accent opacity-100" : "text-white/10 opacity-0 group-hover:opacity-100"
        }`}
      >
        {index + 1}
      </span>
    </motion.div>
  );
}

function UpsellCard({ upsell, accent }) {
  const borderColorMap = {
    amber: "border-amber-500/20 hover:border-amber-500/40",
    violet: "border-violet-500/20 hover:border-violet-500/40",
    cyan: "border-cyan-500/20 hover:border-cyan-500/40",
    rose: "border-rose-500/20 hover:border-rose-500/40",
    emerald: "border-emerald-500/20 hover:border-emerald-500/40",
  };

  const glowMap = {
    amber: "hover:shadow-amber-500/10",
    violet: "hover:shadow-violet-500/10",
    cyan: "hover:shadow-cyan-500/10",
    rose: "hover:shadow-rose-500/10",
    emerald: "hover:shadow-emerald-500/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className={`relative overflow-hidden rounded-2xl border bg-qaway-dark-3 p-5 transition-all duration-300 shadow-lg ${borderColorMap[accent]} ${glowMap[accent]}`}
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-qaway-accent/10 to-transparent rounded-bl-full" />
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} className="text-qaway-accent" />
          <span className="text-xs font-semibold uppercase tracking-wider text-qaway-accent">
            Puentes comerciales
          </span>
        </div>
        <p className="text-sm text-qaway-muted mb-3">{upsell.title}</p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white font-semibold text-sm">{upsell.product}</p>
            <p className="text-qaway-accent font-bold text-lg mt-1">{upsell.price}</p>
          </div>
          <a
            href={upsell.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-qaway-accent hover:bg-qaway-accent/90 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 hover:scale-105 active:scale-95"
          >
            <MessageCircle size={16} />
            Comprar
          </a>
        </div>
      </div>
    </motion.div>
  );
}

function DayCompleteBadge() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-2 bg-qaway-accent/10 border border-qaway-accent/20 rounded-xl px-4 py-2.5"
    >
      <PartyPopper size={18} className="text-qaway-accent" />
      <span className="text-sm font-semibold text-qaway-accent">
        ¡Dia completado! Excelente trabajo
      </span>
    </motion.div>
  );
}

export default function ChecklistPage() {
  const [checked, setChecked] = useState(loadChecked);
  const [activeDay, setActiveDay] = useState(1);
  const [celebrations, setCelebrations] = useState({});

  useEffect(() => {
    saveChecked(checked);
  }, [checked]);

  const toggleTask = useCallback((dayId, taskIndex) => {
    setChecked((prev) => {
      const updated = { ...prev };
      updated[dayId] = [...updated[dayId]];
      updated[dayId][taskIndex] = !updated[dayId][taskIndex];

      const dayTasks = updated[dayId];
      const allDone = dayTasks.every((t) => t);

      if (allDone && !celebrations[dayId]) {
        setCelebrations((prev2) => ({ ...prev2, [dayId]: true }));
        setTimeout(() => {
          setCelebrations((prev2) => ({ ...prev2, [dayId]: false }));
        }, 1500);
      }

      return updated;
    });
  }, [celebrations]);

  const completedTotal = Object.values(checked).reduce(
    (acc, dayChecks) => acc + dayChecks.filter(Boolean).length,
    0
  );

  const overallPct = TOTAL_TASKS > 0 ? (completedTotal / TOTAL_TASKS) * 100 : 0;

  const currentDay = DAYS.find((d) => d.id === activeDay);
  const currentDayChecked = checked[activeDay] || [];
  const currentDayDone = currentDayChecked.filter(Boolean).length;
  const currentDayTotal = currentDay?.tasks.length || 0;
  const currentDayComplete = currentDayDone === currentDayTotal && currentDayTotal > 0;

  const confettiColors = ["#ff4b0b", "#facc15", "#34d399", "#60a5fa", "#c084fc", "#f472b6"];

  const whatsappLink =
    "https://wa.me/51999999999?text=Hola%20estoy%20completando%20el%20bootcamp%20y%20quiero%20mas%20informacion";

  return (
    <div className="min-h-screen bg-qaway-dark">
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 bg-qaway-accent/10 border border-qaway-accent/20 rounded-full px-4 py-1.5 mb-4">
            <Sparkles size={14} className="text-qaway-accent" />
            <span className="text-xs font-semibold text-qaway-accent uppercase tracking-wider">
              5 Dias de Accion
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3">
            Checklist del{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-qaway-accent to-orange-400">
              Bootcamp
            </span>
          </h1>
          <p className="text-qaway-muted text-sm sm:text-base max-w-md mx-auto mb-6">
            Sigue el plan dia por dia. Marca cada tarea completada y avanza hacia tu negocio real.
          </p>

          {/* Overall Progress */}
          <div className="max-w-sm mx-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-qaway-muted-light font-medium">Progreso total</span>
              <span className="text-sm font-bold text-white">
                {completedTotal}/{TOTAL_TASKS}
              </span>
            </div>
            <ProgressBar current={completedTotal} total={TOTAL_TASKS} color="from-qaway-accent to-orange-500" />
            <p className="text-xs text-qaway-muted mt-2">
              {Math.round(overallPct)}% completado
              {completedTotal === TOTAL_TASKS && " - ¡Felicidades, terminaste todo!"}
            </p>
          </div>
        </motion.div>

        {/* Day Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-8 scrollbar-hide">
          {DAYS.map((day) => {
            const dayChecked = checked[day.id] || [];
            const dayDone = dayChecked.filter(Boolean).length;
            const dayTotal = day.tasks.length;
            const isActive = activeDay === day.id;
            const allDone = dayDone === dayTotal && dayTotal > 0;

            return (
              <button
                key={day.id}
                onClick={() => setActiveDay(day.id)}
                className={`relative flex-shrink-0 flex flex-col items-center gap-1 px-4 py-3 rounded-xl border transition-all duration-200 min-w-[80px] ${
                  isActive
                    ? "bg-qaway-dark-3 border-white/10 shadow-lg"
                    : "bg-qaway-dark-2 border-transparent hover:bg-qaway-dark-3 hover:border-white/5"
                }`}
              >
                {allDone && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-qaway-accent rounded-full flex items-center justify-center">
                    <Check size={8} className="text-white" strokeWidth={4} />
                  </div>
                )}
                <span className="text-[10px] font-medium text-qaway-muted uppercase tracking-wider">
                  Dia
                </span>
                <span
                  className={`text-lg font-bold ${
                    isActive ? "text-white" : "text-qaway-muted-light"
                  }`}
                >
                  {day.id}
                </span>
                <span className="text-[10px] text-qaway-muted">
                  {dayDone}/{dayTotal}
                </span>
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-2 right-2 h-0.5 bg-qaway-accent rounded-full"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Day Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {/* Day Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-gradient-to-br ${currentDay.color}`}>
                  <currentDay.icon size={20} className="text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md border ${currentDay.badge}`}>
                      Dia {currentDay.id}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-white mt-1">
                    {currentDay.title}
                  </h2>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold text-white">{currentDayDone}</span>
                <span className="text-sm text-qaway-muted">/{currentDayTotal}</span>
              </div>
            </div>

            {/* Day Progress */}
            <div className="mb-6">
              <ProgressBar
                current={currentDayDone}
                total={currentDayTotal}
                color={currentDay.color}
              />
            </div>

            {/* Celebration */}
            {celebrations[activeDay] && (
              <DayCompleteConfetti colors={confettiColors} />
            )}

            {/* Tasks */}
            <div className="space-y-2 mb-8">
              {currentDay?.tasks.map((task, i) => (
                <TaskItem
                  key={`${activeDay}-${i}`}
                  text={task}
                  checked={currentDayChecked[i] || false}
                  onToggle={() => toggleTask(activeDay, i)}
                  index={i}
                />
              ))}
            </div>

            {/* Day Complete Badge */}
            {currentDayComplete && <DayCompleteBadge />}

            {/* Upsell */}
            <div className="mt-8">
              <UpsellCard upsell={currentDay.upsell} accent={currentDay.accent} />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* WhatsApp CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-12"
        >
          <div className="relative overflow-hidden rounded-2xl border border-green-500/20 bg-qaway-dark-3 p-6 sm:p-8 text-center">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-green-500/10 rounded-full blur-3xl" />
            <div className="relative z-10">
              <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle size={24} className="text-green-400" />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white mb-2">
                ¿Necesitas ayuda con el bootcamp?
              </h3>
              <p className="text-sm text-qaway-muted mb-5 max-w-sm mx-auto">
                Unete a nuestra comunidad y recibe soporte directo de mentores y otros emprendedores.
              </p>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 hover:scale-105 active:scale-95 text-sm"
              >
                <MessageCircle size={18} />
                Unirme al grupo de WhatsApp
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </motion.div>

        {/* Footer */}
        <div className="text-center mt-8 pb-4">
          <p className="text-xs text-qaway-muted/50">
            Checklist del Bootcamp Qawa Lab &middot; Guardado automaticamente
          </p>
        </div>
      </div>
    </div>
  );
}
