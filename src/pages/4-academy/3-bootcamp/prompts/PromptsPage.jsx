import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Copy,
  Check,
  Sparkles,
  MessageSquare,
  Megaphone,
  Globe,
  Zap,
  ChevronDown,
  ExternalLink,
  X,
} from "lucide-react";

const CATEGORIES = [
  { id: "all", label: "Todos", icon: Sparkles },
  { id: "marca", label: "Crear Marca", icon: Globe },
  { id: "contenido", label: "Crear Contenido", icon: Megaphone },
  { id: "landing", label: "Crear Landing", icon: MessageSquare },
  { id: "automatizar", label: "Automatizar", icon: Zap },
];

const PROMPTS = [
  // --- Crear Marca ---
  {
    id: 1,
    category: "marca",
    title: "Nombre de negocio",
    text: 'Soy un emprendedor peruano que vende [PRODUCTO]. Mi publico son [CLIENTE]. Dame 10 opciones de nombre para mi negocio que suenen modernos, profesionales y memorables. Explica por que cada nombre funciona.',
  },
  {
    id: 2,
    category: "marca",
    title: "Tagline gancho",
    text: 'Mi negocio se llama [NOMBRE]. Vende [PRODUCTO] a [CLIENTE]. Crea 5 frases gancho (taglines) que comuniquen valor inmediato. Que sean cortos, impactantes y faciles de recordar.',
  },
  {
    id: 3,
    category: "marca",
    title: "Misión y visión",
    text: 'Crea una mision y vision para mi negocio [NOMBRE] que vende [PRODUCTO]. Usa lenguaje inspirador pero concreto.',
  },

  // --- Crear Contenido ---
  {
    id: 4,
    category: "contenido",
    title: "Ideas de posts para Instagram",
    text: 'Crea 10 ideas de posts para Instagram para mi negocio [NOMBRE] que vende [PRODUCTO]. Para cada uno indica: titulo, tipo de post (carrusel, reel, imagen), copy, y hashtags.',
  },
  {
    id: 5,
    category: "contenido",
    title: "Ideas de Reels virales",
    text: 'Crea 5 ideas de reels cortos (15-30 seg) para mi negocio. Que sean virales, educational, o trending. Incluye guion basico.',
  },
  {
    id: 6,
    category: "contenido",
    title: "Secuencia de Stories",
    text: 'Crea una secuencia de 5 stories para lanzar un producto nuevo. Incluye encuestas, preguntas, y CTAs.',
  },

  // --- Crear Landing ---
  {
    id: 7,
    category: "landing",
    title: "Copy completo de Landing Page",
    text: 'Actua como un experto en copywriting. Crea el copy para una landing page de mi negocio [NOMBRE]. Incluye: headline, subheadline, 3 beneficios con iconos, testimonios ficticios, CTA principal, FAQ.',
  },
  {
    id: 8,
    category: "landing",
    title: "FAQ y objeciones",
    text: 'Crea una seccion de FAQ para mi landing que resuelva las 5 objeciones principales de mis clientes.',
  },

  // --- Automatizar ---
  {
    id: 9,
    category: "automatizar",
    title: "Secuencia de emails de bienvenida",
    text: 'Crea una secuencia de 5 emails de bienvenida para nuevos clientes de [NOMBRE]. Incluye: asunto, preview, cuerpo.',
  },
  {
    id: 10,
    category: "automatizar",
    title: "Respuestas WhatsApp Business",
    text: 'Crea 10 respuestas automaticas para WhatsApp Business de mi negocio [NOMBRE]. Para consultas frecuentes: precios, disponibilidad, envios, garantia.',
  },
];

const CATEGORY_COLORS = {
  marca: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20" },
  contenido: { bg: "bg-purple-500/10", text: "text-purple-400", border: "border-purple-500/20" },
  landing: { bg: "bg-emerald-500/10", text: "text-emerald-400", border: "border-emerald-500/20" },
  automatizar: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
};

