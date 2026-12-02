import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Check,
  Eye,
  Edit3,
  Copy,
  Share2,
  Printer,
  MessageCircle,
  Sparkles,
  Building2,
  Target,
  Package,
  TrendingUp,
  CheckCircle2,
  Circle,
  FileText,
} from 'lucide-react';

const STORAGE_KEY = 'bootcamp-ficha-negocio';

const DEFAULT_DATA = {
  nombreNegocio: '',
  fraseGancho: '',
  problema: '',
  solucion: '',
  publico: '',
  dolor: '',
  deseo: '',
  producto1: '',
  producto2: '',
  producto3: '',
  precio: '',
  cta: '',
  hashtag1: '',
  bioInstagram: '',
};

const SECTIONS = [
  {
    id: 'identidad',
    label: 'Identidad',
    icon: Building2,
    required: ['nombreNegocio', 'fraseGancho'],
    fields: [
      { key: 'nombreNegocio', label: 'Nombre del Negocio', placeholder: 'Ej: FitCoach Pro', required: true },
      { key: 'fraseGancho', label: 'Frase Gancho', placeholder: 'Ej: Tu mejor versión empieza aquí', required: true },
    ],
  },
  {
    id: 'cliente-ideal',
    label: 'Cliente Ideal',
    icon: Target,
    required: ['publico', 'problema', 'dolor'],
    fields: [
      { key: 'publico', label: '¿A quién le vendes?', placeholder: 'Ej: Emprendedores de 25-40 años', required: true },
      { key: 'problema', label: '¿Qué problema resuelves?', placeholder: 'Ej: No logran consistencia con su marca personal', required: false },
      { key: 'dolor', label: '¿Cuál es su dolor principal?', placeholder: 'Ej: Pierden clientes por no tener presencia digital', required: true },
      { key: 'deseo', label: '¿Qué desean?', placeholder: 'Ej: Tener un negocio que funcione solo', required: false },
    ],
  },
  {
    id: 'oferta',
    label: 'Oferta',
    icon: Package,
    required: ['producto1', 'precio'],
    fields: [
      { key: 'producto1', label: 'Producto / Servicio 1', placeholder: 'Ej: Asesoría de marca personal', required: true },
      { key: 'producto2', label: 'Producto / Servicio 2', placeholder: 'Ej: Campaña de Instagram', required: false },
      { key: 'producto3', label: 'Producto / Servicio 3', placeholder: 'Ej: Consultoría estratégica', required: false },
      { key: 'precio', label: 'Rango de Precio', placeholder: 'Ej: Desde S/.200', required: true },
    ],
  },
  {
    id: 'estrategia',
    label: 'Estrategia',
    icon: TrendingUp,
    required: ['cta', 'hashtag1'],
    fields: [
      { key: 'cta', label: 'Llamado a la Acción (CTA)', placeholder: 'Ej: Agenda tu consulta gratis', required: true },
      { key: 'hashtag1', label: 'Hashtag principal', placeholder: '#TuMarcaEnInstagram', required: true },
    ],
  },
];

function countCompletedFields(data) {
  const requiredKeys = SECTIONS.flatMap((s) => s.required);
  const filled = requiredKeys.filter((k) => data[k]?.trim());
  return { filled: filled.length, total: requiredKeys.length };
}

function isSectionComplete(data, section) {
  return section.required.every((k) => data[k]?.trim());
}

function generateBio(data) {
  const parts = [data.nombreNegocio, data.fraseGancho, data.cta].filter(Boolean);
  return parts.join(' | ');
}

