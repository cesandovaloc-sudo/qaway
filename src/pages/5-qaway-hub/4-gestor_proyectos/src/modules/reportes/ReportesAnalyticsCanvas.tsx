// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  FileText,
  ListChecks,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ColumnHeader,
  TableEngineStatus,
  useTableEngine,
  type ColumnDef,
} from '../../shared/table-engine';
import { usePerfilGp } from '../../services/gpPermisosService';
import type { GanttItemData } from '../../services/gestorCronogramaService';
import '../../shared/reportesAnalytics.css';

type Sub = {
  id: string;
  name: string;
  dates: string;
  progress: number;
  status: 'Cumple' | 'En proceso' | 'Pendiente';
  children?: Sub[];
};

type Milestone = {
  id: string;
  name: string;
  description: string;
  dates: string;
  progress: number;
  status: 'Cumple' | 'En proceso' | 'Pendiente';
  presentation: string;
  children: Sub[];
};

const colorFor = (s: string) =>
  s === 'Cumple' ? 'green' : s === 'En proceso' ? 'amber' : 'slate';

const REPORTES_STATUS = [
  { value: 'Cumple', label: 'Cumple', color: '#10b981' },
  { value: 'En proceso', label: 'En proceso', color: '#f59e0b' },
  { value: 'Pendiente', label: 'Pendiente', color: '#94a3b8' },
];

const REPORTES_COLUMNS: ColumnDef<Milestone>[] = [
  { id: 'name', label: 'Hito / Subproceso', type: 'text', accessor: (m) => `${m.id} ${m.name} ${m.description}` },
  { id: 'dates', label: 'Periodo', type: 'text', accessor: (m) => m.dates },
  { id: 'progress', label: 'Avance', type: 'percent', accessor: (m) => m.progress },
  { id: 'status', label: 'Estado', type: 'processState', accessor: (m) => m.status, options: REPORTES_STATUS },
  { id: 'presentation', label: 'Formato de reporte', type: 'select', accessor: (m) => m.presentation },
];

export interface ReportHeaderSelectorConfig {
  options: Array<{ id: string; name: string; isChild?: boolean }>;
  activeId: string;
  onChange: (id: string, name: string) => void;
}

