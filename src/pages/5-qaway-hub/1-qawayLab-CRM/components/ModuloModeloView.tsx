import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import '../shared/styles/crm.css';
import {
  AlertTriangle,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Eye,
  EyeOff,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Upload,
} from 'lucide-react';

interface ModuloModeloViewProps {
  activeProject?: {
    id?: string | undefined;
    name?: string | undefined;
    moduleDescriptions?: Record<string, string> | undefined;
  } | undefined;
  isActive?: boolean | undefined;
  onActions?: ((actions: { notify: (msg: string) => void }) => void) | undefined;
}

const HEADER_BTN_CLASS =
  'h-[38px] px-3.5 rounded-[8px] bg-white border border-zinc-200/80 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-all shadow-2xs flex items-center gap-1.5';
const ICON_ONLY_BTN_CLASS =
  'h-[38px] w-[38px] rounded-[8px] bg-white border border-zinc-200/80 text-zinc-600 hover:bg-zinc-50 transition-all shadow-2xs flex items-center justify-center';
const FILTER_BTN_CLASS =
  'inline-flex items-center gap-2 h-[34px] px-3 rounded-[8px] bg-zinc-50 border border-zinc-200/70 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors';
const CARD_CLASS =
  'bg-white border border-zinc-200/80 rounded-xl p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:-translate-y-0.5 hover:shadow-[0_10px_25px_rgba(0,0,0,0.06)] transition-all duration-200 ease-out cursor-default flex flex-col justify-between min-w-0';

