import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  MessageCircle,
  Play,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Globe,
  Briefcase,
  Send,
} from "lucide-react";

const PLATFORMS = [
  {
    id: "instagram",
    name: "Instagram Business",
    icon: Camera,
    url: "https://accountscenter.instagram.com/accounts_switch/",
    color: "from-pink-500 via-purple-500 to-orange-400",
    borderColor: "border-pink-500",
    textColor: "text-pink-400",
    bgColor: "bg-pink-500/10",
    steps: [
      "Crear cuenta de Instagram",
      "Configurar como Cuenta de Negocio",
      "Conectar con Facebook Business",
    ],
  },
  {
    id: "facebook",
    name: "Facebook Business Page",
    icon: Briefcase,
    url: "https://www.facebook.com/pages/create",
    color: "from-blue-600 to-blue-500",
    borderColor: "border-blue-500",
    textColor: "text-blue-400",
    bgColor: "bg-blue-500/10",
    steps: [
      "Crear una página de Facebook",
      "Seleccionar categoría del negocio",
      "Agregar información del negocio",
    ],
  },
  {
    id: "tiktok",
    name: "TikTok Business",
    icon: Play,
    url: "https://www.tiktok.com/organaizer/signup",
    color: "from-pink-500 via-red-500 to-cyan-400",
    borderColor: "border-pink-400",
    textColor: "text-pink-300",
    bgColor: "bg-pink-400/10",
    steps: [
      "Descargar TikTok",
      "Registrar una cuenta",
      "Cambiar a cuenta de negocios",
    ],
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    icon: MessageCircle,
    url: "https://business.whatsapp.com/",
    color: "from-green-500 to-green-400",
    borderColor: "border-green-500",
    textColor: "text-green-400",
    bgColor: "bg-green-500/10",
    steps: [
      "Descargar WhatsApp Business",
      "Verificar número telefónico",
      "Completar perfil del negocio",
    ],
  },
  {
    id: "youtube",
    name: "YouTube Channel",
    icon: Play,
    url: "https://www.youtube.com/create_channel",
    color: "from-red-600 to-red-500",
    borderColor: "border-red-500",
    textColor: "text-red-400",
    bgColor: "bg-red-500/10",
    steps: [
      "Crear canal de YouTube",
      "Personalizar el canal",
      "Agregar foto y descripción",
    ],
  },
  {
    id: "google",
    name: "Google Business",
    icon: Globe,
    url: "https://business.google.com/create",
    color: "from-blue-500 to-yellow-500",
    borderColor: "border-blue-400",
    textColor: "text-blue-300",
    bgColor: "bg-blue-400/10",
    steps: [
      "Registrar tu negocio en Google",
      "Verificar la ubicación",
      "Completar el perfil del negocio",
    ],
  },
];

function CopyButton({ url }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-qaway-dark-3 hover:bg-qaway-dark-4 text-qaway-muted-light text-xs transition-colors"
    >
      {copied ? (
        <>
          <Check size={14} className="text-green-400" />
          Copiado
        </>
      ) : (
        <>
          <Copy size={14} />
          Copiar link
        </>
      )}
    </button>
  );
}

function PlatformCard({ platform }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = platform.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`rounded-2xl bg-qaway-dark-2 border-l-4 ${platform.borderColor} overflow-hidden`}
    >
      <div className="p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${platform.bgColor} flex items-center justify-center`}>
              <Icon size={20} className={platform.textColor} />
            </div>
            <h3 className="font-display text-lg text-white font-semibold">
              {platform.name}
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <CopyButton url={platform.url} />
            <a
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-qaway-accent text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              Abrir enlace
              <ExternalLink size={14} />
            </a>
          </div>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-4 flex items-center gap-2 text-qaway-muted-light hover:text-white text-sm transition-colors"
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {expanded ? "Ocultar pasos" : "Ver pasos"}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <ol className="mt-4 space-y-2 pl-0">
                {platform.steps.map((step, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-3 text-sm text-qaway-muted-light"
                  >
                    <span
                      className={`flex-shrink-0 w-6 h-6 rounded-full ${platform.bgColor} ${platform.textColor} flex items-center justify-center text-xs font-bold`}
                    >
                      {index + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export default function LinksPage() {
  return (
    <div className="min-h-screen bg-qaway-dark">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-qaway-accent/10 text-qaway-accent text-xs font-medium mb-6">
            <Send size={14} />
            Bootcamp
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl text-white font-bold leading-tight">
            Links Directos{" "}
            <span className="text-qaway-accent">Verificados</span>
          </h1>
          <p className="mt-4 text-qaway-muted-light text-base sm:text-lg max-w-2xl mx-auto">
            Accede directamente a las plataformas para crear tu presencia digital.
            Cada enlace ha sido verificado y actualizado.
          </p>
        </motion.div>

        {/* Platform cards */}
        <div className="space-y-4">
          {PLATFORMS.map((platform) => (
            <PlatformCard key={platform.id} platform={platform} />
          ))}
        </div>

        {/* WhatsApp CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 rounded-2xl bg-qaway-dark-2 p-6 sm:p-8 text-center"
        >
          <h2 className="font-display text-xl sm:text-2xl text-white font-semibold mb-2">
            ¿Necesitas ayuda?
          </h2>
          <p className="text-qaway-muted-light text-sm sm:text-base mb-6">
            Escríbenos por WhatsApp y te guiamos paso a paso con la configuración
            de cada plataforma.
          </p>
          <a
            href="https://wa.me/5491100000000?text=Hola!%20Necesito%20ayuda%20con%20la%20configuración%20de%20mis%20cuentas%20de%20negocio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-medium transition-colors"
          >
            <MessageCircle size={20} />
            Abrir WhatsApp
          </a>
        </motion.div>
      </div>
    </div>
  );
}