function CopiedToast({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-400"
        >
          <Check className="h-3.5 w-3.5" />
          Copiado
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PromptCard({ prompt }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = prompt.text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const cat = CATEGORY_COLORS[prompt.category] || CATEGORY_COLORS.marca;
  const categoryLabel = CATEGORIES.find((c) => c.id === prompt.category)?.label || "";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3 }}
      className="group relative flex flex-col rounded-2xl border border-white/[0.04] bg-qaway-dark-2 p-5 transition-colors hover:border-white/[0.08] sm:p-6"
    >
      <div className="mb-4 flex items-center gap-2.5">
        <span
          className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${cat.bg} ${cat.text} ${cat.border} border`}
        >
          {categoryLabel}
        </span>
      </div>

      <h3 className="mb-3 text-base font-semibold text-white">{prompt.title}</h3>

      <div className="relative flex-1">
        <div className="rounded-xl border border-white/[0.05] bg-qaway-dark-3 p-4">
          <p className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-qaway-muted-light/80">
            {prompt.text}
          </p>
        </div>
        <CopiedToast visible={copied} />
      </div>

      <button
        onClick={handleCopy}
        className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
          copied
            ? "bg-emerald-500/15 text-emerald-400"
            : "bg-qaway-accent/10 text-qaway-accent hover:bg-qaway-accent/20"
        }`}
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            Copiado
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copiar prompt
          </>
        )}
      </button>
    </motion.div>
  );
}

export default function PromptsPage() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPrompts = useMemo(() => {
    return PROMPTS.filter((p) => {
      const matchesCategory =
        activeCategory === "all" || p.category === activeCategory;
      const matchesSearch =
        searchQuery.trim() === "" ||
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.text.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="min-h-screen bg-qaway-dark">
      <section className="relative overflow-hidden px-4 pb-16 pt-24 sm:px-6 lg:px-8">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-qaway-accent/[0.07] blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-3xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-qaway-accent/20 bg-qaway-accent/10 px-4 py-1.5 text-sm font-medium text-qaway-accent">
              <Sparkles className="h-4 w-4" />
              IA para tu negocio
            </div>

            <h1 className="mb-4 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Biblioteca de{" "}
              <span className="bg-gradient-to-r from-qaway-accent to-orange-400 bg-clip-text text-transparent">
                Prompts IA
              </span>
            </h1>

            <p className="mx-auto mb-10 max-w-xl text-lg text-qaway-muted-light/70">
              Copia, pega y personaliza. Prompts listos para usar con{" "}
              <span className="font-semibold text-white/80">ChatGPT</span> o{" "}
              <span className="font-semibold text-white/80">Gemini</span>.
            </p>
          </motion.div>

          {/* Search */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative mx-auto mb-8 max-w-lg"
          >
            <Search className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-qaway-muted" />
            <input
              type="text"
              placeholder="Buscar prompts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-white/[0.06] bg-qaway-dark-2 py-3 pl-11 pr-10 text-sm text-white placeholder-qaway-muted outline-none transition-colors focus:border-qaway-accent/30 focus:ring-1 focus:ring-qaway-accent/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-qaway-muted hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </motion.div>

          {/* Category Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mb-12 flex flex-wrap items-center justify-center gap-2"
          >
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-qaway-accent text-white shadow-lg shadow-qaway-accent/20"
                      : "border border-white/[0.06] bg-qaway-dark-2 text-qaway-muted-light hover:border-white/[0.1] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {cat.label}
                </button>
              );
            })}
          </motion.div>

          {/* Results count */}
          <div className="mb-6 text-sm text-qaway-muted">
            {filteredPrompts.length} prompt{filteredPrompts.length !== 1 ? "s" : ""} disponible{filteredPrompts.length !== 1 ? "s" : ""}
          </div>

          {/* Prompt Grid */}
          <div className="grid gap-5 sm:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {filteredPrompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
            </AnimatePresence>
          </div>

          {filteredPrompts.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-16 text-center"
            >
              <Search className="mx-auto mb-4 h-10 w-10 text-qaway-muted/40" />
              <p className="text-qaway-muted">
                No se encontraron prompts para "{searchQuery}"
              </p>
            </motion.div>
          )}

          {/* Empty State for category with no results */}
          {filteredPrompts.length === 0 && searchQuery === "" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-16 text-center"
            >
              <p className="text-qaway-muted">
                No hay prompts en esta categoría todavía.
              </p>
            </motion.div>
          )}

          {/* WhatsApp CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-16 rounded-2xl border border-white/[0.06] bg-qaway-dark-2 p-8 sm:p-10"
          >
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
              <div className="flex-1 text-center sm:text-left">
                <h3 className="mb-2 text-xl font-bold text-white">
                  ¿Necesitás prompts personalizados?
                </h3>
                <p className="text-sm text-qaway-muted-light/70">
                  Chateá con nosotros para recibir prompts adaptados a tu negocio específico.
                </p>
              </div>
              <a
                href="https://wa.me/51999999999?text=Hola,%20quiero%20prompts%20personalizados%20para%20mi%20negocio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition-all hover:bg-emerald-500 hover:shadow-emerald-500/30"
              >
                <MessageSquare className="h-4 w-4" />
                Abrir WhatsApp
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