function MetricCard({
  label,
  value,
  caption,
  icon: Icon,
  accent,
  iconTone,
}: {
  label: string;
  value: string;
  caption: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  accent: string;
  iconTone: string;
}) {
  return (
    <div className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-semibold text-zinc-600 truncate">{label}</span>
        <div className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${iconTone}`}>
          <Icon size={16} strokeWidth={1.75} />
        </div>
      </div>
      <h3 className="text-3xl font-extrabold tracking-tight text-zinc-900 mt-2">{value}</h3>
      <p className="text-xs font-semibold text-zinc-500 mt-1.5 truncate">{caption}</p>
      <svg className="w-full h-8 mt-2.5" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
        <polyline
          fill="none"
          stroke={accent}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points="0,15 20,10 40,18 60,5 80,12 100,2"
        />
      </svg>
    </div>
  );
}

export default function ModuloModeloView({ activeProject, onActions }: ModuloModeloViewProps) {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [showSummaryCards, setShowSummaryCards] = useState(true);
  const [showSecondaryFilters, setShowSecondaryFilters] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    onActions?.({
      notify: () => {
        /* Hook disponible para notificaciones del shell */
      },
    });
  }, [onActions]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    const el = workspaceRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const title = activeProject?.name ? `Módulo Modelo · ${activeProject.name}` : 'Módulo Modelo';
  const description =
    activeProject?.moduleDescriptions?.['moduloModelo'] ||
    'Plantilla base vacía lista para construir nuevos módulos manteniendo el diseño oficial.';

  return (
    <div className="crm-v1 bg-transparent text-zinc-900 w-full min-w-0">
      {/* ENCABEZADO */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 flex-wrap">
        <div className="flex items-center gap-3.5">
          <div className="w-[38px] h-[38px] rounded-[10px] bg-zinc-100 border border-zinc-200/80 text-zinc-800 flex items-center justify-center shrink-0 shadow-2xs">
            <Layers size={20} strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 leading-tight m-0">
              {title}
            </h1>
            <p className="text-[13px] md:text-[14px] text-zinc-500 font-medium mt-1 leading-normal">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 relative flex-wrap sm:flex-nowrap shrink-0 ml-auto">
          <span className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-[8px] bg-zinc-100/90 border border-zinc-200/80 text-xs font-semibold text-zinc-700 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>0 componentes</span>
            <span className="text-zinc-300">·</span>
            <span>0 activos</span>
          </span>

          <button
            type="button"
            onClick={() => setShowSummaryCards((v) => !v)}
            className={ICON_ONLY_BTN_CLASS}
            data-tooltip={showSummaryCards ? 'Ocultar tarjetas superiores' : 'Mostrar tarjetas superiores'}
            aria-label={showSummaryCards ? 'Ocultar tarjetas superiores' : 'Mostrar tarjetas superiores'}
          >
            {showSummaryCards ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>

          <button type="button" className={HEADER_BTN_CLASS}>
            <Download size={15} />
            <span>Exportar</span>
          </button>

          <button type="button" className={HEADER_BTN_CLASS}>
            <Upload size={15} />
            <span>Importar</span>
          </button>

          <button
            type="button"
            className="h-[38px] px-3.5 rounded-[8px] bg-[#ff4b0b] hover:bg-[#e03f06] border border-[#ff4b0b] hover:border-[#e03f06] text-white text-xs font-semibold shadow-[0_2px_8px_rgba(255,75,11,0.25)] flex items-center gap-1.5 transition-all active:scale-[0.98]"
          >
            <Plus size={15} />
            <span>Agregar Componente</span>
          </button>
        </div>
      </div>

      {/* KPIs SUPERIORES */}
      {showSummaryCards && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <MetricCard
            label="Componentes principales"
            value="0"
            caption="del proyecto (EDT Nivel 1)"
            icon={CalendarDays}
            accent="#ff4b0b"
            iconTone="bg-orange-50 border-orange-100/60 text-[#ff4b0b]"
          />
          <MetricCard
            label="Completados"
            value="0"
            caption="metas y entregables cumplidos"
            icon={CheckCircle2}
            accent="#10b981"
            iconTone="bg-emerald-50 border-emerald-100/60 text-emerald-600"
          />
          <MetricCard
            label="En proceso"
            value="0"
            caption="en ejecución activa"
            icon={Clock3}
            accent="#0ea5e9"
            iconTone="bg-sky-50 border-sky-100/60 text-sky-600"
          />
          <MetricCard
            label="Con retraso"
            value="0"
            caption="atención requerida"
            icon={AlertTriangle}
            accent="#ef4444"
            iconTone="bg-red-50 border-red-100/60 text-red-500"
          />
          <MetricCard
            label="Avance global"
            value="0%"
            caption="según cronograma"
            icon={ChartNoAxesColumnIncreasing}
            accent="#8b5cf6"
            iconTone="bg-violet-50 border-violet-100/60 text-violet-600"
          />
        </div>
      )}

      {/* FILTROS */}
      <div className="bg-white border border-zinc-200/80 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-3 mb-6 flex flex-wrap items-center gap-2">
        <button type="button" className={FILTER_BTN_CLASS}>
          <Target size={14} className="text-zinc-500" />
          <span>Estado: Todos</span>
          <ChevronDown size={13} className="text-zinc-400" />
        </button>
        <button type="button" className={FILTER_BTN_CLASS}>
          <Layers size={14} className="text-zinc-500" />
          <span>Componente: Todos</span>
          <ChevronDown size={13} className="text-zinc-400" />
        </button>
        <button type="button" className={FILTER_BTN_CLASS}>
          <MapPin size={14} className="text-zinc-500" />
          <span>Región: Todas</span>
          <ChevronDown size={13} className="text-zinc-400" />
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={toggleFullscreen}
            className={ICON_ONLY_BTN_CLASS}
            data-tooltip={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            aria-label="Alternar modo pantalla completa"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button
            type="button"
            onClick={() => setShowSecondaryFilters((v) => !v)}
            className={`${ICON_ONLY_BTN_CLASS} ${showSecondaryFilters ? 'bg-zinc-100 text-zinc-900' : ''}`}
            data-tooltip="Segunda fila de filtros"
            aria-label="Alternar segunda fila de filtros"
          >
            <SlidersHorizontal size={15} />
          </button>
          <button
            type="button"
            className={ICON_ONLY_BTN_CLASS}
            aria-label="Restablecer filtros"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      {/* SEGUNDA FILA DE FILTROS */}
      {showSecondaryFilters && (
        <div className="bg-white border border-zinc-200/80 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] p-3 mb-6 flex flex-wrap items-center gap-2">
          <button type="button" className={FILTER_BTN_CLASS}>
            <Layers size={14} className="text-zinc-500" />
            <span>Nivel: Todos</span>
            <ChevronDown size={13} className="text-zinc-400" />
          </button>
          <button type="button" className={FILTER_BTN_CLASS}>
            <Target size={14} className="text-zinc-500" />
            <span>Fase: Todas</span>
            <ChevronDown size={13} className="text-zinc-400" />
          </button>
          <button type="button" className={FILTER_BTN_CLASS}>
            <CalendarDays size={14} className="text-zinc-500" />
            <span>Vencimiento: Todos</span>
            <ChevronDown size={13} className="text-zinc-400" />
          </button>
        </div>
      )}

      {/* LIENZO / CONTENIDO */}
      <div
        ref={workspaceRef}
        className="bg-white border border-zinc-200/80 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] min-h-[360px] flex flex-col items-center justify-center p-8 mb-6"
      >
        <div className="w-14 h-14 rounded-2xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-400 mb-4">
          <Layers size={24} strokeWidth={1.6} />
        </div>
        <h3 className="text-base font-bold text-zinc-900 mb-1">Aún no hay componentes</h3>
        <p className="text-[13px] text-zinc-500 text-center max-w-sm leading-relaxed mb-4">
          Este es el lienzo del módulo. Usa «Agregar Componente» para crear el primer nivel de la
          estructura manteniendo el diseño oficial.
        </p>
        <button
          type="button"
          className="h-[38px] px-4 rounded-[8px] bg-[#ff4b0b] hover:bg-[#e03f06] border border-[#ff4b0b] hover:border-[#e03f06] text-white text-xs font-semibold shadow-[0_2px_8px_rgba(255,75,11,0.25)] flex items-center gap-1.5 transition-all active:scale-[0.98]"
        >
          <Plus size={15} />
          <span>Agregar Componente</span>
        </button>
      </div>

      {/* FOOTER */}
      <footer className="border-t border-zinc-200/80 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>Mostrando 0–0 de 0 registros</span>
        <span className="inline-flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span className="font-semibold text-zinc-600">Módulo listo</span>
        </span>
      </footer>
    </div>
  );
}
