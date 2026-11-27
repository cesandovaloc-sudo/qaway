import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileImage,
  Printer,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import {
  exportAgendaCortePdf,
  exportAgendaCortePng,
} from '../../cronograma/agendaCorteService';
import type { TerritoryStatus, UgelMonitoringV2Row } from './territoryMonitoringService';

interface ReporteAvanceUgelModalProps {
  open: boolean;
  onClose: () => void;
  regionName: string;
  hitoCode: string;
  hitoTitle: string;
  ugels: UgelMonitoringV2Row[];
  computeStatus: (u: UgelMonitoringV2Row) => TerritoryStatus;
  onNotify?: (text: string) => void;
}

function shortUgelLabel(name: string): string {
  const clean = name.replace(/^UGEL\s+/i, '').trim();
  if (clean.length <= 10) return clean;
  if (clean.toLowerCase().includes('mantaro')) return 'Río Ene';
  return `${clean.slice(0, 8)}...`;
}

function StatusCircle({ status }: { status: TerritoryStatus }) {
  const bg =
    status === 'completado'
      ? '#16a34a'
      : status === 'en_proceso'
      ? '#f59e0b'
      : '#ef4444';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 24,
        height: 24,
        borderRadius: '999px',
        background: bg,
        color: '#ffffff',
      }}
    >
      {status === 'completado' ? (
        <Check size={13} strokeWidth={3} />
      ) : status === 'en_proceso' ? (
        <Clock size={12} strokeWidth={2.6} />
      ) : (
        <X size={13} strokeWidth={3} />
      )}
    </span>
  );
}

