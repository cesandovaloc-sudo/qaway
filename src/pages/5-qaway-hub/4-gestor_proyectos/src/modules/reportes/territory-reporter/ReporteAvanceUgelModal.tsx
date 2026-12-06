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
  loadAgendaCorteConfig,
} from '../../cronograma/agendaCorteService';
import type { TerritoryStatus, UgelMonitoringV2Row } from './territoryMonitoringService';
import { computeUgelDirectionStatus } from './TerritoryReporterV2View';

function getPhaseStatus(files: number, total: number): TerritoryStatus {
  if (files >= (total || 1) && files > 0) return 'completado';
  if (files > 0) return 'en_proceso';
  return 'pendiente';
}

interface StageLabels {
  e1Title: string;
  e1Sub: string;
  e2Title: string;
  e2Sub: string;
  e3Title: string;
  e3Sub: string;
}

interface ReporteAvanceUgelModalProps {
  open: boolean;
  onClose: () => void;
  regionName: string;
  hitoCode: string;
  hitoTitle: string;
  isOneStage?: boolean;
  isTwoStage?: boolean;
  stageLabels?: StageLabels;
  ugels: UgelMonitoringV2Row[];
  computeStatus: (u: UgelMonitoringV2Row) => TerritoryStatus;
  onNotify?: (text: string) => void;
}

function shortUgelLabel(name: string, totalCols = 13): string {
  const clean = name.replace(/^UGEL\s+/i, '').trim();
  if (totalCols <= 6) return clean;
  if (clean.length <= 10) return clean;
  if (clean.toLowerCase().includes('mantaro')) return 'Río Ene';
  return `${clean.slice(0, 8)}...`;
}

