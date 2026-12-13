import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Download,
  FileSpreadsheet,
  Info,
  ListChecks,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import './ExcelImportModal.css';

export interface ExcelHeaderSpec {
  key: string;
  label: string;
  required: boolean;
  description: string;
  example?: string;
}

export interface ExcelParseResult<T> {
  rows: T[];
  sheetName?: string;
  warnings?: string[];
}

export interface ExcelImportModalProps<T> {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  templateLabel?: string;
  onDownloadTemplate: () => Promise<void> | void;
  columns: ExcelHeaderSpec[];
  notes?: string[];
  onParseFile: (file: File) => Promise<ExcelParseResult<T>>;
  onConfirmImport: (rows: T[], file: File) => Promise<void> | void;
  getRowCells: (row: T) => Record<string, string | number | null | undefined>;
  accept?: string;
}

export function ExcelImportModal<T>({
  open,
  onClose,
  title,
  subtitle = 'Descarga la plantilla oficial, completa tus datos en Excel y previsualiza los registros antes de importar.',
  templateLabel = 'Descargar plantilla',
  onDownloadTemplate,
  columns,
  notes = [],
  onParseFile,
  onConfirmImport,
  getRowCells,
  accept = '.xlsx,.xlsm',
}: ExcelImportModalProps<T>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'upload' | 'preview'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<T[]>([]);
  const [sheetName, setSheetName] = useState<string>('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [parsing, setParsing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [headersModalOpen, setHeadersModalOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  if (!open) return null;

  const resetState = () => {
    setStep('upload');
    setSelectedFile(null);
    setParsedRows([]);
    setSheetName('');
    setWarnings([]);
    setErrorMsg('');
    setParsing(false);
    setConfirming(false);
    setDragOver(false);
  };

  const handleClose = () => {
    resetState();
    setHeadersModalOpen(false);
    onClose();
  };

  const processFile = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg('');
    setWarnings([]);
    setSelectedFile(file);
    setParsing(true);
    try {
      const result = await onParseFile(file);
      setParsedRows(result.rows || []);
      setSheetName(result.sheetName || '');
      const nextWarnings = [...(result.warnings || [])];
      if (!result.rows || result.rows.length === 0) {
        nextWarnings.push(
          'El archivo no contiene filas con datos (posiblemente es la plantilla vacía sin registros llenados).'
        );
      }
      setWarnings(nextWarnings);
      setStep('preview');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo leer el archivo Excel.');
    } finally {
      setParsing(false);
    }
  };

  const handleConfirm = async () => {
    if (!selectedFile || parsedRows.length === 0 || confirming) return;
    setConfirming(true);
    setErrorMsg('');
    try {
      await onConfirmImport(parsedRows, selectedFile);
      handleClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ocurrió un error al importar los registros.');
    } finally {
      setConfirming(false);
    }
  };

  const previewLimit = 50;
  const visibleRows = parsedRows.slice(0, previewLimit);

  const modalContent = (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !confirming) handleClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(15, 23, 42, 0.52)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="xli-v1"
        aria-label={headersModalOpen ? 'Cabeceras de archivo Excel' : title}
        style={{
          width: '100%',
          maxWidth: headersModalOpen ? 640 : step === 'preview' ? 960 : 640,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          boxShadow: '0 20px 40px rgba(15, 23, 42, 0.18)',
          overflow: 'hidden',
          contain: 'layout style paint',
          fontFamily: "var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif)",
          color: '#132344',
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
            padding: '20px 26px',
            borderBottom: '1px solid #e2e8f0',
            background: '#f8fafc',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {headersModalOpen ? (
              <button
                type="button"
                onClick={() => setHeadersModalOpen(false)}
                aria-label="Volver a importación"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  fontFamily: 'inherit',
                }}
              >
                <ArrowLeft size={16} />
              </button>
            ) : (
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: '#e0f2fe',
                  color: '#0369a1',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <FileSpreadsheet size={21} />
              </div>
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.25 }}>
                {headersModalOpen ? 'Cabeceras de archivo Excel' : title}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: 13.5, color: '#64748b', lineHeight: 1.45 }}>
                {headersModalOpen
                  ? 'Columnas oficiales de la plantilla y formato esperado para cada campo.'
                  : subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={headersModalOpen ? () => setHeadersModalOpen(false) : handleClose}
            aria-label="Cerrar"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              background: '#ffffff',
              color: '#64748b',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              fontFamily: 'inherit',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Cuerpo */}
        {headersModalOpen ? (
          <>
            <div className="xli-scroll" style={{ padding: '22px 26px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {columns.map((col) => (
                <div
                  key={col.key}
                  style={{
                    paddingBottom: 12,
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>{col.label}</span>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: col.required ? '#fee2e2' : '#f1f5f9',
                        color: col.required ? '#b91c1c' : '#475569',
                      }}
                    >
                      {col.required ? 'Requerido' : 'Opcional'}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: '#475569', lineHeight: 1.55 }}>
                    {col.description}
                  </p>
                  {col.example && (
                    <p style={{ margin: '5px 0 0', fontSize: 12, color: '#64748b' }}>
                      Ejemplo: <b>{col.example}</b>
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div
              style={{
                padding: '16px 26px',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                background: '#f8fafc',
              }}
            >
              <button
                type="button"
                onClick={() => setHeadersModalOpen(false)}
                style={{
                  height: 38,
                  padding: '0 18px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                Volver
              </button>
            </div>
          </>
        ) : (
          <div className="xli-scroll" style={{ padding: '24px 26px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Barra superior: enlace de descarga */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 600, color: '#334155' }}>
                {step === 'upload'
                  ? 'Paso 1: Selecciona tu archivo Excel (.xlsx)'
                  : `Paso 2: Vista previa${sheetName ? ` · Hoja "${sheetName}"` : ''}`}
              </span>
              <button
                type="button"
                onClick={() => void onDownloadTemplate()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  border: '1px solid #bbf7d0',
                  background: '#f0fdf4',
                  color: '#15803d',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontFamily: 'inherit',
                }}
              >
                <Download size={14} />
                <span>{templateLabel}</span>
              </button>
            </div>

            {step === 'upload' ? (
              <>
                <input
                  ref={inputRef}
                  type="file"
                  accept={accept}
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    void processFile(f);
                  }}
                />
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const f = e.dataTransfer.files?.[0];
                    void processFile(f);
                  }}
                  style={{
                    width: '100%',
                    minHeight: 168,
                    borderRadius: 12,
                    border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`,
                    background: dragOver ? '#eff6ff' : '#f8fafc',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    padding: 24,
                    cursor: parsing ? 'wait' : 'pointer',
                    transition: 'border-color 0.2s, background 0.2s',
                  }}
                >
                  {parsing ? (
                    <>
                      <Loader2 size={28} color="#2563eb" style={{ animation: 'spin 1s linear infinite' }} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>
                        Leyendo y validando archivo Excel...
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload size={28} color="#475569" />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}>
                        {selectedFile ? selectedFile.name : 'Selecciona o arrastra tu archivo Excel aquí'}
                      </span>
                      <span style={{ fontSize: 12, color: '#64748b' }}>
                        Formato compatible: {accept}
                      </span>
                    </>
                  )}
                </button>

                {errorMsg && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      fontSize: 12.5,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Barra de acciones del Paso 1 */}
                <div
                  style={{
                    marginTop: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setHeadersModalOpen(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 36,
                      padding: '0 14px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      color: '#1e293b',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <ListChecks size={15} />
                    <span>Ver cabeceras de plantilla</span>
                  </button>

                  <button
                    type="button"
                    disabled={parsing}
                    onClick={() => inputRef.current?.click()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      height: 36,
                      padding: '0 16px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: parsing ? 'wait' : 'pointer',
                    }}
                  >
                    <Upload size={15} />
                    <span>Subir tu archivo Excel</span>
                  </button>
                </div>

                {/* Sección Recuerda */}
                {notes.length > 0 && (
                  <div
                    style={{
                      marginTop: 18,
                      padding: '12px 14px',
                      borderRadius: 10,
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#0f172a',
                        marginBottom: 6,
                      }}
                    >
                      <Info size={14} color="#2563eb" />
                      <span>Recuerda</span>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
                      {notes.map((n, idx) => (
                        <li key={idx}>{n}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Paso 2: Previsualización */}
                {warnings.length > 0 && (
                  <div
                    style={{
                      marginBottom: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      color: '#92400e',
                      fontSize: 12.5,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <AlertTriangle size={15} style={{ marginTop: 2, flexShrink: 0 }} />
                    <div>{warnings.join(' · ')}</div>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    marginBottom: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <p style={{ margin: 0, fontSize: 13, color: '#334155' }}>
                    Mostrando <b>{visibleRows.length}</b> de <b>{parsedRows.length}</b> registro(s) en el archivo{' '}
                    <b>{selectedFile?.name}</b>. ¿Los datos se ven correctos?
                  </p>
                  <button
                    type="button"
                    onClick={() => setHeadersModalOpen(true)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#2563eb',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Ver cabeceras de plantilla
                  </button>
                </div>

                <div
                  className="xli-scroll"
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    overflow: 'auto',
                    maxHeight: 320,
                    background: '#ffffff',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', position: 'sticky', top: 0, zIndex: 1 }}>
                        {columns.map((col) => (
                          <th
                            key={col.key}
                            style={{
                              textAlign: 'left',
                              padding: '12px 16px',
                              fontSize: 12,
                              fontWeight: 700,
                              color: '#1e293b',
                              borderBottom: '1px solid #e2e8f0',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {col.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={columns.length}
                            style={{
                              padding: '32px 20px',
                              textAlign: 'center',
                              fontSize: 13,
                              color: '#64748b',
                            }}
                          >
                            No hay registros con datos para mostrar en esta vista previa. Completa al menos una fila en Excel y vuelve a subir el archivo.
                          </td>
                        </tr>
                      ) : (
                        visibleRows.map((row, idx) => {
                          const cells = getRowCells(row);
                          return (
                            <tr
                              key={idx}
                              style={{ background: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}
                            >
                              {columns.map((col) => {
                                const rawVal = cells[col.key];
                                const text =
                                  rawVal === null || rawVal === undefined || rawVal === '' ? '—' : String(rawVal);
                                return (
                                  <td
                                    key={col.key}
                                    style={{
                                      padding: '10px 16px',
                                      borderBottom: '1px solid #f1f5f9',
                                      color: text === '—' ? '#94a3b8' : '#334155',
                                      whiteSpace: 'nowrap',
                                      maxWidth: 260,
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                    }}
                                    title={text}
                                  >
                                    {text}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {errorMsg && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      fontSize: 12.5,
                    }}
                  >
                    {errorMsg}
                  </div>
                )}

                <div
                  style={{
                    marginTop: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    disabled={confirming}
                    onClick={() => {
                      resetState();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 36,
                      padding: '0 14px',
                      borderRadius: 8,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#334155',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: confirming ? 'not-allowed' : 'pointer',
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>No, intentar de nuevo</span>
                  </button>

                  <button
                    type="button"
                    disabled={confirming || parsedRows.length === 0}
                    onClick={() => void handleConfirm()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 36,
                      padding: '0 16px',
                      borderRadius: 8,
                      border: 'none',
                      background: parsedRows.length === 0 ? '#94a3b8' : '#2563eb',
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: parsedRows.length === 0 ? 'not-allowed' : confirming ? 'wait' : 'pointer',
                    }}
                  >
                    {confirming ? (
                      <>
                        <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Importando...</span>
                      </>
                    ) : (
                      <>
                        <Check size={15} />
                        <span>Sí, proceder con la importación</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
