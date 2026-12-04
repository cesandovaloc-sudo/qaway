import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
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
      if (!result.rows || result.rows.length === 0) {
        setErrorMsg('No se encontraron registros válidos en el archivo seleccionado.');
        setParsing(false);
        return;
      }
      setParsedRows(result.rows);
      setSheetName(result.sheetName || '');
      setWarnings(result.warnings || []);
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

  return (
    <>
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !confirming) handleClose();
        }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1200,
          background: 'rgba(15, 23, 42, 0.48)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 16,
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          style={{
            width: '100%',
            maxWidth: step === 'preview' ? 920 : 620,
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            background: '#ffffff',
            borderRadius: 14,
            border: '1px solid #e2e8f0',
            boxShadow: '0 24px 48px rgba(15, 23, 42, 0.18)',
            overflow: 'hidden',
          }}
        >
          {/* Cabecera */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '16px 20px',
              borderBottom: '1px solid #e2e8f0',
              background: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: '#e0f2fe',
                  color: '#0369a1',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <FileSpreadsheet size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{title}</h2>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>{subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Cerrar"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                color: '#64748b',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Cuerpo */}
          <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
            {/* Barra superior: enlace de descarga */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 14,
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 600, color: '#334155' }}>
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
                  border: 'none',
                  background: 'transparent',
                  color: '#15803d',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '4px 6px',
                  borderRadius: 6,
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
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    overflow: 'auto',
                    maxHeight: 320,
                    background: '#ffffff',
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', position: 'sticky', top: 0, zIndex: 1 }}>
                        {columns.map((col) => (
                          <th
                            key={col.key}
                            style={{
                              textAlign: 'left',
                              padding: '9px 12px',
                              fontSize: 11.5,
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
                      {visibleRows.map((row, idx) => {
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
                                    padding: '8px 12px',
                                    borderBottom: '1px solid #f1f5f9',
                                    color: text === '—' ? '#94a3b8' : '#334155',
                                    whiteSpace: 'nowrap',
                                    maxWidth: 240,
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
                      })}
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
                    disabled={confirming}
                    onClick={() => void handleConfirm()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 36,
                      padding: '0 16px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#2563eb',
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: confirming ? 'wait' : 'pointer',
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
        </div>
      </div>

      {/* Submodal: Cabeceras de archivo Excel */}
      {headersModalOpen && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHeadersModalOpen(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(15, 23, 42, 0.56)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cabeceras de archivo Excel"
            style={{
              width: '100%',
              maxWidth: 600,
              maxHeight: '84vh',
              display: 'flex',
              flexDirection: 'column',
              background: '#ffffff',
              borderRadius: 14,
              border: '1px solid #e2e8f0',
              boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid #e2e8f0',
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>
                Cabeceras de archivo Excel
              </h3>
              <button
                type="button"
                onClick={() => setHeadersModalOpen(false)}
                aria-label="Cerrar cabeceras"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: 4,
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {columns.map((col) => (
                <div
                  key={col.key}
                  style={{
                    paddingBottom: 12,
                    borderBottom: '1px solid #f1f5f9',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{col.label}</span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '1px 7px',
                        borderRadius: 999,
                        background: col.required ? '#fee2e2' : '#f1f5f9',
                        color: col.required ? '#b91c1c' : '#475569',
                      }}
                    >
                      {col.required ? 'Requerido' : 'Opcional'}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>
                    {col.description}
                  </p>
                  {col.example && (
                    <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#64748b' }}>
                      Ejemplo: <b>{col.example}</b>
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div
              style={{
                padding: '12px 20px',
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
                  height: 34,
                  padding: '0 16px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