function truncateText(text: string, maxLen: number): string {
  if (!text) return '';
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

function StatusCircle({ status }: { status: TerritoryStatus }) {
  const palette =
    status === 'completado'
      ? { bg: '#16a34a', border: '#16a34a' }
      : status === 'en_proceso'
      ? { bg: '#f59e0b', border: '#f59e0b' }
      : { bg: '#ef4444', border: '#ef4444' };
  return (
    <span
      style={{
        display: 'inline-block',
        width: 24,
        height: 24,
        borderRadius: '999px',
        background: palette.bg,
        border: `1.5px solid ${palette.border}`,
        color: '#ffffff',
        lineHeight: '21px',
        textAlign: 'center',
        verticalAlign: 'middle',
      }}
    >
      {status === 'completado' ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ) : status === 'en_proceso' ? (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ) : (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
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
  isOneStage = false,
  isTwoStage = false,
  stageLabels,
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

  const slideRef = useRef<HTMLDivElement | null>(null);
  const logoDataUrl = useMemo(() => loadAgendaCorteConfig().logoDataUrl || '', [open]);

  useEffect(() => {
    if (!open) return;
    setHitoTexto(`${hitoCode}. ${hitoTitle.toUpperCase()}`);
  }, [open, hitoCode, hitoTitle]);

  const singleStage = isOneStage || hitoCode.includes('5.1.2');
  const is171 = hitoCode.includes('1.7.1');
  const getRow2Status = (u: UgelMonitoringV2Row): TerritoryStatus =>
    is171 || isTwoStage ? u.driveStatus : computeUgelDirectionStatus(u).status;

  const metrics = useMemo(() => {
    const total = ugels.length;
    let completados = 0;
    let enProceso = 0;
    let pendientes = 0;
    let etapa1Ok = 0;
    let etapa2Ok = 0;
    let etapa3Ok = 0;
    let ambosOk = 0;
    let soloEtapa1 = 0;
    let soloEtapa2 = 0;
    let ninguno = 0;
    let tresOk = 0;
    let dosOk = 0;
    let unoOk = 0;
    let ceroOk = 0;

    for (const u of ugels) {
      const st = computeStatus(u);
      if (st === 'completado') completados++;
      else if (st === 'en_proceso') enProceso++;
      else pendientes++;

      const e1 = getPhaseStatus(u.phase1Files, u.phase1Total) === 'completado';
      const e2 = getRow2Status(u) === 'completado';
      const e3 = getPhaseStatus(u.phase2Files, u.phase2Total) === 'completado';
      if (e1) etapa1Ok++;
      if (e2) etapa2Ok++;
      if (e3) etapa3Ok++;
      if (e1 && e2) ambosOk++;
      else if (e1) soloEtapa1++;
      else if (e2) soloEtapa2++;
      else ninguno++;

      const ok3 = (e1 ? 1 : 0) + (e2 ? 1 : 0) + (e3 ? 1 : 0);
      if (ok3 === 3) tresOk++;
      else if (ok3 === 2) dosOk++;
      else if (ok3 === 1) unoOk++;
      else ceroOk++;
    }

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return {
      total,
      completados,
      enProceso,
      pendientes,
      etapa1Ok,
      etapa2Ok,
      etapa3Ok,
      ambosOk,
      soloEtapa1,
      soloEtapa2,
      ninguno,
      tresOk,
      dosOk,
      unoOk,
      ceroOk,
      pctCompletados: pct(completados),
      pctEnProceso: pct(enProceso),
      pctPendientes: pct(pendientes),
      pctAmbos: pct(ambosOk),
      pctSolo1: pct(soloEtapa1),
      pctSolo2: pct(soloEtapa2),
      pctNinguno: pct(ninguno),
      pctTres: pct(tresOk),
      pctDos: pct(dosOk),
      pctUno: pct(unoOk),
      pctCero: pct(ceroOk),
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

        <div style={{ flex: 1, overflow: 'auto', padding: 18, display: 'flex', justifyContent: 'center' }}>
          <div
            ref={slideRef}
            style={{
              width: 1120,
              minHeight: 630,
              flexShrink: 0,
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
              padding: '20px 30px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
              position: 'relative',
              boxSizing: 'border-box',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
            }}
          >
            <div style={{ position: 'absolute', left: 0, top: 14, width: 10, height: 52, background: '#e11d48', borderRadius: '0 4px 4px 0' }} />
            <div style={{ position: 'absolute', left: 0, bottom: 0, width: 420, height: 8, background: '#e11d48', borderRadius: '0 6px 0 0' }} />

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {logoDataUrl ? (
                  <img
                    src={logoDataUrl}
                    alt="Logo institucional"
                    style={{
                      height: 44,
                      maxWidth: 230,
                      objectFit: 'contain',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', height: 42, borderRadius: 2, overflow: 'hidden', flexShrink: 0 }}>
                    <div style={{ background: '#dc2626', color: '#ffffff', padding: '0 10px', height: '100%', display: 'flex', alignItems: 'center', fontWeight: 900, fontSize: 13, letterSpacing: '0.04em' }}>
                      PERÚ
                    </div>
                    <div style={{ background: '#4b5563', color: '#ffffff', padding: '0 12px', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', fontSize: 10.5, lineHeight: 1.15, fontWeight: 600 }}>
                      <span>Ministerio</span>
                      <span>de Educación</span>
                    </div>
                  </div>
                )}

                <div style={{ width: 2.5, height: 40, background: '#e11d48', borderRadius: 2 }} />

                <div>
                  <div style={{ fontSize: 22, fontWeight: 900, color: '#0358a8', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    ESTADO DE AVANCE POR UGEL - REGIÓN {regionName.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#475569', marginTop: 2, letterSpacing: '0.01em' }}>
                    {subtitulo}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 12, width: '100%' }}>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 12px', minWidth: 0 }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#e2e8f0', color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>Marco:</div>
                    <div title={marcoTexto} style={{ fontSize: 10, fontWeight: 600, color: '#475569', lineHeight: 1.4 }}>
                      {truncateText(marcoTexto, 44)}
                    </div>
                  </div>
                </div>

                <div style={{ flex: 1.15, display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '8px 12px', minWidth: 0 }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#e2e8f0', color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>Hito:</div>
                    <div title={hitoTexto} style={{ fontSize: 10, fontWeight: 600, color: '#475569', lineHeight: 1.4 }}>
                      {truncateText(hitoTexto, 52)}
                    </div>
                  </div>
                </div>

                <div style={{ flex: 0.95, display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '8px 12px', minWidth: 0 }}>
                  <span style={{ width: 28, height: 28, borderRadius: 7, background: '#fee2e2', color: '#991b1b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Calendar size={14} />
                  </span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a', lineHeight: 1.35 }}>Periodo:</div>
                    <div title={periodoTexto} style={{ fontSize: 10, fontWeight: 600, color: '#475569', lineHeight: 1.4 }}>
                      {truncateText(periodoTexto, 40)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden', background: '#ffffff' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
                <thead>
                  <tr>
                    <th style={{ background: '#142d54', color: '#ffffff', textAlign: 'left', padding: '9px 12px', fontSize: 11.5, fontWeight: 800, width: 148 }}>
                      {singleStage || hitoCode.includes('1.7.1') || isTwoStage ? 'Criterio' : 'Etapa'}
                    </th>
                    {ugels.map((u) => (
                      <th
                        key={u.id}
                        style={{
                          background: '#f1f5f9',
                          color: '#0f172a',
                          textAlign: 'center',
                          padding: '9px 4px',
                          fontSize: 10,
                          fontWeight: 800,
                          lineHeight: 1.35,
                          borderLeft: '1px solid #ffffff',
                        }}
                        title={u.name}
                      >
                        {shortUgelLabel(u.name, ugels.length)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={{ background: '#f8fafc', padding: '7px 10px', borderRight: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 22, height: 22, borderRadius: '999px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', display: 'grid', placeItems: 'center', fontSize: 10.5, fontWeight: 900, flexShrink: 0 }}>
                          1
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
                            {stageLabels?.e1Title || (isTwoStage ? 'Oficio Múltiple' : 'Fase 1')}
                          </div>
                          <div style={{ fontSize: 8.5, fontWeight: 600, color: '#64748b', lineHeight: 1.15 }}>
                            {stageLabels?.e1Sub || (isTwoStage ? 'A directores de II.EE.' : 'Registro MC SIGA')}
                          </div>
                        </div>
                      </div>
                    </td>
                    {ugels.map((u) => {
                      const e1Status = getPhaseStatus(u.phase1Files, u.phase1Total);
                      return (
                        <td key={`f1-${u.id}`} style={{ textAlign: 'center', padding: '6px 2px', borderLeft: '1px solid #f1f5f9' }}>
                          <StatusCircle status={e1Status} />
                        </td>
                      );
                    })}
                  </tr>

                  {!singleStage && (
                    <tr style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ background: '#f8fafc', padding: '7px 10px', borderRight: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 22, height: 22, borderRadius: '999px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', display: 'grid', placeItems: 'center', fontSize: 10.5, fontWeight: 900, flexShrink: 0 }}>
                            2
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
                              {stageLabels?.e2Title || (isTwoStage ? 'Sustento Difusión' : 'Drive')}
                            </div>
                            <div style={{ fontSize: 8.5, fontWeight: 600, color: '#64748b', lineHeight: 1.15 }}>
                              {stageLabels?.e2Sub || (isTwoStage ? 'Redes / WhatsApp / Web' : 'Evidencia declarativa')}
                            </div>
                          </div>
                        </div>
                      </td>
                      {ugels.map((u) => (
                        <td key={`f2-${u.id}`} style={{ textAlign: 'center', padding: '6px 2px', borderLeft: '1px solid #f1f5f9' }}>
                          <StatusCircle status={getRow2Status(u)} />
                        </td>
                      ))}
                    </tr>
                  )}

                  {!singleStage && !isTwoStage && (
                    <tr style={{ borderTop: '1px solid #f1f5f9' }}>
                      <td style={{ background: '#f8fafc', padding: '7px 10px', borderRight: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ width: 22, height: 22, borderRadius: '999px', background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', display: 'grid', placeItems: 'center', fontSize: 10.5, fontWeight: 900, flexShrink: 0 }}>
                            3
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 10.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
                              {stageLabels?.e3Title || 'Fase 2'}
                            </div>
                            <div style={{ fontSize: 8.5, fontWeight: 600, color: '#64748b', lineHeight: 1.15 }}>
                              {stageLabels?.e3Sub || 'RAR oficial'}
                            </div>
                          </div>
                        </div>
                      </td>
                      {ugels.map((u) => {
                        const e2Status = getPhaseStatus(u.phase2Files, u.phase2Total);
                        return (
                          <td key={`f3-${u.id}`} style={{ textAlign: 'center', padding: '6px 2px', borderLeft: '1px solid #f1f5f9' }}>
                            <StatusCircle status={e2Status} />
                          </td>
                        );
                      })}
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px' }}>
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

              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#16a34a', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <CheckCircle2 size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#166534', letterSpacing: '0.03em' }}>
                    {singleStage
                      ? 'UGEL QUE COMPLETAN EL CRITERIO'
                      : isTwoStage
                        ? hitoCode.includes('1.7.1')
                          ? 'UGEL QUE COMPLETAN LOS 2 CRITERIOS'
                          : 'UGEL QUE COMPLETAN LAS 2 ETAPAS'
                        : 'UGEL QUE COMPLETAN LAS 3 ETAPAS'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.completados}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#166534' }}>{metrics.pctCompletados}% del total</span>
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#f59e0b', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Clock size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#92400e', letterSpacing: '0.03em' }}>
                    {singleStage ? 'UGEL EN PROCESO' : isTwoStage ? 'UGEL EN PROCESO (1 DE 2)' : 'UGEL EN PROCESO'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.enProceso}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#92400e' }}>{metrics.pctEnProceso}% del total</span>
                  </div>
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 10, background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '10px 14px' }}>
                <span style={{ width: 32, height: 32, borderRadius: '999px', background: '#dc2626', color: '#ffffff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <XCircle size={16} />
                </span>
                <div>
                  <div style={{ fontSize: 9, fontWeight: 800, color: '#991b1b', letterSpacing: '0.03em' }}>
                    {singleStage ? 'UGEL PENDIENTES' : isTwoStage ? 'UGEL PENDIENTES (0 DE 2)' : 'UGEL PENDIENTES'}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                    <span style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>{metrics.pendientes}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 600, color: '#991b1b' }}>{metrics.pctPendientes}% del total</span>
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
              <div style={{ flex: 1, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
                      {singleStage
                        ? 'Avance de 1 Criterio por UGEL'
                        : isTwoStage
                          ? 'Avance de 2 Criterios por UGEL'
                          : 'Avance de 3 Criterios por UGEL'}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#64748b' }}>
                      {singleStage
                        ? `Distribución de las ${metrics.total} UGEL en el criterio único del hito`
                        : isTwoStage
                          ? `Distribución de las ${metrics.total} UGEL en los 2 criterios del hito`
                          : `Distribución de las ${metrics.total} UGEL en los 3 criterios del hito`}
                    </div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#1d4ed8', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    {singleStage ? `1 Criterio Hito ${hitoCode}` : isTwoStage ? `2 Criterios Hito ${hitoCode}` : `3 Criterios Hito ${hitoCode}`}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: singleStage || isTwoStage ? 10 : 8, margin: '10px 0' }}>
                  {(singleStage
                    ? [
                        { title: stageLabels?.e1Title || 'Consolidado', sub: stageLabels?.e1Sub || 'Excel en Drive', ok: metrics.etapa1Ok },
                      ]
                    : isTwoStage
                    ? [
                        { title: stageLabels?.e1Title || 'Oficio M.', sub: stageLabels?.e1Sub || 'Criterio 1', ok: metrics.etapa1Ok },
                        { title: stageLabels?.e2Title || 'Sustento', sub: stageLabels?.e2Sub || 'Difusión Drive', ok: metrics.etapa2Ok },
                      ]
                    : [
                        { title: stageLabels?.e1Title || 'Oficio M.', sub: stageLabels?.e1Sub || 'Carpeta Drive', ok: metrics.etapa1Ok },
                        { title: stageLabels?.e2Title || 'Difusión', sub: stageLabels?.e2Sub || 'Evidencias Drive', ok: metrics.etapa2Ok },
                        { title: stageLabels?.e3Title || 'Capacitación', sub: stageLabels?.e3Sub || 'Excel en Drive', ok: metrics.etapa3Ok },
                      ]
                  ).map((row) => (
                    <div key={row.title} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 118, flexShrink: 0, fontSize: 9.5, lineHeight: 1.3 }}>
                        <strong style={{ color: '#0f172a', display: 'block', lineHeight: 1.3 }}>{truncateText(row.title, 22)}</strong>
                        <span style={{ color: '#64748b', display: 'block', lineHeight: 1.3 }}>{row.sub}</span>
                      </div>
                      <div style={{ flex: 1, height: isTwoStage ? 22 : 18, background: '#fee2e2', borderRadius: 6, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
                        <div style={{ width: `${Math.round((row.ok / totalSafe) * 100)}%`, height: '100%', background: '#10b981', color: '#ffffff', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {row.ok > 0 ? row.ok : ''}
                        </div>
                      </div>
                      <div style={{ width: 32, flexShrink: 0, fontSize: 9.5, textAlign: 'right', color: '#475569', fontWeight: 700, lineHeight: 1.3 }}>{row.ok}/{metrics.total}</div>
                    </div>
                  ))}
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

              <div style={{ flex: 1, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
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

                <div style={{ textAlign: 'left', fontSize: 9.5, color: '#64748b' }}>
                  Resumen porcentual de cumplimiento
                </div>
              </div>

              <div style={{ flex: 1.15, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>Brecha y Diagnóstico Operativo</div>
                    <div style={{ fontSize: 9.5, color: '#64748b' }}>
                      {singleStage
                        ? 'Estado del criterio único exigido'
                        : isTwoStage
                          ? 'Estado combinado de los 2 criterios exigidos'
                          : 'Estado combinado de los 3 criterios exigidos'}
                    </div>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#475569', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
                    Diagnóstico · {hitoCode}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '8px 0' }}>
                  {(singleStage
                    ? [
                        { label: 'Consolidado Cargado', tag: 'Completado', tagBg: '#dcfce7', tagFg: '#166534', barColor: '#16a34a', count: metrics.completados, pct: metrics.pctCompletados },
                        { label: 'Carga Parcial', tag: 'En proceso', tagBg: '#fef3c7', tagFg: '#92400e', barColor: '#f59e0b', count: metrics.enProceso, pct: metrics.pctEnProceso },
                        { label: 'Sin Registro', tag: 'Pendiente', tagBg: '#fee2e2', tagFg: '#991b1b', barColor: '#e11d48', count: metrics.pendientes, pct: metrics.pctPendientes },
                      ]
                    : isTwoStage
                    ? [
                        { label: 'Ambos Requisitos', tag: 'Completado', tagBg: '#dcfce7', tagFg: '#166534', barColor: '#16a34a', count: metrics.ambosOk, pct: metrics.pctAmbos },
                        { label: stageLabels?.e1Title || 'Solo Etapa 1', tag: 'En proceso', tagBg: '#fef3c7', tagFg: '#92400e', barColor: '#f59e0b', count: metrics.soloEtapa1, pct: metrics.pctSolo1 },
                        { label: stageLabels?.e2Title || 'Solo Etapa 2', tag: 'En proceso', tagBg: '#e0f2fe', tagFg: '#0369a1', barColor: '#0284c7', count: metrics.soloEtapa2, pct: metrics.pctSolo2 },
                        { label: 'Sin Evidencias Registradas', tag: 'Pendiente', tagBg: '#fee2e2', tagFg: '#991b1b', barColor: '#e11d48', count: metrics.ninguno, pct: metrics.pctNinguno },
                      ]
                    : [
                        { label: '3 de 3 Criterios', tag: 'Completado', tagBg: '#dcfce7', tagFg: '#166534', barColor: '#16a34a', count: metrics.tresOk, pct: metrics.pctTres },
                        { label: '2 de 3 Criterios', tag: 'En proceso', tagBg: '#fef3c7', tagFg: '#92400e', barColor: '#f59e0b', count: metrics.dosOk, pct: metrics.pctDos },
                        { label: '1 de 3 Criterios', tag: 'En proceso', tagBg: '#e0f2fe', tagFg: '#0369a1', barColor: '#0284c7', count: metrics.unoOk, pct: metrics.pctUno },
                        { label: 'Sin Criterios Registrados', tag: 'Pendiente', tagBg: '#fee2e2', tagFg: '#991b1b', barColor: '#e11d48', count: metrics.ceroOk, pct: metrics.pctCero },
                      ]
                  ).map((item) => (
                    <div key={item.label} style={{ display: 'block' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, fontSize: 9.5, lineHeight: '16px', paddingBottom: 4 }}>
                        <span style={{ fontWeight: 700, color: '#0f172a', lineHeight: '16px' }}>
                          {item.label}{' '}
                          <span style={{ background: item.tagBg, color: item.tagFg, padding: '1px 5px', borderRadius: 4, fontSize: 8.5, fontWeight: 700, lineHeight: '13px', display: 'inline-block' }}>
                            {item.tag}
                          </span>
                        </span>
                        <span style={{ fontWeight: 700, color: '#334155', lineHeight: '16px', whiteSpace: 'nowrap', flexShrink: 0 }}>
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
                  <strong style={{ color: '#0f172a' }}>{singleStage ? metrics.pendientes : isTwoStage ? metrics.ninguno : metrics.ceroOk} críticas sin avance</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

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
