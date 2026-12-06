import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  Check,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ImagePlus,
  Info,
  Link2,
  Presentation,
  Settings2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  type AgendaCorteItemDraft,
  type AgendaCorteSourceItem,
  type AgendaCorteTenantConfig,
  type AgendaDatePreset,
  exportAgendaCortePdf,
  exportAgendaCortePng,
  filterItemsForAgendaCorte,
  formatIsoToLatam,
  getPresetDateRange,
  loadAgendaCorteConfig,
  normalizeExternalUrl,
  saveAgendaCorteConfig,
} from './agendaCorteService';

interface AgendaCorteModalProps {
  open: boolean;
  onClose: () => void;
  tenantKey: string;
  projectId: string;
  projectName?: string | undefined;
  items: AgendaCorteSourceItem[];
  onNotify?: ((text: string, tone?: 'ok' | 'warn') => void) | undefined;
}

export const AgendaCorteModal: React.FC<AgendaCorteModalProps> = ({
  open,
  onClose,
  tenantKey,
  projectId,
  projectName,
  items,
  onNotify,
}) => {
  const [preset, setPreset] = useState<AgendaDatePreset>('this_week');
  const initialRange = useMemo(() => getPresetDateRange('this_week'), []);
  const [dateFrom, setDateFrom] = useState<string>(initialRange.from);
  const [dateTo, setDateTo] = useState<string>(initialRange.to);
  const [fechaCorte, setFechaCorte] = useState<string>(initialRange.to);

  const [config, setConfig] = useState<AgendaCorteTenantConfig>(() =>
    loadAgendaCorteConfig(tenantKey, projectId, projectName),
  );
  const [activeTab, setActiveTab] = useState<'datos' | 'plantilla' | 'preview'>('datos');
  const [previewPageIdx, setPreviewPageIdx] = useState<number>(0);
  const [draftItems, setDraftItems] = useState<AgendaCorteItemDraft[]>([]);
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);

  const slideCanvasRef = useRef<HTMLDivElement | null>(null);
  const detailSlideRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    setConfig(loadAgendaCorteConfig(tenantKey, projectId, projectName));
  }, [open, tenantKey, projectId, projectName]);

  useEffect(() => {
    if (!open) return;
    setDraftItems(
      filterItemsForAgendaCorte(
        items,
        dateFrom,
        dateTo,
        config.pautasDefault,
        config.mecanismoEntregaDefault,
      ),
    );
  }, [open, items, dateFrom, dateTo]);

  if (!open) return null;

  const handlePresetChange = (next: Exclude<AgendaDatePreset, 'custom'>) => {
    const r = getPresetDateRange(next);
    setPreset(next);
    setDateFrom(r.from);
    setDateTo(r.to);
    setFechaCorte(r.to);
  };

  const updateConfig = (patch: Partial<AgendaCorteTenantConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      saveAgendaCorteConfig(tenantKey, projectId, next);
      return next;
    });
  };

  const updateDraftItem = (id: string, patch: Partial<AgendaCorteItemDraft>) => {
    setDraftItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const includedItems = draftItems.filter((it) => it.included);
  const detailChunks: AgendaCorteItemDraft[][] = [];
  for (let i = 0; i < includedItems.length; i += 2) {
    detailChunks.push(includedItems.slice(i, i + 2));
  }
  const totalPreviewPages = 1 + detailChunks.length;
  const safePreviewPageIdx = Math.min(previewPageIdx, Math.max(0, totalPreviewPages - 1));
  const baseFileName = `Agenda_Corte_${fechaCorte || dateTo || 'reporte'}`;

  const handleDownloadPdf = async () => {
    const allSlides: HTMLElement[] = [];
    if (slideCanvasRef.current) allSlides.push(slideCanvasRef.current);
    detailChunks.forEach((_, idx) => {
      const el = detailSlideRefs.current[idx];
      if (el) allSlides.push(el);
    });
    if (allSlides.length === 0) return;
    setExporting('pdf');
    try {
      await exportAgendaCortePdf(allSlides, baseFileName);
      onNotify?.(`Agenda de corte exportada en PDF (${allSlides.length} hojas, 16:9).`);
    } catch {
      onNotify?.('No se pudo generar el PDF de la agenda.', 'warn');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    const targetEl =
      safePreviewPageIdx === 0
        ? slideCanvasRef.current
        : detailSlideRefs.current[safePreviewPageIdx - 1];
    if (!targetEl) return;
    setExporting('png');
    try {
      await exportAgendaCortePng(targetEl, `${baseFileName}_hoja_${safePreviewPageIdx + 1}`);
      onNotify?.(`Hoja ${safePreviewPageIdx + 1} exportada como imagen PNG (16:9).`);
    } catch {
      onNotify?.('No se pudo generar la imagen PNG.', 'warn');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.45)',
        backdropFilter: 'blur(2px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9990,
        padding: 20,
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: 'min(1140px, 96vw)',
          maxHeight: '92vh',
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #cbd5e1',
          boxShadow: '0 24px 60px -12px rgba(15, 23, 42, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header del Modal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
              Emitir Agenda de Cumplimiento / Corte
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Filtra los hitos por rango de fechas, personaliza los datos del tenant y descarga en PDF, PNG o PPTX.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label
              className="btn secondary"
              style={{ fontSize: 12.5, padding: '6px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
              title="Subir logo horizontal (PNG/SVG)"
            >
              <ImagePlus size={14} />
              <span>{config.logoDataUrl ? 'Cambiar logo' : 'Subir logo horizontal'}</span>
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      updateConfig({ logoDataUrl: reader.result });
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
            <button
              type="button"
              className="btn secondary"
              onClick={() => setActiveTab('plantilla')}
              style={{ fontSize: 12.5, padding: '6px 10px' }}
            >
              <Settings2 size={14} />
              <span>Editar Textos y Enlace</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#64748b',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
              }}
              aria-label="Cerrar modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Barra de Rango de Fechas + Tabs */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '12px 20px',
            borderBottom: '1px solid #e2e8f0',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Calendar size={14} /> Rango:
            </span>
            {(
              [
                ['this_week', 'Esta semana'],
                ['next_week', 'Próxima semana'],
                ['this_month', 'Este mes'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetChange(key)}
                style={{
                  padding: '5px 10px',
                  fontSize: 12,
                  fontWeight: preset === key ? 600 : 500,
                  borderRadius: 7,
                  border: preset === key ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: preset === key ? '#eff6ff' : '#ffffff',
                  color: preset === key ? '#1d4ed8' : '#334155',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setPreset('custom');
                setDateFrom(e.target.value);
              }}
              style={{ fontSize: 12, padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
            />
            <span style={{ fontSize: 12, color: '#64748b' }}>a</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setPreset('custom');
                setDateTo(e.target.value);
              }}
              style={{ fontSize: 12, padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#475569', marginLeft: 8 }}>
              Fecha de corte:
            </span>
            <input
              type="date"
              value={fechaCorte}
              onChange={(e) => setFechaCorte(e.target.value)}
              style={{ fontSize: 12, padding: '4px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
            />
          </div>

          <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
            <button
              type="button"
              onClick={() => setActiveTab('datos')}
              style={{
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                background: activeTab === 'datos' ? '#ffffff' : 'transparent',
                color: activeTab === 'datos' ? '#0f172a' : '#64748b',
                boxShadow: activeTab === 'datos' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              1. Hitos ({includedItems.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('plantilla')}
              style={{
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                background: activeTab === 'plantilla' ? '#ffffff' : 'transparent',
                color: activeTab === 'plantilla' ? '#0f172a' : '#64748b',
                boxShadow: activeTab === 'plantilla' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              2. Textos, Logo y Enlace
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              style={{
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                background: activeTab === 'preview' ? '#ffffff' : 'transparent',
                color: activeTab === 'preview' ? '#0f172a' : '#64748b',
                boxShadow: activeTab === 'preview' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              }}
            >
              3. Vista Previa 16:9
            </button>
          </div>
        </div>

        {/* Cuerpo del Modal */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, background: '#f8fafc' }}>
          {activeTab === 'plantilla' && (
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: 18,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: 14,
              }}
            >
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Título principal
              <input
                type="text"
                value={config.tituloPrincipal}
                onChange={(e) => updateConfig({ tituloPrincipal: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Subtítulo
              <input
                type="text"
                value={config.subtitulo}
                onChange={(e) => updateConfig({ subtitulo: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Entidad / Proyecto (si no hay logo)
              <input
                type="text"
                value={config.entidadNombre}
                onChange={(e) => updateConfig({ entidadNombre: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <div style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4, gridColumn: 'span 2' }}>
              <span>Documentos Marco (mínimo 3)</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {[0, 1, 2].map((idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={config.documentosMarco[idx] ?? ''}
                    placeholder={`Documento marco ${idx + 1}`}
                    onChange={(e) => {
                      const next = [...config.documentosMarco];
                      while (next.length < 3) next.push('');
                      next[idx] = e.target.value;
                      updateConfig({ documentosMarco: next });
                    }}
                    style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
                  />
                ))}
              </div>
            </div>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Horarios de corte (separados por coma)
              <input
                type="text"
                value={config.horariosEmision.join(', ')}
                onChange={(e) =>
                  updateConfig({
                    horariosEmision: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Nota importante (línea 1)
              <input
                type="text"
                value={config.importanteNota1}
                onChange={(e) => updateConfig({ importanteNota1: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Texto del enlace
              <input
                type="text"
                value={config.importanteLinkTexto}
                onChange={(e) => updateConfig({ importanteLinkTexto: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              URL del enlace (Drive / Carpeta)
              <input
                type="url"
                value={config.importanteLinkUrl}
                onChange={(e) => updateConfig({ importanteLinkUrl: e.target.value })}
                placeholder="https://..."
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              Nota importante (línea 2)
              <input
                type="text"
                value={config.importanteNota2}
                onChange={(e) => updateConfig({ importanteNota2: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4, gridColumn: 'span 2' }}>
              Declaración de responsabilidad (pie de Pág. 2)
              <input
                type="text"
                value={config.declaracionResponsabilidad}
                onChange={(e) => updateConfig({ declaracionResponsabilidad: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <label style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4, gridColumn: 'span 2' }}>
              Mecanismo de entrega (pie derecho de Pág. 2)
              <input
                type="text"
                value={config.mecanismoEntregaDefault}
                onChange={(e) => updateConfig({ mecanismoEntregaDefault: e.target.value })}
                style={{ fontSize: 12.5, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6 }}
              />
            </label>
            <div style={{ fontSize: 11.5, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span>Logo del Tenant (opcional)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    padding: '6px 10px',
                    border: '1px solid #cbd5e1',
                    borderRadius: 6,
                    background: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <Upload size={13} />
                  <span>{config.logoDataUrl ? 'Cambiar logo' : 'Subir logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          updateConfig({ logoDataUrl: reader.result });
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {config.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateConfig({ logoDataUrl: '' })}
                    style={{ fontSize: 11.5, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Quitar
                  </button>
                )}
              </div>
            </div>
          </div>
          )}

          {activeTab === 'datos' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {draftItems.length === 0 ? (
                <div
                  style={{
                    background: '#ffffff',
                    border: '1px dashed #cbd5e1',
                    borderRadius: 10,
                    padding: 32,
                    textAlign: 'center',
                    color: '#64748b',
                    fontSize: 13.5,
                  }}
                >
                  No hay hitos ni paquetes con fecha límite dentro del rango{' '}
                  <strong>{formatIsoToLatam(dateFrom)}</strong> – <strong>{formatIsoToLatam(dateTo)}</strong>.
                </div>
              ) : (
                draftItems.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: '#ffffff',
                      border: item.included ? '1px solid #cbd5e1' : '1px solid #e2e8f0',
                      opacity: item.included ? 1 : 0.55,
                      borderRadius: 10,
                      padding: 12,
                      display: 'grid',
                      gridTemplateColumns: 'auto 90px 1.2fr 120px 1fr 1.3fr',
                      gap: 10,
                      alignItems: 'start',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => updateDraftItem(item.id, { included: !item.included })}
                      style={{
                        width: 20,
                        height: 20,
                        marginTop: 4,
                        borderRadius: 5,
                        border: item.included ? '1px solid #2563eb' : '1px solid #cbd5e1',
                        background: item.included ? '#2563eb' : '#ffffff',
                        color: '#ffffff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                      aria-label="Incluir en agenda"
                    >
                      {item.included && <Check size={12} strokeWidth={3} />}
                    </button>

                    <input
                      type="text"
                      value={item.codigo}
                      onChange={(e) => updateDraftItem(item.id, { codigo: e.target.value })}
                      style={{ fontSize: 12, fontWeight: 700, padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 6 }}
                      title="Código"
                    />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <input
                        type="text"
                        value={item.titulo}
                        onChange={(e) => updateDraftItem(item.id, { titulo: e.target.value })}
                        style={{ fontSize: 12.5, fontWeight: 600, padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: 6 }}
                        placeholder="Título del hito o actividad"
                      />
                      <input
                        type="text"
                        value={item.descripcion}
                        onChange={(e) => updateDraftItem(item.id, { descripcion: e.target.value })}
                        style={{ fontSize: 11.5, padding: '4px 8px', border: '1px solid #e2e8f0', borderRadius: 6, color: '#475569' }}
                        placeholder="Descripción breve (opcional)"
                      />
                    </div>

                    <input
                      type="date"
                      value={item.fechaLimite}
                      onChange={(e) => updateDraftItem(item.id, { fechaLimite: e.target.value })}
                      style={{ fontSize: 12, padding: '6px 8px', border: '1px solid #e2e8f0', borderRadius: 6 }}
                    />

                    <textarea
                      rows={2}
                      value={item.entregable}
                      onChange={(e) => updateDraftItem(item.id, { entregable: e.target.value })}
                      style={{ fontSize: 12, padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: 6, resize: 'vertical' }}
                      placeholder="Entregable (evidencia)"
                    />

                    <textarea
                      rows={3}
                      value={item.pautas.join('\n')}
                      onChange={(e) =>
                        updateDraftItem(item.id, {
                          pautas: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                        })
                      }
                      style={{ fontSize: 11.5, padding: '5px 8px', border: '1px solid #e2e8f0', borderRadius: 6, resize: 'vertical' }}
                      placeholder="Una pauta por línea (usa Título: descripción)"
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* Selector de hoja en Vista Previa */}
          {activeTab === 'preview' && totalPreviewPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => setPreviewPageIdx(0)}
                style={{
                  padding: '5px 12px',
                  fontSize: 12,
                  fontWeight: 700,
                  borderRadius: 7,
                  border: safePreviewPageIdx === 0 ? '1px solid #0768C4' : '1px solid #cbd5e1',
                  background: safePreviewPageIdx === 0 ? '#eff6ff' : '#ffffff',
                  color: safePreviewPageIdx === 0 ? '#0768C4' : '#475569',
                  cursor: 'pointer',
                }}
              >
                Hoja 1 · Resumen de Corte
              </button>
              {detailChunks.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPreviewPageIdx(idx + 1)}
                  style={{
                    padding: '5px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 7,
                    border: safePreviewPageIdx === idx + 1 ? '1px solid #0768C4' : '1px solid #cbd5e1',
                    background: safePreviewPageIdx === idx + 1 ? '#eff6ff' : '#ffffff',
                    color: safePreviewPageIdx === idx + 1 ? '#0768C4' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  Hoja {idx + 2} · Pautas ({(detailChunks[idx] ?? []).map((x) => x.codigo).join(', ')})
                </button>
              ))}
            </div>
          )}

          {/* Lienzo 16:9 Hoja 1 adaptado al molde Reporte de avance.pptx */}
          <div style={{ display: activeTab === 'preview' && safePreviewPageIdx === 0 ? 'flex' : 'none', justifyContent: 'center' }}>
            <div
              ref={slideCanvasRef}
              id="agenda-corte-slide-canvas"
              style={{
                width: 1060,
                minHeight: 596,
                position: 'relative',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                padding: '30px 38px 24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
                color: '#4E4E4E',
                fontFamily: "'Inter', 'DM Sans', system-ui, -apple-system, sans-serif",
                overflow: 'hidden',
              }}
            >
              {/* Acento rojo superior izquierdo + inferior (igual al PPTX) */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: 15,
                  height: 60,
                  background: '#F41836',
                  borderBottomRightRadius: 10,
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: 320,
                  height: 8,
                  background: '#F41836',
                  borderTopRightRadius: 6,
                }}
              />

              {/* Cabecera: Logo horizontal | Línea roja | Título + Subtítulo */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 18, minHeight: 56 }}>
                <div
                  style={{
                    width: 225,
                    height: 54,
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                  }}
                >
                  {config.logoDataUrl ? (
                    <img
                      src={config.logoDataUrl}
                      alt={config.entidadNombre}
                      style={{
                        maxWidth: '100%',
                        maxHeight: 52,
                        objectFit: 'contain',
                        objectPosition: 'left center',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 46,
                        padding: '0 12px',
                        borderRadius: 6,
                        background: '#f8fafc',
                        border: '1px dashed #cbd5e1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#607F99',
                        textAlign: 'center',
                        lineHeight: 1.2,
                      }}
                    >
                      {config.entidadNombre}
                    </div>
                  )}
                </div>
                <div style={{ width: 2, height: 48, background: '#F41836', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 900,
                      color: '#0768C4',
                      letterSpacing: '-0.01em',
                      lineHeight: 1.2,
                    }}
                  >
                    {config.tituloPrincipal}
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: '#607F99',
                      marginTop: 3,
                      lineHeight: 1.2,
                    }}
                  >
                    {config.subtitulo}
                  </div>
                </div>
              </div>

              {/* Fila de contexto: Marco (#C8D1D9) + Periodo (#FCEFF0) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: 18, alignItems: 'stretch' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 10,
                      background: '#C8D1D9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#4E4E4E',
                      flexShrink: 0,
                    }}
                  >
                    <FileText size={22} />
                  </div>
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ fontSize: 15.5, fontWeight: 800, color: '#4E4E4E', lineHeight: 1.2 }}>
                      Marco:
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#607F99', marginTop: 2, lineHeight: 1.3 }}>
                      {config.documentosMarco.filter((d) => d.trim()).length > 0 ? (
                        config.documentosMarco
                          .filter((d) => d.trim())
                          .map((doc, idx) => <div key={idx}>{doc}</div>)
                      ) : (
                        <div>—</div>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    background: '#FCEFF0',
                    borderRadius: 10,
                    padding: '10px 16px',
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 8,
                      background: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#F41836',
                      flexShrink: 0,
                    }}
                  >
                    <CalendarDays size={20} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#4E4E4E', lineHeight: 1.2 }}>
                      Periodo:
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: '#607F99', marginTop: 2, lineHeight: 1.2 }}>
                      Del {formatIsoToLatam(dateFrom)} al {formatIsoToLatam(dateTo)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabla central dinámica (alineación vertical centrada en todas las celdas) */}
              <div
                style={{
                  flex: 1,
                  border: '1px solid #dbe4ee',
                  borderRadius: 10,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
                  <thead>
                    <tr style={{ background: '#0768C4', color: '#ffffff' }}>
                      <th style={{ padding: '9px 10px', textAlign: 'center', verticalAlign: 'middle', width: 64, fontWeight: 800 }}>N.º</th>
                      <th style={{ padding: '9px 12px', textAlign: 'left', verticalAlign: 'middle', width: '27%', fontWeight: 800 }}>
                        Hito / Actividad
                      </th>
                      <th style={{ padding: '9px 10px', textAlign: 'center', verticalAlign: 'middle', width: 108, fontWeight: 800 }}>
                        Fecha límite
                      </th>
                      <th style={{ padding: '9px 12px', textAlign: 'left', verticalAlign: 'middle', width: '26%', fontWeight: 800 }}>
                        Entregable (evidencia)
                      </th>
                      <th style={{ padding: '9px 12px', textAlign: 'left', verticalAlign: 'middle', fontWeight: 800 }}>
                        Pautas para el cumplimiento
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {includedItems.map((it, idx) => (
                      <tr
                        key={it.id}
                        style={{
                          background: idx % 2 === 0 ? '#f8fafc' : '#ffffff',
                          borderBottom: '1px solid #e2e8f0',
                        }}
                      >
                        <td style={{ padding: '10px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '4px 9px',
                              borderRadius: 6,
                              background: '#e0ecfa',
                              color: '#0768C4',
                              fontWeight: 800,
                              fontSize: 11,
                              lineHeight: 1.1,
                            }}
                          >
                            {it.codigo}
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px', verticalAlign: 'middle' }}>
                          <div style={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.3 }}>{it.titulo}</div>
                          {it.descripcion && (
                            <div style={{ fontSize: 10.5, color: '#607F99', marginTop: 2, lineHeight: 1.25 }}>
                              {it.descripcion}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px', textAlign: 'center', verticalAlign: 'middle' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '4px 9px',
                              borderRadius: 6,
                              background: '#FCEFF0',
                              color: '#D9142F',
                              fontWeight: 800,
                              fontSize: 11,
                              lineHeight: 1.1,
                            }}
                          >
                            {formatIsoToLatam(it.fechaLimite)}
                          </span>
                        </td>
                        <td style={{ padding: '10px 12px', color: '#334155', verticalAlign: 'middle', lineHeight: 1.35 }}>
                          {it.entregable}
                        </td>
                        <td style={{ padding: '10px 12px', color: '#0768C4', verticalAlign: 'middle', lineHeight: 1.35 }}>
                          <a
                            href={`#agenda-corte-hoja-${Math.floor(idx / 2) + 2}`}
                            onClick={(e) => {
                              e.preventDefault();
                              setPreviewPageIdx(Math.floor(idx / 2) + 1);
                            }}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '5px 11px',
                              borderRadius: 7,
                              background: '#eff6ff',
                              border: '1px solid #bfdbfe',
                              color: '#0768C4',
                              fontWeight: 700,
                              fontSize: 11,
                              cursor: 'pointer',
                              textDecoration: 'none',
                            }}
                          >
                            Ver pautas detalladas en pág. {Math.floor(idx / 2) + 2} →
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Franja inferior: Importante (#FCEFF0) con SVG exacto del PPTX + Línea roja + HORARIO DE CORTE */}
              <div
                style={{
                  background: '#FCEFF0',
                  borderRadius: 12,
                  padding: '12px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                  <svg
                    width="26"
                    height="18"
                    viewBox="0 0 4125.1 2784.2"
                    fill="#4E4E4E"
                    aria-hidden="true"
                    style={{ display: 'block', flexShrink: 0 }}
                  >
                    <path d="M 2878.355469 2252.839844 C 2878.355469 2323.730469 2830.96875 2359.140625 2810.605469 2371.082031 C 2790.21875 2383.050781 2736.203125 2407.058594 2674.3125 2372.417969 L 1484.675781 1706.03125 L 1484.675781 851.90625 L 2682.882812 287.46875 C 2726.125 267.046875 2774.246094 270.082031 2814.722656 295.730469 C 2855.144531 321.375 2878.355469 363.574219 2878.355469 411.460938 Z M 935.332031 2442.640625 C 935.332031 2510.050781 880.492188 2564.902344 813.070312 2564.902344 C 745.648438 2564.902344 690.808594 2510.050781 690.808594 2442.640625 L 690.808594 1923.433594 L 935.332031 1923.433594 Z M 274.128906 1512.230469 L 274.128906 1039.09375 C 274.128906 963.523438 335.621094 902.03125 411.195312 902.03125 L 1210.546875 902.03125 L 1210.546875 1649.300781 L 411.195312 1649.300781 C 335.621094 1649.300781 274.128906 1587.8125 274.128906 1512.230469 Z M 2961.558594 64.242188 C 2841.976562 -11.609375 2694.136719 -20.835938 2566.046875 39.46875 L 1316.929688 627.898438 L 411.195312 627.898438 C 184.460938 627.898438 0 812.367188 0 1039.09375 L 0 1512.230469 C 0 1738.980469 184.460938 1923.433594 411.195312 1923.433594 L 471.507812 1923.433594 L 471.507812 2442.640625 C 471.507812 2630.96875 624.726562 2784.199219 813.070312 2784.199219 C 1001.417969 2784.199219 1154.640625 2630.96875 1154.640625 2442.640625 L 1154.640625 1923.433594 L 1311.820312 1923.433594 L 2540.34375 2611.589844 C 2603.507812 2646.949219 2672.457031 2664.621094 2741.367188 2664.621094 C 2812.886719 2664.621094 2884.351562 2645.589844 2949.179688 2607.601562 C 3076.476562 2532.988281 3152.484375 2400.371094 3152.484375 2252.839844 L 3152.484375 411.460938 C 3152.484375 269.871094 3081.117188 140.078125 2961.558594 64.242188" />
                    <path d="M 4015.472656 1240.296875 L 3484.476562 1240.296875 C 3423.914062 1240.296875 3374.816406 1289.398438 3374.816406 1349.949219 C 3374.816406 1410.507812 3423.914062 1459.597656 3484.476562 1459.597656 L 4015.472656 1459.597656 C 4076.011719 1459.597656 4125.105469 1410.507812 4125.105469 1349.949219 C 4125.105469 1289.398438 4076.011719 1240.296875 4015.472656 1240.296875" />
                    <path d="M 3898.925781 2256.800781 L 3478.761719 2014.210938 C 3426.308594 1983.882812 3359.242188 2001.890625 3328.976562 2054.339844 C 3298.707031 2106.78125 3316.675781 2173.839844 3369.105469 2204.121094 L 3789.269531 2446.710938 C 3806.535156 2456.703125 3825.382812 2461.429688 3843.988281 2461.429688 C 3881.90625 2461.429688 3918.75 2441.757812 3939.058594 2406.582031 C 3969.328125 2354.140625 3951.355469 2287.078125 3898.925781 2256.800781" />
                    <path d="M 3407.183594 700.40625 C 3420.066406 700.40625 3433.195312 698.117188 3445.980469 693.285156 L 3899.695312 521.578125 C 3956.316406 500.136719 3984.894531 436.851562 3963.453125 380.214844 C 3942.039062 323.613281 3878.914062 295.035156 3822.074219 316.476562 L 3368.335938 488.167969 C 3311.714844 509.613281 3283.160156 572.898438 3304.601562 629.527344 C 3321.199219 673.394531 3362.90625 700.40625 3407.183594 700.40625" />
                  </svg>
                  <span style={{ fontSize: 15.5, fontWeight: 800, color: '#4E4E4E', lineHeight: 1.2 }}>
                    Importante:
                  </span>
                </div>

                <div style={{ flex: 1, minWidth: 0, fontSize: 11, color: '#607F99', lineHeight: 1.35, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div>{config.importanteNota1}</div>
                  {config.importanteLinkTexto && (() => {
                    const resolvedHref = normalizeExternalUrl(config.importanteLinkUrl, config.importanteLinkTexto);
                    return (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '3px 0' }}>
                        <Link2 size={12} color="#0B57AD" />
                        {resolvedHref ? (
                          <a
                            href={resolvedHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#0B57AD', fontWeight: 800, textDecoration: 'none' }}
                          >
                            {config.importanteLinkTexto}
                          </a>
                        ) : (
                          <span style={{ color: '#0B57AD', fontWeight: 800 }}>{config.importanteLinkTexto}</span>
                        )}
                      </div>
                    );
                  })()}
                  <div>{config.importanteNota2}</div>
                </div>

                <div style={{ width: 2, height: 42, background: '#F41836', flexShrink: 0 }} />

                <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, color: '#607F99', marginBottom: 6, lineHeight: 1.1 }}>
                    HORARIO DE CORTE:
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {config.horariosEmision.map((hora, i) => (
                      <span
                        key={i}
                        style={{
                          background: '#FFFFFF',
                          color: '#607F99',
                          fontWeight: 800,
                          fontSize: 11,
                          padding: '5px 12px',
                          borderRadius: 6,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          lineHeight: 1.1,
                        }}
                      >
                        {hora}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hojas 2+: Detalle de Pautas para el cumplimiento (2 tarjetas por lámina 16:9) */}
          {detailChunks.map((chunk, chunkIdx) => (
            <div
              key={chunkIdx}
              style={{
                display: activeTab === 'preview' && safePreviewPageIdx === chunkIdx + 1 ? 'flex' : 'none',
                justifyContent: 'center',
              }}
            >
              <div
                ref={(el) => {
                  detailSlideRefs.current[chunkIdx] = el;
                }}
                style={{
                  width: 1060,
                  minHeight: 596,
                  position: 'relative',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  padding: '30px 38px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  color: '#4E4E4E',
                  fontFamily: "'Inter', 'DM Sans', system-ui, -apple-system, sans-serif",
                  overflow: 'hidden',
                }}
              >
                {/* Mismos acentos rojos */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: 15,
                    height: 60,
                    background: '#F41836',
                    borderBottomRightRadius: 10,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    width: 320,
                    height: 8,
                    background: '#F41836',
                    borderTopRightRadius: 6,
                  }}
                />

                {/* Mismo encabezado exacto */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 18, minHeight: 56 }}>
                  <div
                    style={{
                      width: 225,
                      height: 54,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-start',
                    }}
                  >
                    {config.logoDataUrl ? (
                      <img
                        src={config.logoDataUrl}
                        alt={config.entidadNombre}
                        style={{
                          maxWidth: '100%',
                          maxHeight: 52,
                          objectFit: 'contain',
                          objectPosition: 'left center',
                          display: 'block',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: 46,
                          padding: '0 12px',
                          borderRadius: 6,
                          background: '#f8fafc',
                          border: '1px dashed #cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 700,
                          color: '#607F99',
                          textAlign: 'center',
                          lineHeight: 1.2,
                        }}
                      >
                        {config.entidadNombre}
                      </div>
                    )}
                  </div>
                  <div style={{ width: 2, height: 48, background: '#F41836', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div
                      style={{
                        fontSize: 20,
                        fontWeight: 900,
                        color: '#0768C4',
                        letterSpacing: '-0.01em',
                        lineHeight: 1.2,
                      }}
                    >
                      {config.tituloPrincipal}
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#607F99',
                        marginTop: 3,
                        lineHeight: 1.2,
                      }}
                    >
                      {config.subtitulo}
                    </div>
                  </div>
                </div>

                {/* Tablero central: 2 tarjetas lado a lado */}
                <div
                  style={{
                    flex: 1,
                    display: 'grid',
                    gridTemplateColumns: chunk.length === 1 ? '1fr' : '1fr 1fr',
                    gap: 18,
                    alignItems: 'stretch',
                  }}
                >
                  {chunk.map((it) => (
                    <div
                      key={it.id}
                      style={{
                        border: '1px solid #cbd5e1',
                        borderRadius: 12,
                        overflow: 'hidden',
                        background: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-start',
                      }}
                    >
                      {/* Cabecera azul de tarjeta */}
                      <div
                        style={{
                          background: '#0d4e96',
                          color: '#ffffff',
                          padding: '9px 14px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span
                          style={{
                            background: '#dbeafe',
                            color: '#0d4e96',
                            fontWeight: 900,
                            fontSize: 12,
                            padding: '3px 10px',
                            borderRadius: 6,
                            flexShrink: 0,
                            lineHeight: 1.1,
                          }}
                        >
                          {it.codigo}
                        </span>
                        <span style={{ color: 'rgba(255,255,255,0.45)', fontWeight: 400, lineHeight: 1 }}>|</span>
                        <span style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.2 }}>
                          {it.titulo}
                        </span>
                      </div>

                      {/* Lista de pautas (sin subtítulo redundante, texto arriba) */}
                      <div style={{ padding: '12px 16px', flex: 1 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {it.pautas.map((p, pIdx) => {
                            const colonIdx = p.indexOf(':');
                            const hasPrefix = colonIdx > 0 && colonIdx < 48;
                            const prefix = hasPrefix ? p.slice(0, colonIdx + 1) : '';
                            const body = hasPrefix ? p.slice(colonIdx + 1) : p;
                            const IconComp =
                              pIdx % 4 === 0
                                ? FileText
                                : pIdx % 4 === 1
                                ? FileSpreadsheet
                                : pIdx % 4 === 2
                                ? CalendarDays
                                : Link2;
                            return (
                              <div
                                key={pIdx}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 12,
                                  paddingBottom: pIdx < it.pautas.length - 1 ? 9 : 0,
                                  borderBottom: pIdx < it.pautas.length - 1 ? '1px solid #f1f5f9' : 'none',
                                }}
                              >
                                <div
                                  style={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: 8,
                                    background: '#e0ecfa',
                                    color: '#0d4e96',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <IconComp size={17} />
                                </div>
                                <div style={{ fontSize: 11.4, color: '#334155', lineHeight: 1.3 }}>
                                  {hasPrefix && <strong style={{ color: '#0f172a' }}>{prefix}</strong>}
                                  {body}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Franja inferior Hoja 2: Declaración de responsabilidad | Mecanismo de entrega */}
                <div
                  style={{
                    background: '#FCEFF0',
                    borderRadius: 12,
                    padding: '9px 18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                  }}
                >
                  <div style={{ flex: 1.25, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ShieldCheck size={22} color="#0f172a" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: 10.5, color: '#334155', lineHeight: 1.25 }}>
                      <strong style={{ color: '#0f172a' }}>Declaración de responsabilidad:</strong>{' '}
                      {config.declaracionResponsabilidad}
                    </div>
                  </div>
                  <div style={{ width: 2, height: 34, background: '#F41836', flexShrink: 0 }} />
                  <div style={{ flex: 1.1, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FolderOpen size={22} color="#0f172a" style={{ flexShrink: 0 }} />
                    <div style={{ fontSize: 10.5, color: '#334155', lineHeight: 1.25 }}>
                      <strong style={{ color: '#0f172a' }}>Mecanismo de entrega:</strong>{' '}
                      {config.mecanismoEntregaDefault}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer de Acciones */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 20px',
            borderTop: '1px solid #e2e8f0',
            background: '#ffffff',
          }}
        >
          <span style={{ fontSize: 12, color: '#64748b' }}>
            {includedItems.length} {includedItems.length === 1 ? 'ítem incluido' : 'ítems incluidos'} · El diseño visual final se ajustará a tu plantilla PPTX.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button type="button" className="btn secondary" onClick={onClose}>
              Cerrar
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled={includedItems.length === 0 || exporting !== null}
              onClick={() => {
                if (activeTab !== 'preview') setActiveTab('preview');
                setTimeout(handleDownloadPng, 60);
              }}
            >
              <FileImage size={15} />
              <span>{exporting === 'png' ? 'Generando PNG...' : 'Descargar PNG'}</span>
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={includedItems.length === 0 || exporting !== null}
              onClick={() => {
                if (activeTab !== 'preview') setActiveTab('preview');
                setTimeout(handleDownloadPdf, 60);
              }}
            >
              <FileText size={15} />
              <span>{exporting === 'pdf' ? 'Generando PDF...' : 'Descargar PDF (16:9)'}</span>
            </button>
            <button
              type="button"
              className="btn secondary"
              disabled
              title="Se habilitará al adecuar tu plantilla PPTX editable"
              style={{ opacity: 0.6, cursor: 'not-allowed' }}
            >
              <Presentation size={15} />
              <span>PPTX (próximamente)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