export interface ReportSaveState {
  pendingCount: number;
  isSaving: boolean;
  onSave: () => Promise<void>;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

export default function ReportesAnalyticsCanvas({
  notify,
  items = [],
  selectedRegions = [],
  onRegisterPrintAction,
  onRegisterSaveState,
}: {
  notify?: (m: string) => void;
  items?: GanttItemData[];
  selectedRegions?: string[];
  onRegisterPrintAction?: (fn: (() => void) | null) => void;
  onRegisterSaveState?: (state: ReportSaveState | null) => void;
}) {
  const { cargando: cargandoPerfilGp } = usePerfilGp();
  const milestones = useMemo<Milestone[]>(() => {
    const toStatus = (status: string): Sub['status'] =>
      status === 'Completado' || status === 'Cumple'
        ? 'Cumple'
        : status === 'En proceso'
          ? 'En proceso'
          : 'Pendiente';
    const periodo = (start: string, end: string) =>
      [start, end].filter(Boolean).join(' – ');
    const roots = items.filter((it) => !it.parentId);
    return roots.map((it) => ({
      id: it.code || it.id,
      name: it.name,
      description: it.description || it.deliverable || '',
      dates: periodo(it.start, it.end),
      progress: Number(it.progress) || 0,
      status: toStatus(it.status),
      presentation: it.reportType || 'Matriz de entregables',
      children: items
        .filter((child) => child.parentId === it.id)
        .map((child) => ({
          id: child.code || child.id,
          name: child.name,
          dates: periodo(child.start, child.end),
          progress: Number(child.progress) || 0,
          status: toStatus(child.status),
        })),
    }));
  }, [items]);
  const hitosConDatos = milestones.length;
  const cumplidos = milestones.filter((m) => m.status === 'Cumple').length;
  const enProceso = milestones.filter((m) => m.status === 'En proceso').length;
  const pendientes = milestones.filter((m) => m.status === 'Pendiente').length;
  const avancePorHito = milestones.map((m) => ({ id: m.id, name: m.name, v: m.progress }));
  const pctDe = (n: number) => (hitosConDatos > 0 ? Math.round((n / hitosConDatos) * 100) : 0);
  const tendencia = useMemo(() => {
    const orden = [...milestones].sort((a, b) => (a.dates || '').localeCompare(b.dates || ''));
    let acumulado = 0;
    return orden.map((m, i) => {
      acumulado += m.progress;
      return { date: m.dates || m.id, v: Math.round(acumulado / (i + 1)) };
    });
  }, [milestones]);
  const [expanded, setExpanded] = useState<string[]>([]);

  const engine = useTableEngine<Milestone>({
    tableId: 'reportes-2-hitos',
    columns: REPORTES_COLUMNS,
    rows: milestones,
  });

  const filteredMilestones = useMemo(
    () => engine.apply(milestones),
    [engine.apply, milestones]
  );

  const toggleExpand = (id: string) => {
    setExpanded((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (cargandoPerfilGp) {
    return (
      <div className="rep-analytics-canvas" style={{ padding: '70px 24px', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
        Cargando reportes...
      </div>
    );
  }

  return (
    <div className="rep-analytics-canvas">
      {/* Paneles de Gráficos Analíticos Superiores */}
      <div className="charts">
        {/* 1. Avance regional por hito */}
        <section className="panel">
          <div className="panel-head">
            <h2>Avance regional por hito</h2>
            <p>Porcentaje de avance registrado por hito del proyecto.</p>
          </div>
          <div className="bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={avancePorHito}
                margin={{ top: 14, right: 8, bottom: 0, left: -18 }}
              >
                <CartesianGrid stroke="#e2e8f0" vertical={false} strokeDasharray="3 4" />
                <XAxis dataKey="id" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Cumplimiento']}
                  cursor={{ fill: 'rgba(37, 99, 235, 0.08)', radius: 4 }}
                  contentStyle={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', boxShadow: '0 4px 14px rgba(15,23,42,0.08)' }}
                />
                <Bar
                  dataKey="v"
                  radius={[5, 5, 0, 0]}
                  fill="#2563eb"
                  isAnimationActive={true}
                  animationBegin={150}
                  animationDuration={1000}
                  animationEasing="ease-out"
                  activeBar={{ fill: '#1d4ed8', stroke: '#1e40af', strokeWidth: 1.5 }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Estado de los hitos (Donut) */}
        <section className="panel">
          <div className="panel-head">
            <h2>Estado de los hitos</h2>
            <p>Distribución porcentual actual.</p>
          </div>
          <div className="donut-row">
            <div className="donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    formatter={(v: any, name: any) => [`${v} hitos (${pctDe(Number(v))}%)`, name]}
                    contentStyle={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', boxShadow: '0 4px 14px rgba(15,23,42,0.08)' }}
                  />
                  <Pie
                    data={
                      hitosConDatos > 0
                        ? [
                            { name: 'Cumplidos', value: cumplidos },
                            { name: 'En proceso', value: enProceso },
                            { name: 'Pendientes', value: pendientes },
                          ]
                        : [{ name: 'Sin hitos', value: 1 }]
                    }
                    innerRadius={42}
                    outerRadius={65}
                    paddingAngle={hitosConDatos > 0 ? 3 : 0}
                    dataKey="value"
                    isAnimationActive={true}
                    animationBegin={200}
                    animationDuration={1100}
                    animationEasing="ease-out"
                  >
                    {hitosConDatos > 0 ? (
                      <>
                        <Cell fill="#10b981" />
                        <Cell fill="#f59e0b" />
                        <Cell fill="#ef4444" />
                      </>
                    ) : (
                      <Cell fill="#e2e8f0" />
                    )}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                <b style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{String(hitosConDatos).padStart(2, '0')}</b>
                <small style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>hitos</small>
              </div>
            </div>
            <div className="donut-legend">
              <div className="legend-row">
                <span className="legend-dot green" />
                <span>Cumplidos</span>
                <b>{`${cumplidos} (${pctDe(cumplidos)}%)`}</b>
              </div>
              <div className="legend-row">
                <span className="legend-dot amber" />
                <span>En proceso</span>
                <b>{`${enProceso} (${pctDe(enProceso)}%)`}</b>
              </div>
              <div className="legend-row">
                <span className="legend-dot red" />
                <span>Pendientes</span>
                <b>{`${pendientes} (${pctDe(pendientes)}%)`}</b>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Evolución del avance regional (LineChart) */}
        <section className="panel">
          <div className="panel-head">
            <h2>Evolución del avance regional</h2>
            <p>Curva de cumplimiento acumulado.</p>
          </div>
          <div className="line-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tendencia} margin={{ top: 14, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v}%`, 'Avance']}
                  cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '3 3' }}
                  contentStyle={{ background: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px', boxShadow: '0 4px 14px rgba(15,23,42,0.08)' }}
                />
                <Line
                  dataKey="v"
                  name="Avance"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2563eb' }}
                  isAnimationActive={true}
                  animationBegin={250}
                  animationDuration={1100}
                  animationEasing="ease-out"
                  activeDot={{ r: 6.5, stroke: '#2563eb', strokeWidth: 2.5, fill: '#ffffff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Tabla Principal Jerárquica de Hitos y Subprocesos Reportables */}
      <div className="cronograma-lista-table">
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', background: '#f8fafc' }}>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: 0 }}>Hitos y Subprocesos Reportables</h2>
            <p style={{ fontSize: '12.5px', color: '#64748b', margin: '2px 0 0' }}>
              Estructura WBS desglosada. Haz clic en "Abrir reporte" para consultar el cumplimiento y evidencias por sede.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setExpanded(expanded.length > 0 ? [] : milestones.map((m) => m.id))}
              style={{ padding: '6px 12px', fontSize: '12px' }}
            >
              {expanded.length > 0 ? 'Colapsar todo' : 'Expandir todo'}
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <TableEngineStatus engine={engine} />
          <table>
            <thead>
              <tr>
                <th style={{ paddingLeft: '24px' }}>
                  <ColumnHeader engine={engine} columnId="name" label="Hito / Subproceso" />
                </th>
                <th><ColumnHeader engine={engine} columnId="dates" label="Periodo" /></th>
                <th><ColumnHeader engine={engine} columnId="progress" label="Avance" /></th>
                <th><ColumnHeader engine={engine} columnId="status" label="Estado" /></th>
                <th><ColumnHeader engine={engine} columnId="presentation" label="Formato de Reporte" /></th>
                <th style={{ width: '130px', textAlign: 'right', paddingRight: '20px' }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredMilestones.map((m) => (
                <React.Fragment key={m.id}>
                  <tr className="root-row">
                    <td style={{ paddingLeft: '20px' }}>
                      <div className="name-cell">
                        {m.children && m.children.length > 0 ? (
                          <button
                            type="button"
                            className="expand-btn"
                            onClick={() => toggleExpand(m.id)}
                            title={expanded.includes(m.id) ? 'Colapsar subprocesos' : 'Expandir subprocesos'}
                          >
                            {expanded.includes(m.id) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        ) : (
                          <span className="expand-btn" style={{ visibility: 'hidden' }} />
                        )}
                        <button
                          type="button"
                          className="name-button"
                        >
                          <span className={`row-icon ${colorFor(m.status)}`}>
                            <FileText size={16} />
                          </span>
                          <div>
                            <b>{m.id} · {m.name}</b>
                            <small>{m.description}</small>
                          </div>
                        </button>
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '13px', color: '#475569' }}>{m.dates}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ flex: 1, minWidth: '70px', height: '6px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <i
                            style={{
                              display: 'block',
                              height: '100%',
                              borderRadius: '999px',
                              width: `${m.progress}%`,
                              background: m.status === 'Cumple' ? '#10b981' : m.status === 'En proceso' ? '#f59e0b' : '#94a3b8',
                            }}
                          />
                        </div>
                        <b style={{ fontSize: '12.5px', color: '#0f172a', minWidth: '36px' }}>{m.progress}%</b>
                      </div>
                    </td>
                    <td>
                      <span className={`status ${colorFor(m.status)}`}>{m.status}</span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', background: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', color: '#334155', fontWeight: 500 }}>
                        <BarChart3 size={13} color="#2563eb" /> {m.presentation}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                      <button
                        type="button"
                        className="btn secondary"
                        style={{ padding: '5px 10px', fontSize: '12px', gap: '4px' }}
                        onClick={() => handleOpenReport(m)}
                      >
                        <span>Abrir reporte</span>
                        <ChevronRight size={12} />
                      </button>
                    </td>
                  </tr>

                  {expanded.includes(m.id) &&
                    m.children.map((sub) => (
                      <tr className="child-row" key={sub.id} style={{ background: '#fcfdfd' }}>
                        <td style={{ paddingLeft: '56px' }}>
                          <div className="name-cell">
                            <span className="row-icon child"><ListChecks size={13} /></span>
                            <div>
                              <b style={{ fontSize: '13px', color: '#334155' }}>{sub.id} · {sub.name}</b>
                            </div>
                          </div>
                        </td>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '12.5px', color: '#64748b' }}>{sub.dates}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, minWidth: '70px', height: '5px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                              <i
                                style={{
                                  display: 'block',
                                  height: '100%',
                                  borderRadius: '999px',
                                  width: `${sub.progress}%`,
                                  background: sub.status === 'Cumple' ? '#10b981' : sub.status === 'En proceso' ? '#f59e0b' : '#94a3b8',
                                }}
                              />
                            </div>
                            <b style={{ fontSize: '12px', color: '#475569', minWidth: '36px' }}>{sub.progress}%</b>
                          </div>
                        </td>
                        <td>
                          <span className={`status ${colorFor(sub.status)}`} style={{ fontSize: '11px', padding: '2px 8px' }}>{sub.status}</span>
                        </td>
                        <td>
                          <small style={{ color: '#94a3b8', fontSize: '11.5px' }}>Subproceso operativo</small>
                        </td>
                        <td style={{ textAlign: 'right', paddingRight: '20px' }}>
                          <button
                            type="button"
                            className="btn secondary"
                            style={{ padding: '5px 10px', fontSize: '12px', gap: '4px' }}
                            onClick={() => handleOpenReport(sub)}
                          >
                            <span>Abrir reporte</span>
                            <ChevronRight size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
