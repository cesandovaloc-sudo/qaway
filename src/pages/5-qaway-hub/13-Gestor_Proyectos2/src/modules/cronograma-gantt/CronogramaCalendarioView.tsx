import React, { useEffect, useMemo, useState } from 'react';
import {
  EVENTO_PARAMS_CRONOGRAMA,
  getParametrosCronograma,
  isDowLaboral,
} from '../../services/gpCronogramaConfigService';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Clock,
  ArrowRight,
  MoreHorizontal,
  Check,
} from 'lucide-react';
import { isSedeItem, type Item, type Status } from './CronogramaGanttView';

export interface CalendarWeekDay {
  date: Date;
  iso: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}

export interface CalendarWeek {
  weekIndex: number;
  days: CalendarWeekDay[];
  startDateIso: string;
  endDateIso: string;
}

export interface DynamicCalendarEvent {
  id: string;
  code: string;
  name: string;
  kind: 'hito' | 'subproceso';
  status: Status;
  progress: number;
  start: string;
  end: string;
  weekIndex: number;
  colStart: number;
  colSpan: number;
  row: number;
  continuesFromPrev: boolean;
  continuesToNext: boolean;
  endsInWeek: boolean;
  gestor: string;
  region: string;
  item: Item;
}

interface CronogramaCalendarioViewProps {
  items: Item[];
  onSelectItem: (item: Item) => void;
  formatDatePE: (iso: string) => string;
  calYear: number;
  calMonth: number; // 0-indexed: 0 = Enero, 9 = Octubre
  calDay: number;
  calSubView: 'Mes' | 'Semana' | 'Día' | 'Agenda';
  onNavPrev: () => void;
  onNavNext: () => void;
  onNavToday: () => void;
  onSubViewChange: (view: 'Mes' | 'Semana' | 'Día' | 'Agenda') => void;
  onSelectCalDate?: (year: number, month: number, day: number, openDayView?: boolean) => void;
  typeFilter?: string;
  tab?: string;
  stateFilter?: string;
  selectedRegions?: string[];
  regionFilter?: string;
  search?: string;
  showBarLabels?: boolean;
  showBaseline?: boolean;
  showMetaInterna?: boolean;
  showBarAvatars?: boolean;
  hideNonWorkingDays?: boolean;
  onToggleHideNonWorking?: () => void;
  sidebarResetSignal?: number;
}

const WEEK_DAY_LABELS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const CAL_MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const CAL_SHORT_MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SET', 'OCT', 'NOV', 'DIC'];
const MINI_WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

const GESTOR_COLORS: Record<string, { bg: string; color: string; initials: string }> = {
  'Carlos Sandoval': { bg: '#eff6ff', color: '#1d4ed8', initials: 'CS' },
  'María Salazar': { bg: '#ecfdf5', color: '#047857', initials: 'MS' },
  'Javier Rivas': { bg: '#fef3c7', color: '#b45309', initials: 'JR' },
  'Ana Paredes': { bg: '#fff7ed', color: '#c2410c', initials: 'AP' },
  'Lucía Castillo': { bg: '#f3e8ff', color: '#7e22ce', initials: 'LC' },
  'Sofía Alva': { bg: '#fef2f2', color: '#b91c1c', initials: 'SA' },
};

const getGestorBadge = (name?: string) => {
  if (!name || name === 'Sin asignar') {
    return { bg: '#f1f5f9', color: '#475569', initials: 'SA' };
  }
  if (GESTOR_COLORS[name]) return GESTOR_COLORS[name];
  const parts = name.trim().split(/\s+/);
  const initials = parts.map((p) => p[0]?.toUpperCase() || '').slice(0, 2).join('');
  return { bg: '#eff6ff', color: '#1d4ed8', initials: initials || 'CM' };
};