export const ReporteAvanceUgelModal: React.FC<ReporteAvanceUgelModalProps> = ({
  open,
  onClose,
  regionName,
  hitoCode,
  hitoTitle,
  ugels,
  computeStatus,
  onNotify,
}) => {
  const [subtitulo, setSubtitulo] = useState('DISTRIBUCIÓN DE MATERIALES EDUCATIVOS – DOTACIÓN 2026');
  const [marcoTexto, setMarcoTexto] = useState('OFICIO_MULTIPLE-00032-2026-MINEDU-VMGP-DIGERE');
  const [hitoTexto, setHitoTexto] = useState(`${hitoCode}. ${hitoTitle.toUpperCase()}`);
  const [periodoTexto, setPeriodoTexto] = useState(() => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const hours = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = String(hours % 12 || 12).padStart(2, '0');
    return `Corte ${dd}/${mm}/${yyyy} _Hora: ${h12}:${mins} ${ampm}`;
  });
  const [showEditor, setShowEditor] = useState(false);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [logoDataUrl, setLogoDataUrl] = useState<string>(() => {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('qaway-agenda-corte-v2:')) {
          const raw = localStorage.getItem(k);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.logoDataUrl) return parsed.logoDataUrl;
          }
        }
      }
    } catch {
      /* ignore */
    }
    return loadAgendaCorteConfig('default', 'p1').logoDataUrl || '';
  });

  const slideRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setHitoTexto(`${hitoCode}. ${hitoTitle.toUpperCase()}`);
  }, [open, hitoCode, hitoTitle]);

  const metrics = useMemo(() => {
    const total = ugels.length;
    let completados = 0;
    let enProceso = 0;
    let pendientes = 0;
    let etapa1Ok = 0;
    let etapa2Ok = 0;
    let ambosOk = 0;
    let soloEtapa1 = 0;
    let soloEtapa2 = 0;
    let ninguno = 0;

    for (const u of ugels) {
      const st = computeStatus(u);
      if (st === 'completado') completados++;
      else if (st === 'en_proceso') enProceso++;
      else pendientes++;

      const e1 = u.phase1Files >= (u.phase1Total || 1) && u.phase1Files > 0;
      const e2 = u.driveStatus === 'completado';
      if (e1) etapa1Ok++;
      if (e2) etapa2Ok++;
      if (e1 && e2) ambosOk++;
      else if (e1) soloEtapa1++;
      else if (e2) soloEtapa2++;
      else ninguno++;
    }

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return {
      total,
      completados,
      enProceso,
      pendientes,
      etapa1Ok,
      etapa2Ok,
      ambosOk,
      soloEtapa1,
      soloEtapa2,
      ninguno,
      pctCompletados: pct(completados),
      pctEnProceso: pct(enProceso),
      pctPendientes: pct(pendientes),
      pctAmbos: pct(ambosOk),
      pctSolo1: pct(soloEtapa1),
      pctSolo2: pct(soloEtapa2),
      pctNinguno: pct(ninguno),
    };
  }, [ugels, computeStatus]);

  if (!open) return null;

  const baseFileName = `Avance_UGEL_${regionName.replace(/\s+/g, '_')}_Hito_${hitoCode.replace(/[^a-zA-Z0-9._-]/g, '_')}`;

  const handleExportPdf = async () => {
    if (!slideRef.current) return;
    setExporting('pdf');
    try {
      await exportAgendaCortePdf([slideRef.current], baseFileName);
      onNotify?.('Reporte PDF (16:9) generado correctamente.');
    } catch (err) {
      console.error('[ReporteAvanceUgelModal] Error PDF:', err);
      onNotify?.('No se pudo exportar el PDF.');
    } finally {
      setExporting(null);
    }
  };

  const handleExportPng = async () => {
    if (!slideRef.current) return;
    setExporting('png');
    try {
      await exportAgendaCortePng(slideRef.current, baseFileName);
      onNotify?.('Imagen PNG descargada.');
    } catch (err) {
      console.error('[ReporteAvanceUgelModal] Error PNG:', err);
      onNotify?.('No se pudo descargar el PNG.');
    } finally {
      setExporting(null);
    }
  };

  // Donut SVG math (circumference for r=28 is ~175.93)
  const R = 28;
  const C = 2 * Math.PI * R;
  const totalSafe = metrics.total || 1;
  const lenComp = (metrics.completados / totalSafe) * C;
  const lenProc = (metrics.enProceso / totalSafe) * C;
  const lenPend = (metrics.pendientes / totalSafe) * C;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99998,
        background: 'rgba(15, 23, 42, 0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: 'min(1220px, 96vw)',
          maxHeight: '94vh',
          background: '#f8fafc',
          borderRadius: 16,
          border: '1px solid #cbd5e1',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.28)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Cabecera del Modal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 20px',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>
              Emitir Reporte de Avance por UGEL · Región {regionName}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
              Diseño oficial 16:9 listo para imprimir o descargar en PDF / PNG con datos en tiempo real.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setShowEditor((v) => !v)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                background: showEditor ? '#eff6ff' : '#ffffff',
                color: showEditor ? '#1d4ed8' : '#334155',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <SlidersHorizontal size={14} />
              <span>Editar Textos</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                color: '#475569',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Editor rápido de cabecera */}
        {showEditor && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 10,
              padding: '12px 20px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Subtítulo
              <input
                type="text"
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Marco (Oficio)
              <input
                type="text"
                value={marcoTexto}
                onChange={(e) => setMarcoTexto(e.target.value)}
                style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Hito
              <input
                type="text"
                value={hitoTexto}
                onChange={(e) => setHitoTexto(e.target.value)}
                style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Periodo / Corte
              <input
                type="text"
                value={periodoTexto}
                onChange={(e) => setPeriodoTexto(e.target.value)}
                style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
          </div>
        )}

        {/* Área de Lámina 16:9 */}
        <div style={{ flex: 1, overflow: 'auto', padding: 18, display: 'flex', justifyContent: 'center' }}>
          <div
            ref={slideRef}
            style={{
              width: 1120,
              height: 630,
              flexShrink: 0,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
              padding: '20px 30px 18px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              position: 'relative',
              boxSizing: 'border-box',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            }}
          >
            {/* Acentos rojos laterales institucionales */}
            <div style={{ position: 'absolute', left: 0, top: 14, width: 10, height: 52, background: '#e11d48', borderRadius: '0 4px 4px 0' }} />
            <div style={{ position: 'absolute', left: 0, bottom: 0, width: 420, height: 8, background: '#e11d48', borderRadius: '0 6px 0 0' }} />

            {/* 1. Cabecera institucional */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {/* Bloque logo Perú / MINEDU */}
                <div style={{ display: 'flex', alignItems: 'center', height: 42, borderRadius: 2, overflow: 'hidden', flexShrink: 0 }}>
                  <div style={{ background: '#dc2626', color: '#ffffff', padding: '0 10px', height: '100%', display: 'flex', alignItems: 'center', fontWeight: 900, fontSize: 13, letterSpacing: '0.04em' }}>
                    PERÚ
                  </div>
                  <div style={{ background: '#4b5563', color: '#ffffff', padding: '0 12px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', fontSize: 10.5, lineHeight: 1.15, fontWeight: 600 }}>
                    <span>Ministerio</span>
                    <span>de Educación</span>
                  </div>
                </div>

                {/* Separador rojo */}
                <div style={{ width: 2.5, height: 40, background: '#e11d48', borderRadius: 2 }} />

                {/* Título y subtítulo */}
                <div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#0358a8', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    ESTADO DE AVANCE POR UGEL - REGIÓN {regionName.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', marginTop: 2, letterSpacing: '0.01em' }}>
                    {subtitulo}
                  </div>
                </div>
              </div>

              {/* 2. Tres cajas de Marco / Hito / Periodo */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '7px 12px' }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#e2e8f0', color: '#334155', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Marco:</div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {marcoTexto}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '7px 12px' }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#e2e8f0', color: '#334155', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Hito:</div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {hitoTexto}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '7px 12px' }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#fee2e2', color: '#991b1b', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Periodo:</div>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {periodoTexto}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Tabla Matriz Horizontal (Etapa x UGELs) */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#ffffff' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ background: '#142d54', color: '#ffffff', textAlign: 'left', padding: '9px 12px', fontSize: 11.5, fontWeight: 800, width: 148 }}>
                      Etapa
                    </th>
                    {ugels.map((u) => (
                      <th
                        key={u.id}
                        style={{
                          background: '#f1f5f9',
                          color: '#0f172a',
                          textAlign: 'center',
                          padding: '9px 3px',
                          fontSize: 10,
                          fontWeight: 800,
                          borderLeft: '1px solid #ffffff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                        title={u.name}
                      >
                        {shortUgelLabel(u.name)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {/* Fila 1 */}
                  <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ background: '#f8fafc', padding: '9px 10px', borderRight: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 24, height: 24, borderRadius: '999px', background: '#0358a8', color: '#ffffff', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 900, flexShrink: 0 }}>
                          1
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>Oficio Múltiple</div>
                          <div style={{ fontSize: 9, fontWeight: 600, color: '#64748b', lineHeight: 1.15 }}>A directores de II.EE.</div>
                        </div>
                      </div>
                    </td>
                    {ugels.map((u) => {
                      const e1Status: TerritoryStatus =
                        u.phase1Files >= (u.phase1Total || 1) && u.phase1Files > 0
                          ? 'completado'
                          : u.phase1Files > 0
                          ? 'en_proceso'
                          : 'pendiente';
                      return (
                        <td key={`f1-${u.id}`} style={{ textAlign: 'center', padding: '8px 2px', borderLeft: '1px solid #f1f5f9' }}>
                          <StatusCircle status={e1Status} />
                        </td>
                      );
                    })}
                  </tr>

                  {/* Fila 2 */}
                  <tr style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ background: '#f8fafc', padding: '9px 10px', borderRight: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 24, height: 24, borderRadius: '999px', background: '#0358a8', color: '#ffffff', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 900, flexShrink: 0 }}>
                          2
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>Sustento Difusión</div>
                          <div style={{ fontSize: 9, fontWeight: 600, color: '#64748b', lineHeight: 1.15 }}>Redes / WhatsApp / Web</div>
                        </div>
                      </div>
                    </td>
                    {ugels.map((u) => (
                      <td key={`f2-${u.id}`} style={{ textAlign: 'center', padding: '8px 2px', borderLeft: '1px solid #f1f5f9' }}>
                        <StatusCircle status={u.driveStatus} />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 4. Cuatro tarjetas KPI */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: 8, background: '#e0e7ff', color: '#3730a3', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Building2 size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#475569', letterSpacing: '0.03em' }}>TOTAL DE UGEL</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.total}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#64748b' }}>Región {regionName}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#16a34a', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <CheckCircle2 size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#166534', letterSpacing: '0.03em' }}>UGEL QUE COMPLETAN LAS 2 ETAPAS</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.completados}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#166534' }}>{metrics.pctCompletados}% del total</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#f59e0b', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Clock size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#92400e', letterSpacing: '0.03em' }}>UGEL EN PROCESO (1 DE 2)</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.enProceso}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#92400e' }}>{metrics.pctEnProceso}% del total</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#dc2626', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <XCircle size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#991b1b', letterSpacing: '0.03em' }}>UGEL PENDIENTES (0 DE 2)</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.pendientes}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#991b1b' }}>{metrics.pctPendientes}% del total</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5. Tres tarjetas analíticas inferiores */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.15fr', gap: 12 }}>
              {/* Card 1: Avance de 2 Criterios por UGEL */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>Avance de 2 Criterios por UGEL</div>
                    <div style={{ fontSize: 9.5, color: '#64748b' }}>Distribución de las {metrics.total} UGEL en Oficio y Sustento Drive</div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#1d4ed8', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    2 Criterios Hito {hitoCode}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: '10px 0' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '68px 1fr 34px', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: 9.5, lineHeight: 1.15 }}>
                      <strong style={{ color: '#0f172a', display: 'block' }}>Oficio M.</strong>
                      <span style={{ color: '#64748b' }}>Etapa 1</span>
                    </div>
                    <div style={{ height: 22, background: '#fee2e2', borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
                      <div style={{ width: `${Math.round((metrics.etapa1Ok / totalSafe) * 100)}%`, height: '100%', background: '#10b981', color: '#ffffff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {metrics.etapa1Ok > 0 ? metrics.etapa1Ok : ''}
                      </div>
                    </div>
                    <div style={{ fontSize: 9.5, textAlign: 'right', color: '#475569', fontWeight: 700 }}>{metrics.etapa1Ok}/{metrics.total}</div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '68px 1fr 34px', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontSize: 9.5, lineHeight: 1.15 }}>
                      <strong style={{ color: '#0f172a', display: 'block' }}>Sustento</strong>
                      <span style={{ color: '#64748b' }}>Difusión Drive</span>
                    </div>
                    <div style={{ height: 22, background: '#fee2e2', borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
                      <div style={{ width: `${Math.round((metrics.etapa2Ok / totalSafe) * 100)}%`, height: '100%', background: '#10b981', color: '#ffffff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {metrics.etapa2Ok > 0 ? metrics.etapa2Ok : ''}
                      </div>
                    </div>
                    <div style={{ fontSize: 9.5, textAlign: 'right', color: '#475569', fontWeight: 700 }}>{metrics.etapa2Ok}/{metrics.total}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, fontSize: 9.5, color: '#475569' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '999px', background: '#10b981' }} /> Completado
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '999px', background: '#ef4444' }} /> Pendiente
                  </span>
                </div>
              </div>

              {/* Card 2: Consolidado Global */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>Consolidado Global Hito {hitoCode}</div>
                    <div style={{ fontSize: 9.5, color: '#64748b' }}>Cumplimiento regional integrado de las {metrics.total} UGEL</div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    Hito {hitoCode}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, margin: '8px 0' }}>
                  <svg width="82" height="82" viewBox="0 0 76 76">
                    <circle cx="38" cy="38" r={R} fill="none" stroke="#e2e8f0" strokeWidth="10" />
                    <circle
                      cx="38"
                      cy="38"
                      r={R}
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="10"
                      strokeDasharray={`${lenComp} ${C}`}
                      strokeDashoffset={0}
                      transform="rotate(-90 38 38)"
                    />
                    <circle
                      cx="38"
                      cy="38"
                      r={R}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="10"
                      strokeDasharray={`${lenProc} ${C}`}
                      strokeDashoffset={-lenComp}
                      transform="rotate(-90 38 38)"
                    />
                    <circle
                      cx="38"
                      cy="38"
                      r={R}
                      fill="none"
                      stroke="#e11d48"
                      strokeWidth="10"
                      strokeDasharray={`${lenPend} ${C}`}
                      strokeDashoffset={-(lenComp + lenProc)}
                      transform="rotate(-90 38 38)"
                    />
                    <text x="38" y="37" textAnchor="middle" fontSize="14" fontWeight="900" fill="#0f172a">
                      {metrics.total}
                    </text>
                    <text x="38" y="48" textAnchor="middle" fontSize="8" fontWeight="700" fill="#64748b">
                      UGEL
                    </text>
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '999px', background: '#16a34a' }} />
                      <strong style={{ color: '#0f172a' }}>Completado ({metrics.completados})</strong>
                      <span style={{ color: '#64748b' }}>· {metrics.pctCompletados}%</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '999px', background: '#f59e0b' }} />
                      <strong style={{ color: '#0f172a' }}>En proceso ({metrics.enProceso})</strong>
                      <span style={{ color: '#64748b' }}>· {metrics.pctEnProceso}%</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '999px', background: '#e11d48' }} />
                      <strong style={{ color: '#0f172a' }}>Pendiente ({metrics.pendientes})</strong>
                      <span style={{ color: '#64748b' }}>· {metrics.pctPendientes}%</span>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: 'center', fontSize: 9.5, color: '#64748b' }}>
                  Resumen porcentual de cumplimiento
                </div>
              </div>

              {/* Card 3: Brecha y Diagnóstico Operativo */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>Brecha y Diagnóstico Operativo</div>
                    <div style={{ fontSize: 9.5, color: '#64748b' }}>Estado combinado de los 2 criterios exigidos</div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    Diagnóstico · {hitoCode}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '8px 0' }}>
                  {[
                    { label: 'Ambos Requisitos OK', tag: 'Completado', tagBg: '#dcfce7', tagFg: '#166534', barColor: '#16a34a', count: metrics.ambosOk, pct: metrics.pctAmbos },
                    { label: 'Solo Oficio Múltiple', tag: 'En proceso', tagBg: '#fef3c7', tagFg: '#92400e', barColor: '#f59e0b', count: metrics.soloEtapa1, pct: metrics.pctSolo1 },
                    { label: 'Solo Difusión Acreditada', tag: 'En proceso', tagBg: '#e0f2fe', tagFg: '#0369a1', barColor: '#0284c7', count: metrics.soloEtapa2, pct: metrics.pctSolo2 },
                    { label: 'Sin Evidencias Registradas', tag: 'Pendiente', tagBg: '#fee2e2', tagFg: '#991b1b', barColor: '#e11d48', count: metrics.ninguno, pct: metrics.pctNinguno },
                  ].map((item) => (
                    <div key={item.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 9.5, marginBottom: 2 }}>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.label}{' '}
                          <span style={{ background: item.tagBg, color: item.tagFg, padding: '1px 5px', borderRadius: 4, fontSize: 8.5, fontWeight: 700 }}>
                            {item.tag}
                          </span>
                        </span>
                        <span style={{ fontWeight: 700, color: '#334155' }}>
                          {item.count} / {metrics.total} ({item.pct}%)
                        </span>
                      </div>
                      <div style={{ height: 5, background: '#f1f5f9', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${item.pct}%`, height: '100%', background: item.barColor, borderRadius: 999 }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: 4 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertCircle size={11} /> Cuello de Botella Operativo
                  </span>
                  <strong style={{ color: '#0f172a' }}>{metrics.ninguno} críticas sin avance</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer de Acciones */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {ugels.length} UGEL incluidas · Lámina oficial 16:9
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={handleExportPng}
              disabled={exporting !== null}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 14px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#0f172a',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <FileImage size={14} />
              <span>{exporting === 'png' ? 'Generando PNG…' : 'Descargar PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting !== null}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 16px',
                borderRadius: 8,
                border: 'none',
                background: '#2563eb',
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {exporting === 'pdf' ? <Download size={14} /> : <Printer size={14} />}
              <span>{exporting === 'pdf' ? 'Generando PDF…' : 'Imprimir / Descargar PDF (16:9)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