function CollapsibleSection({ section, data, isOpen, onToggle, complete }) {
  const Icon = section.icon;
  return (
    <div className={`rounded-2xl overflow-hidden transition-colors duration-300 ${complete ? 'bg-qaway-dark-3 border border-green-500/40' : 'bg-qaway-dark-3'}`}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-qaway-dark-4/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <Icon size={20} className={complete ? 'text-green-400' : 'text-qaway-muted'} />
          <span className="font-display text-lg font-semibold text-white">{section.label}</span>
          {complete && (
            <span className="flex items-center gap-1 text-xs text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full">
              <CheckCircle2 size={12} />
              Completo
            </span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp size={20} className="text-qaway-muted" />
        ) : (
          <ChevronDown size={20} className="text-qaway-muted" />
        )}
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4">
              {section.fields.map((field) => (
                <div key={field.key}>
                  <label className="block text-sm text-qaway-muted-light mb-1.5">
                    {field.label}
                    {field.required && <span className="text-qaway-accent ml-1">*</span>}
                  </label>
                  <input
                    type="text"
                    value={data[field.key] || ''}
                    onChange={(e) => {
                      /* handled by parent */
                    }}
                    placeholder={field.placeholder}
                    readOnly
                    className="w-full bg-qaway-dark-2 border border-qaway-dark-4 rounded-xl px-4 py-3 text-white placeholder-qaway-muted/50 text-sm focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FichaNegocioPage() {
  const [data, setData] = useState(DEFAULT_DATA);
  const [mode, setMode] = useState('edit');
  const [openSections, setOpenSections] = useState({ identidad: true });
  const [copied, setCopied] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setData((prev) => ({ ...prev, ...JSON.parse(saved) }));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch { /* ignore */ }
  }, [data]);

  const bio = useMemo(() => generateBio(data), [data]);
  const { filled, total } = useMemo(() => countCompletedFields(data), [data]);
  const progress = total > 0 ? Math.round((filled / total) * 100) : 0;
  const allSectionsComplete = SECTIONS.every((s) => isSectionComplete(data, s));

  const handleChange = (key, value) => {
    setData((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSection = (id) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bio);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* fallback */ }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: data.nombreNegocio || 'Ficha de Negocio', text: bio });
      } catch { /* cancelled */ }
    } else {
      handleCopy();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsApp = () => {
    window.open(
      'https://wa.me/51999999999?text=Hola%2C%20comparto%20mi%20ficha%20de%20negocio',
      '_blank'
    );
  };

  const handleClear = () => {
    if (window.confirm('¿Estás seguro de que quieres borrar todos los datos?')) {
      setData(DEFAULT_DATA);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const sectionCompleteStatus = useMemo(
    () => SECTIONS.map((s) => isSectionComplete(data, s)),
    [data]
  );

  return (
    <div className="min-h-screen bg-qaway-dark text-white">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        <div className="absolute inset-0 bg-gradient-to-b from-qaway-accent/5 to-transparent pointer-events-none" />
        <div className="relative max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-qaway-accent/10 text-qaway-accent text-xs font-semibold px-3 py-1 rounded-full mb-4">
              <FileText size={14} />
              BOOTCAMP
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-bold mb-3 tracking-tight">
              Ficha de{' '}
              <span className="text-qaway-accent">Negocio</span>
            </h1>
            <p className="text-qaway-muted-light text-base sm:text-lg max-w-xl mx-auto">
              Completa tu ficha de negocio, genera tu bio de Instagram al instante y compártela con el mundo.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Progress */}
      <section className="px-4 pb-6 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-qaway-dark-2 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-qaway-muted-light">Progreso</span>
              <span className="text-sm font-semibold text-qaway-accent">{filled}/{total} campos</span>
            </div>
            <div className="h-2 bg-qaway-dark-4 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-qaway-accent rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </div>
            {progress === 100 && (
              <p className="text-xs text-green-400 mt-2 flex items-center gap-1">
                <CheckCircle2 size={12} />
                Todos los campos obligatorios completados
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Mode Toggle + Actions */}
      <section className="px-4 pb-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center gap-3">
          <div className="flex bg-qaway-dark-2 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'edit'
                  ? 'bg-qaway-accent text-white'
                  : 'text-qaway-muted hover:text-white'
              }`}
            >
              <Edit3 size={16} />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'preview'
                  ? 'bg-qaway-accent text-white'
                  : 'text-qaway-muted hover:text-white'
              }`}
            >
              <Eye size={16} />
              Vista Previa
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-2 bg-qaway-dark-2 hover:bg-qaway-dark-3 rounded-xl text-sm text-qaway-muted-light hover:text-white transition-colors"
            >
              <Copy size={14} />
              {copied ? 'Copiado!' : 'Copiar Bio'}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-2 bg-qaway-dark-2 hover:bg-qaway-dark-3 rounded-xl text-sm text-qaway-muted-light hover:text-white transition-colors"
            >
              <Share2 size={14} />
              Compartir
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-2 bg-qaway-dark-2 hover:bg-qaway-dark-3 rounded-xl text-sm text-qaway-muted-light hover:text-white transition-colors"
            >
              <Printer size={14} />
              Imprimir
            </button>
          </div>
        </div>
      </section>

      {/* Edit Mode */}
      {mode === 'edit' && (
        <section className="px-4 pb-8 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto space-y-3">
            {SECTIONS.map((section, idx) => {
              const complete = sectionCompleteStatus[idx];
              return (
                <CollapsibleSection
                  key={section.id}
                  section={section}
                  data={data}
                  isOpen={!!openSections[section.id]}
                  onToggle={() => toggleSection(section.id)}
                  complete={complete}
                />
              );
            })}

            {/* Bio Instagram auto-generate */}
            <div className="rounded-2xl overflow-hidden bg-qaway-dark-3 p-5">
              <div className="flex items-center gap-3 mb-4">
                <Sparkles size={20} className="text-qaway-accent" />
                <span className="font-display text-lg font-semibold text-white">Bio de Instagram (Auto)</span>
              </div>
              <div className="bg-qaway-dark-2 border border-qaway-dark-4 rounded-xl px-4 py-3">
                <p className="text-sm text-qaway-muted-light break-words min-h-[2.5rem]">
                  {bio || <span className="text-qaway-muted/50 italic">Completa los campos para generar tu bio...</span>}
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="https://wa.me/51999999999?text=Hola%2C%20comparto%20mi%20ficha%20de%20negocio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-semibold text-sm transition-colors"
              >
                <MessageCircle size={18} />
                Enviar por WhatsApp
              </a>
              <button
                type="button"
                onClick={handleClear}
                className="px-6 py-3 bg-qaway-dark-2 hover:bg-qaway-dark-3 text-qaway-muted-light hover:text-red-400 rounded-xl text-sm font-medium transition-colors"
              >
                Borrar todo
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Preview Mode */}
      {mode === 'preview' && (
        <section className="px-4 pb-12 sm:px-6 lg:px-8" ref={printRef}>
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-qaway-dark-2 rounded-2xl overflow-hidden shadow-2xl border border-qaway-dark-4"
            >
              {/* Preview header */}
              <div className="bg-gradient-to-r from-qaway-accent to-orange-600 px-6 py-8 text-center">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
                  {data.nombreNegocio || 'Tu Negocio'}
                </h2>
                <p className="text-white/80 text-sm sm:text-base italic">
                  {data.fraseGancho || 'Tu frase gancho aquí'}
                </p>
              </div>

              <div className="px-6 py-6 space-y-6">
                {/* Problema & Solución */}
                {(data.problema || data.solucion) && (
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-qaway-muted font-semibold">Problema / Solución</h3>
                    {data.problema && (
                      <p className="text-sm text-qaway-muted-light">
                        <span className="text-qaway-accent font-medium">Problema:</span> {data.problema}
                      </p>
                    )}
                    {data.solucion && (
                      <p className="text-sm text-qaway-muted-light">
                        <span className="text-qaway-accent font-medium">Solución:</span> {data.solucion}
                      </p>
                    )}
                  </div>
                )}

                {/* Cliente Ideal */}
                {(data.publico || data.dolor || data.deseo) && (
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-qaway-muted font-semibold">Cliente Ideal</h3>
                    {data.publico && (
                      <div className="bg-qaway-dark-3 rounded-xl p-3">
                        <span className="text-xs text-qaway-muted">Público:</span>
                        <p className="text-sm text-white">{data.publico}</p>
                      </div>
                    )}
                    {data.dolor && (
                      <div className="bg-qaway-dark-3 rounded-xl p-3">
                        <span className="text-xs text-qaway-muted">Dolor:</span>
                        <p className="text-sm text-white">{data.dolor}</p>
                      </div>
                    )}
                    {data.deseo && (
                      <div className="bg-qaway-dark-3 rounded-xl p-3">
                        <span className="text-xs text-qaway-muted">Deseo:</span>
                        <p className="text-sm text-white">{data.deseo}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Productos */}
                {(data.producto1 || data.producto2 || data.producto3) && (
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-qaway-muted font-semibold">Productos / Servicios</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {[data.producto1, data.producto2, data.producto3].filter(Boolean).map((p, i) => (
                        <div key={i} className="bg-qaway-dark-3 rounded-xl p-3 text-center">
                          <Package size={16} className="text-qaway-accent mx-auto mb-1" />
                          <p className="text-sm text-white">{p}</p>
                        </div>
                      ))}
                    </div>
                    {data.precio && (
                      <p className="text-sm text-qaway-muted-light text-center">
                        <span className="font-semibold text-qaway-accent">{data.precio}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* CTA & Hashtag */}
                {(data.cta || data.hashtag1) && (
                  <div className="space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-qaway-muted font-semibold">Estrategia</h3>
                    {data.cta && (
                      <div className="bg-qaway-accent/10 border border-qaway-accent/30 rounded-xl p-4 text-center">
                        <p className="text-sm text-qaway-muted-light">Llamado a la acción:</p>
                        <p className="text-base font-semibold text-qaway-accent mt-1">{data.cta}</p>
                      </div>
                    )}
                    {data.hashtag1 && (
                      <p className="text-sm text-qaway-muted-light text-center">
                        Hashtag: <span className="text-qaway-accent font-medium">{data.hashtag1}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Bio Instagram */}
                {bio && (
                  <div className="border-t border-qaway-dark-4 pt-5 space-y-3">
                    <h3 className="text-xs uppercase tracking-wider text-qaway-muted font-semibold flex items-center gap-2">
                      <Sparkles size={14} className="text-qaway-accent" />
                      Bio de Instagram
                    </h3>
                    <div className="bg-qaway-dark-4 rounded-xl p-4 text-center">
                      <p className="text-sm text-white font-medium break-words">{bio}</p>
                    </div>
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-qaway-accent hover:bg-orange-600 text-white rounded-xl text-sm font-semibold transition-colors"
                      >
                        <Copy size={14} />
                        {copied ? '¡Copiado!' : 'Copiar Bio'}
                      </button>
                    </div>
                  </div>
                )}

                {/* WhatsApp */}
                <div className="text-center pt-2">
                  <a
                    href="https://wa.me/51999999999?text=Hola%2C%20comparto%20mi%20ficha%20de%20negocio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-500 text-white rounded-xl font-semibold text-sm transition-colors"
                  >
                    <MessageCircle size={18} />
                    Compartir por WhatsApp
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      )}
    </div>
  );
}