export default function CronogramaCalendarioView({
  items,
  onSelectItem,
  formatDatePE,
  calYear,
  calMonth,
  calDay,
  calSubView,
  onNavPrev,
  onNavNext,
  onNavToday,
  onSubViewChange,
  onSelectCalDate,
  typeFilter = 'Todos',
  tab = 'Todos',
  stateFilter = 'Todos',
  selectedRegions = [],
  regionFilter = 'Todas',
  search = '',
  showBarLabels = true,
  showBaseline = true,
  showMetaInterna = false,
  showBarAvatars = false,
  hideNonWorkingDays = false,
  onToggleHideNonWorking,
  sidebarResetSignal = 0,
}: CronogramaCalendarioViewProps) {
  const [cronoParams, setCronoParams] = useState(() => getParametrosCronograma());

  const visibleColIndices = useMemo(() => {
    const all = [0, 1, 2, 3, 4, 5, 6];
    if (!hideNonWorkingDays) return all;
    const filtered = all.filter((idx) =>
      isDowLaboral((idx + 1) % 7, cronoParams.semanaLaboral, cronoParams.diasLaboralesCustom),
    );
    return filtered.length > 0 ? filtered : all;
  }, [hideNonWorkingDays, cronoParams]);
  const visibleColCount = visibleColIndices.length;

  useEffect(() => {
    const onParams = () => setCronoParams(getParametrosCronograma());
    window.addEventListener(EVENTO_PARAMS_CRONOGRAMA, onParams);
    return () => window.removeEventListener(EVENTO_PARAMS_CRONOGRAMA, onParams);
  }, []);

  // Generación dinámica de semanas para el mes/año seleccionado
  const monthWeeks = useMemo(() => {
    const weeks: CalendarWeek[] = [];
    const firstDayOfMonth = new Date(calYear, calMonth, 1);
    const lastDayOfMonth = new Date(calYear, calMonth + 1, 0);

    // Ajuste al lunes anterior de la primera semana
    const firstDayDow = (firstDayOfMonth.getDay() + 6) % 7; // 0 = Lunes, ..., 6 = Domingo
    const cursor = new Date(calYear, calMonth, 1 - firstDayDow);

    let weekIdx = 0;
    while (cursor <= lastDayOfMonth || cursor.getDay() !== 1 || weekIdx < 4) {
      const days: CalendarWeekDay[] = [];
      for (let d = 0; d < 7; d++) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, '0');
        const day = String(cursor.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${day}`;
        days.push({
          date: new Date(cursor),
          iso,
          dayNumber: cursor.getDate(),
          isCurrentMonth: cursor.getMonth() === calMonth,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push({
        weekIndex: weekIdx,
        days,
        startDateIso: days[0]?.iso ?? '',
        endDateIso: days[6]?.iso ?? '',
      });
      weekIdx++;
      if (weekIdx >= 6) break;
    }
    return weeks;
  }, [calYear, calMonth]);

  // Filtrado de items reales que aplican a los filtros globales (Vista Proyecto: Hitos y Entregables del Proyecto, excluyendo sedes/UGEL)
  const matchingItems = useMemo(() => {
    return items.filter((it) => {
      if (isSedeItem(it)) return false;

      if (typeFilter && typeFilter !== 'Todos') {
        if (typeFilter === 'Hitos' && it.kind !== 'hito') return false;
        if (typeFilter === 'Subprocesos' && it.kind !== 'subproceso') return false;
      }
      if (tab && tab !== 'Todos') {
        if (tab === 'Componentes' && it.kind !== 'hito') return false;
        if (tab === 'Hitos' && it.kind !== 'hito') return false;
        if (tab === 'Subprocesos' && it.kind !== 'subproceso') return false;
        if (tab === 'Completados' && it.status !== 'Completado' && it.status !== 'Cumple') return false;
        if (tab === 'En proceso' && it.status !== 'En proceso' && it.status !== 'En curso') return false;
        if (tab === 'Con retraso' && it.status !== 'Con retraso') return false;
        if (tab === 'Pendiente' && it.status !== 'Pendiente') return false;
      }
      if (stateFilter && stateFilter !== 'Todos' && it.status !== stateFilter) return false;
      if (selectedRegions && selectedRegions.length > 0) {
        if (it.region !== 'Todas' && it.region !== 'Todas las Regiones' && !selectedRegions.includes(it.region ?? '')) return false;
      } else if (regionFilter && regionFilter !== 'Todas') {
        if (it.region !== 'Todas' && it.region !== 'Todas las Regiones' && it.region !== regionFilter) return false;
      }
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        if (!`${it.code} ${it.name}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [items, typeFilter, tab, stateFilter, selectedRegions, regionFilter, search]);

  // Proyección en vista Mes: cada actividad aparece en su semana real de vencimiento (end),
  // anclada a su fecha de corte con una ventana de cierre de hasta 3 días (sin inventar posiciones).
  const weekEvents = useMemo(() => {
    const map: Record<number, DynamicCalendarEvent[]> = {};
    monthWeeks.forEach((w) => {
      map[w.weekIndex] = [];
    });
    if (monthWeeks.length === 0) return map;

    const dayIndexInWeek = (week: CalendarWeek, iso: string, fallbackIdx: number): number => {
      const exact = week.days.findIndex((d) => d.iso === iso);
      if (exact !== -1) return exact;
      const diff = Math.round(
        (new Date(iso + 'T12:00:00').getTime() - new Date(week.startDateIso + 'T12:00:00').getTime()) /
          86400000,
      );
      return Number.isFinite(diff) ? Math.max(0, Math.min(6, diff)) : fallbackIdx;
    };

    monthWeeks.forEach((week) => {
      const weekEventsList = map[week.weekIndex];
      if (!weekEventsList) return;

      const endingInWeek = matchingItems
        .filter((it) => Boolean(it.start) && Boolean(it.end) && it.end >= week.startDateIso && it.end <= week.endDateIso)
        .sort((a, b) => {
          const aMeta = a as Item & { edtType?: string; wbsNodeType?: string };
          const bMeta = b as Item & { edtType?: string; wbsNodeType?: string };
          const aIsPkg = aMeta.edtType === 'PAQUETE_TRABAJO' || aMeta.wbsNodeType === 'PAQUETE_TRABAJO' ? 0 : 1;
          const bIsPkg = bMeta.edtType === 'PAQUETE_TRABAJO' || bMeta.wbsNodeType === 'PAQUETE_TRABAJO' ? 0 : 1;
          if (aIsPkg !== bIsPkg) return aIsPkg - bIsPkg;
          return a.end.localeCompare(b.end) || a.start.localeCompare(b.start);
        });

      endingInWeek.forEach((it) => {
        const endIdx = dayIndexInWeek(week, it.end, 6);
        const startIdx = it.start >= week.startDateIso ? dayIndexInWeek(week, it.start, 0) : 0;
        const colStart = startIdx + 1;
        const colSpan = Math.max(1, endIdx - startIdx + 1);
        const windowStartIso = week.days[startIdx]?.iso ?? week.startDateIso;

        let targetRow = 1;
        while (
          weekEventsList
            .filter((e) => e.row === targetRow)
            .some((e) => !(colStart + colSpan - 1 < e.colStart || colStart > e.colStart + e.colSpan - 1))
        ) {
          targetRow += 1;
        }

        weekEventsList.push({
          id: `${it.id}-w${week.weekIndex}`,
          code: it.code,
          name: it.name,
          kind: it.kind,
          status: it.status,
          progress: it.progress,
          start: it.start,
          end: it.end,
          weekIndex: week.weekIndex,
          colStart,
          colSpan,
          row: targetRow,
          continuesFromPrev: it.start < windowStartIso,
          continuesToNext: false,
          endsInWeek: true,
          gestor: it.gestor || 'Carlos Sandoval',
          region: it.region || 'Junín',
          item: it,
        });
      });
    });

    return map;
  }, [monthWeeks, matchingItems]);

  // Total de actividades activas durante este mes
  const totalMonthActivities = useMemo(() => {
    const startMonthIso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-01`;
    const lastDay = new Date(calYear, calMonth + 1, 0).getDate();
    const endMonthIso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return matchingItems.filter((it) => it.start <= endMonthIso && it.end >= startMonthIso).length;
  }, [matchingItems, calYear, calMonth]);

  // Próximos entregables reales calculados a partir de la WBS (excluye completados y filtra desde hoy en el mes actual)
  const todayIso = useMemo(() => {
    const t = new Date();
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }, []);

  const selectedIso = useMemo(
    () => `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(calDay).padStart(2, '0')}`,
    [calYear, calMonth, calDay],
  );

  const DEFAULT_CAL_SIDEBAR_WIDTH = 371;
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    if (typeof window === 'undefined') return DEFAULT_CAL_SIDEBAR_WIDTH;
    const saved = Number(window.localStorage.getItem('qaway-cal-sidebar-w') || DEFAULT_CAL_SIDEBAR_WIDTH);
    return Number.isFinite(saved) ? Math.min(520, Math.max(240, saved)) : DEFAULT_CAL_SIDEBAR_WIDTH;
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  useEffect(() => {
    if (sidebarResetSignal > 0) {
      setSidebarWidth(DEFAULT_CAL_SIDEBAR_WIDTH);
      try {
        window.localStorage.setItem('qaway-cal-sidebar-w', String(DEFAULT_CAL_SIDEBAR_WIDTH));
      } catch {
        // noop
      }
    }
  }, [sidebarResetSignal]);

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    setIsResizingSidebar(true);
    const onMove = (mv: MouseEvent) => {
      const delta = startX - mv.clientX;
      const next = Math.min(520, Math.max(240, startW + delta));
      setSidebarWidth(next);
      try {
        window.localStorage.setItem('qaway-cal-sidebar-w', String(next));
      } catch {
        // noop
      }
    };
    const onUp = () => {
      setIsResizingSidebar(false);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const upcomingDeliverables = useMemo(() => {
    const monthStartIso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-01`;
    const isCurrentMonth =
      todayIso.slice(0, 7) === `${calYear}-${String(calMonth + 1).padStart(2, '0')}`;
    const minIso = isCurrentMonth ? todayIso : monthStartIso;
    const nonTerritorialParentIds = new Set(
      matchingItems
        .map((it) => it.parentId)
        .filter((pid): pid is string => Boolean(pid)),
    );
    const sorted = matchingItems
      .filter((it) => {
        const meta = it as Item & {
          edtType?: string;
          wbsNodeType?: string;
        };
        const isPaquete = meta.edtType === 'PAQUETE_TRABAJO' || meta.wbsNodeType === 'PAQUETE_TRABAJO';
        if (
          it.kind === 'hito' ||
          meta.edtType === 'COMPONENTE' ||
          meta.wbsNodeType === 'COMPONENTE' ||
          (!isPaquete && nonTerritorialParentIds.has(it.id))
        ) {
          return false;
        }
        if (!it.end || it.end < minIso) return false;
        if (it.status === 'Completado' || it.status === 'Cumple' || it.progress >= 100) return false;
        return true;
      })
      .sort((a, b) => a.end.localeCompare(b.end))
      .slice(0, 8);

    return sorted.map((it) => {
      const parts = it.end.split('-');
      const day = parts[2] || '01';
      const mIdx = Math.max(0, Math.min(11, (parseInt(parts[1] || '1', 10) - 1)));
      const badge = getGestorBadge(it.gestor);
      return {
        id: it.id,
        code: it.code,
        title: it.name,
        kind: it.kind,
        status: it.status,
        progress: it.progress,
        day,
        month: CAL_SHORT_MONTHS[mIdx] || 'MES',
        gestor: it.gestor || 'Carlos Sandoval',
        avatarBg: badge.bg,
        avatarColor: badge.color,
        initials: badge.initials,
        rawItem: it,
      };
    });
  }, [matchingItems, calYear, calMonth, todayIso]);

  // Mini-calendario: celdas del mes visible (Lunes a Domingo), sincronizadas con calYear/calMonth
  const miniCalCells = useMemo(() => {
    const cells: { iso: string; dayNumber: number; isCurrentMonth: boolean }[] = [];
    const first = new Date(calYear, calMonth, 1);
    const offset = (first.getDay() + 6) % 7;
    const cursor = new Date(calYear, calMonth, 1 - offset);
    const totalCells = Math.ceil((offset + new Date(calYear, calMonth + 1, 0).getDate()) / 7) * 7;
    for (let i = 0; i < totalCells; i++) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      cells.push({ iso, dayNumber: cursor.getDate(), isCurrentMonth: cursor.getMonth() === calMonth });
      cursor.setDate(cursor.getDate() + 1);
    }
    return cells;
  }, [calYear, calMonth]);

  // Días con entregables reales (fecha de fin) para marcarlos en el mini-calendario
  const deliverableDays = useMemo(() => new Set(matchingItems.map((it) => it.end)), [matchingItems]);

  const dayViewItems = useMemo(
    () => matchingItems.filter((it) => it.start <= selectedIso && it.end >= selectedIso),
    [matchingItems, selectedIso],
  );

  return (
    <div className="cronograma-cal-container cal-master-layout">
      {/* Área Principal de Calendario */}
      <div className="cal-main-area">
        {/* Cabecera Dinámica Limpia: Icono + Mes y Año Real (Punto 5 Homologado) */}
        <div className="cal-title-header-clean">
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
            <CalendarDays size={18} color="#0066ff" />
            <div className="cal-title-nav-group">
              <button
                type="button"
                className="cal-minical-nav"
                onClick={onNavPrev}
                title="Período anterior"
                aria-label="Período anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="cal-minical-nav"
                onClick={onNavNext}
                title="Período siguiente"
                aria-label="Período siguiente"
              >
                <ChevronRight size={15} />
              </button>
            </div>
            <h2
              className="cal-clean-title"
              style={{
                margin: 0,
                fontSize: '17px',
                fontWeight: 750,
                color: '#0f172a',
                minWidth: calSubView === 'Día' ? '245px' : '165px',
                whiteSpace: 'nowrap',
              }}
            >
              {calSubView === 'Día'
                ? `${calDay} de ${CAL_MONTH_NAMES[calMonth]} ${calYear}`
                : `${CAL_MONTH_NAMES[calMonth]} ${calYear}`}
            </h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="cal-total-count-badge">
              {totalMonthActivities} {totalMonthActivities === 1 ? 'actividad programada' : 'actividades programadas'}
            </span>
          </div>
        </div>

        {/* 1. SUB-VISTA: MES (Cuadrícula Dinámica con Barras de Gantt) */}
        {calSubView === 'Mes' && (
          <div className="cal-month-canvas">
            {/* Cabecera de Días de la Semana */}
            <div
              className="cal-weekdays-header"
              style={{ gridTemplateColumns: `repeat(${visibleColCount}, minmax(0, 1fr))` }}
            >
              {visibleColIndices.map((idx) => {
                const dayLabel = WEEK_DAY_LABELS[idx];
                const dow = (idx + 1) % 7;
                const laboral = isDowLaboral(dow, cronoParams.semanaLaboral, cronoParams.diasLaboralesCustom);
                return (
                  <div
                    key={dayLabel}
                    className="cal-weekday-col"
                    style={laboral ? undefined : { color: '#94a3b8', background: '#f1f5f9' }}
                    title={laboral ? undefined : 'Día no laboral (Parámetros del Cronograma)'}
                  >
                    {dayLabel}
                  </div>
                );
              })}
            </div>

            {/* Rejilla de Semanas calculadas dinámicamente */}
            <div className="cal-grid-body">
              {monthWeeks.map((week) => {
                const evs = weekEvents[week.weekIndex] || [];
                const MAX_VISIBLE_ROWS = 3;
                const visibleEvs = evs.filter((e) => e.row <= MAX_VISIBLE_ROWS);
                const hiddenCount = evs.length - visibleEvs.length;
                const maxVisibleRow = visibleEvs.reduce((acc, e) => Math.max(acc, e.row), 0);
                const dynamicMinHeight = Math.max(
                  126,
                  44 + maxVisibleRow * 38 + (hiddenCount > 0 ? 24 : 0),
                );
                return (
                <div
                  key={week.weekIndex}
                  className="cal-week-row-grid"
                  style={{
                    minHeight: `${dynamicMinHeight}px`,
                    gridTemplateColumns: `repeat(${visibleColCount}, minmax(0, 1fr))`,
                  }}
                >
                  {/* Celdas de fondo con número de día */}
                  {visibleColIndices.map((idx) => {
                    const day = week.days[idx];
                    if (!day) return null;
                    const dow = (idx + 1) % 7;
                    const laboral = isDowLaboral(dow, cronoParams.semanaLaboral, cronoParams.diasLaboralesCustom);
                    const isSelectedDay = day.iso === selectedIso;
                    return (
                      <div
                        key={idx}
                        className={`cal-day-bg-cell ${!day.isCurrentMonth ? 'outside' : ''}${isSelectedDay ? ' cal-day-selected' : ''}`}
                        style={laboral || isSelectedDay ? undefined : { background: '#f1f5f9' }}
                        onClick={() => {
                          const [yy, mm, dd] = day.iso.split('-').map(Number);
                          if (yy && mm && dd) onSelectCalDate?.(yy, mm - 1, dd, false);
                        }}
                        onDoubleClick={() => {
                          const [yy, mm, dd] = day.iso.split('-').map(Number);
                          if (yy && mm && dd) onSelectCalDate?.(yy, mm - 1, dd, true);
                        }}
                      >
                        <span className="cal-num" style={laboral || isSelectedDay ? undefined : { color: '#94a3b8' }}>
                          {day.dayNumber}
                        </span>
                      </div>
                    );
                  })}

                  {/* Capa de Barras de Calendario con colores oficiales Gantt y sombra de Línea Base */}
                  <div
                    className="cal-week-events-overlay"
                    style={{ gridTemplateColumns: `repeat(${visibleColCount}, minmax(0, 1fr))` }}
                  >
                    {visibleEvs.map((ev) => {
                      let renderColStart = ev.colStart;
                      let renderColSpan = ev.colSpan;
                      if (hideNonWorkingDays) {
                        const start0 = ev.colStart - 1;
                        const end0 = start0 + ev.colSpan - 1;
                        const matched = visibleColIndices.filter((ci) => ci >= start0 && ci <= end0);
                        if (matched.length === 0) return null;
                        renderColStart = visibleColIndices.indexOf(matched[0] ?? 0) + 1;
                        renderColSpan = matched.length;
                      }
                      const isMajor = ev.kind === 'hito';
                      const isComplete = ev.status === 'Completado' || ev.status === 'Cumple';
                      const isProgress = ev.status === 'En proceso' || ev.status === 'En curso';
                      const isLate = ev.status === 'Con retraso';

                      const barColorClass = isMajor
                        ? 'bar-major'
                        : isComplete
                        ? 'bar-complete'
                        : isProgress
                        ? 'bar-progress'
                        : isLate
                        ? 'bar-late'
                        : 'bar-pending';

                      const barEdgeClass = `${ev.continuesFromPrev ? ' cal-bar-from-prev' : ''}${
                        ev.endsInWeek ? ' cal-bar-cutoff' : ''
                      }`;

                      const bStart = ev.item.baselineStart || ev.start;
                      const bEnd = ev.item.baselineEnd || ev.end;

                      return (
                        <div
                          key={ev.id}
                          className="cal-event-slot-wrap"
                          style={{
                            gridColumn: `${renderColStart} / span ${renderColSpan}`,
                            gridRow: ev.row,
                          }}
                        >
                          <div
                            className={`cal-gantt-bar ${barColorClass}${barEdgeClass}`}
                            onClick={() => onSelectItem(ev.item)}
                            title={`${ev.code} · ${ev.name} (${ev.progress}% · ${ev.status}) | Vigencia: ${formatDatePE(ev.start)} – ${formatDatePE(ev.end)} | Línea Base: ${formatDatePE(bStart)} – ${formatDatePE(bEnd)}`}
                          >
                            {/* Barra de avance interior con física y color Gantt */}
                            <div
                              className="cal-gantt-progress-fill"
                              style={{
                                width: `${Math.min(100, Math.max(0, ev.progress))}%`,
                              }}
                            />

                            {/* Contenido legible del entregable con alto contraste */}
                            <div className="cal-gantt-content">
                              {ev.continuesFromPrev && (
                                <span className="cal-bar-cont-arrow" title={`Viene desde ${formatDatePE(ev.start)}`}>
                                  <ChevronLeft size={10} strokeWidth={2.2} />
                                </span>
                              )}
                              {isMajor ? (
                                <span className="cal-gantt-diamond-badge" title="Hito Principal">
                                  <span className="cal-diamond-shape" />
                                </span>
                              ) : isComplete ? (
                                <Check size={11} strokeWidth={3} className="cal-gantt-check-icon" />
                              ) : (
                                <FileText size={11} className="cal-gantt-check-icon" />
                              )}
                              <strong className="cal-gantt-code">{ev.code}</strong>
                              <span className="cal-gantt-name">{ev.name}</span>
                              {showBarAvatars && (
                                <span
                                  className="cal-gantt-pct"
                                  style={{
                                    background: getGestorBadge(ev.gestor).bg,
                                    color: getGestorBadge(ev.gestor).color,
                                    borderRadius: '999px',
                                    padding: '1px 5px',
                                    fontSize: '9.5px',
                                    fontWeight: 800,
                                  }}
                                  title={`Responsable: ${ev.gestor}`}
                                >
                                  {getGestorBadge(ev.gestor).initials}
                                </span>
                              )}
                              {showBarLabels && (
                                <span className="cal-gantt-pct">{ev.progress}%</span>
                              )}
                            </div>

                            {/* Capa blanca recortada exactamente al % de avance (alto contraste sobre azul/naranja/rojo) */}
                            {ev.progress > 0 && (
                              <div
                                className="cal-gantt-content cal-gantt-content--fill"
                                aria-hidden="true"
                                style={{
                                  clipPath: `inset(0 ${100 - Math.min(100, Math.max(0, ev.progress))}% 0 0)`,
                                }}
                              >
                                {ev.continuesFromPrev && (
                                  <span className="cal-bar-cont-arrow">
                                    <ChevronLeft size={10} strokeWidth={2.2} />
                                  </span>
                                )}
                                {isMajor ? (
                                  <span className="cal-gantt-diamond-badge">
                                    <span className="cal-diamond-shape" />
                                  </span>
                                ) : isComplete ? (
                                  <Check size={11} strokeWidth={3} className="cal-gantt-check-icon" />
                                ) : (
                                  <FileText size={11} className="cal-gantt-check-icon" />
                                )}
                                <strong className="cal-gantt-code">{ev.code}</strong>
                                <span className="cal-gantt-name">{ev.name}</span>
                                {showBarAvatars && (
                                  <span
                                    className="cal-gantt-pct"
                                    style={{
                                      background: getGestorBadge(ev.gestor).bg,
                                      color: getGestorBadge(ev.gestor).color,
                                      borderRadius: '999px',
                                      padding: '1px 5px',
                                      fontSize: '9.5px',
                                      fontWeight: 800,
                                    }}
                                  >
                                    {getGestorBadge(ev.gestor).initials}
                                  </span>
                                )}
                                {showBarLabels && (
                                  <span className="cal-gantt-pct">{ev.progress}%</span>
                                )}
                              </div>
                            )}
                            {/* Tope visual de Meta Interna para Admin (raya inferior + corte vertical) */}
                            {showMetaInterna && (ev.item as any).metaInternaEnd && (() => {
                              const mEnd = (ev.item as any).metaInternaEnd as string;
                              const segStartIso = week.days[ev.colStart - 1]?.iso ?? week.startDateIso;
                              const segEndIso = week.days[ev.colStart + ev.colSpan - 2]?.iso ?? ev.end;
                              if (mEnd < segStartIso) return null;
                              const clampedMetaEnd = mEnd > segEndIso ? segEndIso : mEnd;
                              const totalSegDays = Math.max(1, ev.colSpan);
                              const metaDayOffset = Math.max(
                                1,
                                Math.min(
                                  totalSegDays,
                                  Math.round(
                                    (new Date(clampedMetaEnd + 'T12:00:00').getTime() -
                                      new Date(segStartIso + 'T12:00:00').getTime()) /
                                      86400000,
                                  ) + 1,
                                ),
                              );
                              const pct = (metaDayOffset / totalSegDays) * 100;
                              const hasCutoffHere = mEnd <= segEndIso;
                              return (
                                <>
                                  <div
                                    style={{
                                      position: 'absolute',
                                      left: 0,
                                      width: `${pct}%`,
                                      bottom: 0,
                                      height: 3,
                                      background: '#dc2626',
                                      zIndex: 5,
                                      pointerEvents: 'none',
                                    }}
                                    title={`Meta interna: ${formatDatePE(mEnd)}`}
                                  />
                                  {hasCutoffHere && (
                                    <div
                                      style={{
                                        position: 'absolute',
                                        left: `calc(${pct}% - 2px)`,
                                        top: 0,
                                        bottom: 0,
                                        width: 2,
                                        background: '#dc2626',
                                        zIndex: 6,
                                        pointerEvents: 'none',
                                      }}
                                      title={`Tope de meta interna: ${formatDatePE(mEnd)}`}
                                    />
                                  )}
                                </>
                              );
                            })()}
                          </div>
                          {/* Sombra de Línea Base idéntica a la vista Gantt */}
                          {showBaseline && (
                            <div
                              className="cal-baseline-shadow-bar"
                              title={`Línea base aprobada: ${formatDatePE(bStart)} – ${formatDatePE(bEnd)}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      className="cal-week-more-pill"
                      onClick={() => {
                        const midDay = week.days[3] || week.days[0];
                        if (midDay) {
                          const [yy, mm, dd] = midDay.iso.split('-').map(Number);
                          if (yy && mm && dd) onSelectCalDate?.(yy, mm - 1, dd, false);
                        }
                        onSubViewChange('Semana');
                      }}
                      title={`Ver ${hiddenCount} ${hiddenCount === 1 ? 'actividad más' : 'actividades más'} de esta semana`}
                    >
                      +{hiddenCount} más
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. SUB-VISTA: SEMANA */}
        {calSubView === 'Semana' && (() => {
          const activeWeek =
            monthWeeks.find((w) => w.startDateIso <= selectedIso && w.endDateIso >= selectedIso) ||
            monthWeeks[0];
          const weekItems = activeWeek
            ? matchingItems.filter(
                (it) => it.start <= activeWeek.endDateIso && it.end >= activeWeek.startDateIso,
              )
            : matchingItems.slice(0, 6);
          return (
            <div className="cal-subview-semana">
              <div className="cal-semana-headers">
                {activeWeek?.days.map((d, i) => (
                  <div key={d.iso} className="cal-semana-col-title">
                    {WEEK_DAY_LABELS[i]?.slice(0, 3)} {String(d.dayNumber).padStart(2, '0')}
                  </div>
                ))}
              </div>
              <div className="cal-semana-content">
                {weekItems.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px', border: '1px dashed #cbd5e1', borderRadius: '8px' }}>
                    No hay actividades programadas para esta semana.
                  </div>
                ) : (
                  weekItems.map((it) => {
                    const isMajor = it.kind === 'hito';
                    const isComplete = it.status === 'Completado' || it.status === 'Cumple';
                    const isProgress = it.status === 'En proceso' || it.status === 'En curso';
                    const isLate = it.status === 'Con retraso';
                    const barColorClass = isMajor
                      ? 'bar-major'
                      : isComplete
                      ? 'bar-complete'
                      : isProgress
                      ? 'bar-progress'
                      : isLate
                      ? 'bar-late'
                      : 'bar-pending';

                    return (
                      <div
                        key={it.id}
                        className={`cal-gantt-bar ${barColorClass}`}
                        onClick={() => onSelectItem(it)}
                        style={{ marginBottom: 8, height: '32px' }}
                      >
                        <div
                          className="cal-gantt-progress-fill"
                          style={{ width: `${it.progress}%` }}
                        />
                        <div className="cal-gantt-content">
                          {isMajor && <span className="cal-gantt-hito-badge">◆</span>}
                          <strong className="cal-gantt-code">{it.code}</strong>
                          <span className="cal-gantt-name">{it.name}</span>
                          <span className="cal-gantt-pct">{it.progress}%</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}

        {/* 3. SUB-VISTA: DÍA */}
        {calSubView === 'Día' && (
          <div className="cal-subview-dia">
            <div className="cal-dia-head-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  className="btn secondary"
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                  onClick={() => onSubViewChange('Mes')}
                >
                  ← Mes
                </button>
                <h3 style={{ margin: 0 }}>
                  {WEEK_DAY_LABELS[(new Date(calYear, calMonth, calDay).getDay() + 6) % 7]} {calDay} de {CAL_MONTH_NAMES[calMonth]}, {calYear}
                </h3>
              </div>
              <span className="cal-dia-tag">
                {dayViewItems.length} {dayViewItems.length === 1 ? 'actividad en fecha' : 'actividades en fecha'}
              </span>
            </div>
            <div className="cal-dia-schedule" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '12px 0' }}>
              {dayViewItems.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '13px', border: '1px dashed #cbd5e1', borderRadius: '8px' }}>
                  No hay actividades ni entregables programados para esta fecha.
                </div>
              ) : (
                dayViewItems.map((it) => {
                  const isMajor = it.kind === 'hito';
                  const isComplete = it.status === 'Completado' || it.status === 'Cumple';
                  const isProgress = it.status === 'En proceso' || it.status === 'En curso';
                  const isLate = it.status === 'Con retraso';
                  const barColorClass = isMajor
                    ? 'bar-major'
                    : isComplete
                    ? 'bar-complete'
                    : isProgress
                    ? 'bar-progress'
                    : isLate
                    ? 'bar-late'
                    : 'bar-pending';
                  return (
                    <div
                      key={it.id}
                      className={`cal-gantt-bar ${barColorClass}`}
                      onClick={() => onSelectItem(it)}
                      style={{ height: '32px' }}
                    >
                      <div className="cal-gantt-progress-fill" style={{ width: `${Math.min(100, Math.max(0, it.progress))}%` }} />
                      <div className="cal-gantt-content">
                        <strong className="cal-gantt-code">{it.code}</strong>
                        <span className="cal-gantt-name">{it.name}</span>
                        <span className="cal-gantt-pct">{it.progress}% · Fin: {formatDatePE(it.end)}</span>
                      </div>
                      {it.progress > 0 && (
                        <div
                          className="cal-gantt-content cal-gantt-content--fill"
                          aria-hidden="true"
                          style={{ clipPath: `inset(0 ${100 - Math.min(100, Math.max(0, it.progress))}% 0 0)` }}
                        >
                          <strong className="cal-gantt-code">{it.code}</strong>
                          <span className="cal-gantt-name">{it.name}</span>
                          <span className="cal-gantt-pct">{it.progress}% · Fin: {formatDatePE(it.end)}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Separador arrastrable para agrandar o disminuir la columna lateral */}
      <div
        className={`cal-sidebar-resizer${isResizingSidebar ? ' resizing' : ''}`}
        onMouseDown={startSidebarResize}
        onDoubleClick={() => {
          setSidebarWidth(DEFAULT_CAL_SIDEBAR_WIDTH);
          try { window.localStorage.setItem('qaway-cal-sidebar-w', String(DEFAULT_CAL_SIDEBAR_WIDTH)); } catch { /* noop */ }
        }}
        title="Arrastra para ajustar el ancho (doble clic para restablecer)"
      />

      {/* Barra Lateral Derecha Institucional: Mini-calendario, Próximos Entregables y Leyenda */}
      <aside className="cal-sidebar-clean" style={{ width: `${sidebarWidth}px` }}>
        {/* Sección: Mini-calendario mensual sincronizado con el lienzo principal */}
        <div className="cal-sidebar-section cal-minical">
          <div className="cal-minical-head">
            <button type="button" className="cal-minical-nav" onClick={onNavPrev} title="Mes anterior">
              <ChevronLeft size={14} />
            </button>
            <span className="cal-minical-title">
              {CAL_MONTH_NAMES[calMonth]} {calYear}
            </span>
            <button type="button" className="cal-minical-nav" onClick={onNavNext} title="Mes siguiente">
              <ChevronRight size={14} />
            </button>
          </div>
          <div className="cal-minical-grid">
            {MINI_WEEKDAYS.map((w) => (
              <span key={w} className="cal-minical-wd">{w}</span>
            ))}
            {miniCalCells.map((c) => {
              const isSelected = c.iso === selectedIso;
              return (
                <span
                  key={c.iso}
                  className={`cal-minical-day${c.isCurrentMonth ? '' : ' outside'}${c.iso === todayIso ? ' today' : ''}${isSelected ? ' selected' : ''}${deliverableDays.has(c.iso) ? ' has-event' : ''}`}
                  title={deliverableDays.has(c.iso) ? 'Entregable programado · Clic para marcar, doble clic para ver solo este día' : 'Clic para marcar, doble clic para ver solo este día'}
                  onClick={(e) => {
                    e.stopPropagation();
                    const [yy, mm, dd] = c.iso.split('-').map(Number);
                    if (yy && mm && dd) onSelectCalDate?.(yy, mm - 1, dd, false);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    const [yy, mm, dd] = c.iso.split('-').map(Number);
                    if (yy && mm && dd) onSelectCalDate?.(yy, mm - 1, dd, true);
                  }}
                >
                  {c.dayNumber}
                </span>
              );
            })}
          </div>
        </div>

        {/* Sección: Próximos Entregables Dinámicos */}
        <div className="cal-sidebar-section cal-upcoming-section">
          <div className="cal-sidebar-head">
            <h3 className="cal-sidebar-title">Próximos entregables</h3>
            <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>
              {upcomingDeliverables.length} pendientes
            </span>
          </div>

          <div className="cal-upcoming-stack">
            {upcomingDeliverables.map((ev) => (
              <div
                key={ev.id}
                className="cal-upcoming-card-row"
                onClick={() => onSelectItem(ev.rawItem)}
              >
                {/* Badge de fecha a la izquierda: día + mes */}
                <div className="cal-clean-date-badge">
                  <span className="badge-day-number">{ev.day}</span>
                  <span className="badge-month-text">{ev.month}</span>
                </div>

                {/* Info central */}
                <div className="cal-upcoming-center-info">
                  <div className="cal-upcoming-main-title">
                    <span
                      className={`cal-status-pill-mini ${
                        ev.status === 'Completado' || ev.status === 'Cumple'
                          ? 'pill-complete'
                          : ev.status === 'En proceso' || ev.status === 'En curso'
                          ? 'pill-progress'
                          : ev.status === 'Con retraso'
                          ? 'pill-late'
                          : 'pill-pending'
                      }`}
                    >
                      {ev.status}
                    </span>
                    <span className="upcoming-title-text" title={ev.title}>{ev.title}</span>
                  </div>

                  <div className="cal-upcoming-cat-line">
                    <FileText size={11} className="cat-icon-sub" />
                    <span>{ev.code} · {ev.kind === 'hito' ? 'Componente' : 'Paquete de Trabajo'}</span>
                  </div>

                  {/* Barra de progreso estilo Gantt */}
                  <div className="cal-upcoming-progress-row">
                    <div className="cal-mini-track">
                      <div
                        className={`cal-mini-fill ${
                          ev.status === 'Completado'
                            ? 'fill-complete'
                            : ev.status === 'En proceso'
                            ? 'fill-progress'
                            : 'fill-pending'
                        }`}
                        style={{ width: `${ev.progress}%` }}
                      />
                    </div>
                    <span className="cal-mini-pct">{ev.progress}%</span>
                  </div>
                </div>

                {/* Avatar iniciales + tres puntos */}
                <div className="cal-upcoming-right-actions">
                  <div
                    className="cal-user-avatar-circle"
                    style={{ backgroundColor: ev.avatarBg, color: ev.avatarColor }}
                    title={ev.gestor}
                  >
                    {ev.initials}
                  </div>
                  <button
                    type="button"
                    className="cal-more-dots-btn"
                    title="Ver detalle"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectItem(ev.rawItem);
                    }}
                  >
                    <MoreHorizontal size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sección: Leyenda Oficial compacta (sin título para dar más espacio a Próximos entregables) */}
        <div className="cal-sidebar-section cal-legend-section">
          <div className="cal-clean-legend-grid">
            <div className="cal-legend-row" title="Paquete de trabajo en ejecución activa">
              <span className="cal-legend-box box-progress" />
              <span>En proceso</span>
            </div>
            <div className="cal-legend-row" title="Paquete de trabajo completado al 100%">
              <span className="cal-legend-box box-complete" />
              <span>Completado</span>
            </div>
            <div className="cal-legend-row" title="Paquete de trabajo con retraso respecto a línea base">
              <span className="cal-legend-box box-late" style={{ background: '#ef4444' }} />
              <span>Con retraso</span>
            </div>
            <div className="cal-legend-row" title="Paquete de trabajo pendiente de inicio">
              <span className="cal-legend-box box-pending" />
              <span>Pendiente</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
