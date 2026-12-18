import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react'
import {
  downloadCredentialsWorkbook,
  downloadStudentsTemplate,
  parseStudentsExcel,
  STUDENT_EXCEL_HEADERS,
  type ParsedStudentsExcel,
} from '@/lib/services/studentsExcel'
import {
  importStudentsInBatches,
  type StudentImportResult,
  type StudentQuota,
} from '@/lib/services/studentQuota'

interface StudentsImportModalProps {
  open: boolean
  onClose: () => void
  tenantId: string
  empresaName: string
  quota: StudentQuota | null
  onImported: () => void
}

type ImportStep = 'upload' | 'preview' | 'result'

export default function StudentsImportModal({
  open,
  onClose,
  tenantId,
  empresaName,
  quota,
  onImported,
}: StudentsImportModalProps) {
  const [step, setStep] = useState<ImportStep>('upload')
  const [parsed, setParsed] = useState<ParsedStudentsExcel | null>(null)
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState({ processed: 0, total: 0 })
  const [result, setResult] = useState<StudentImportResult | null>(null)
  const [error, setError] = useState('')
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [downloadingCreds, setDownloadingCreds] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setStep('upload')
      setParsed(null)
      setParsing(false)
      setImporting(false)
      setProgress({ processed: 0, total: 0 })
      setResult(null)
      setError('')
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !importing) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, importing, onClose])

  if (!open) return null

  const quotaLabel = quota
    ? quota.max === null
      ? `${quota.used} estudiantes · sin límite`
      : `${quota.used} de ${quota.max} cupos usados`
    : ''

  const parsedCount = parsed?.rows.length || 0
  const invalidCount = parsed?.invalidRows.length || 0
  const cupoRestante = quota && quota.max !== null ? quota.remaining ?? 0 : null
  const importables = cupoRestante === null ? parsedCount : Math.min(parsedCount, Math.max(0, cupoRestante))
  const sinCupo = cupoRestante !== null && cupoRestante <= 0

  async function handleDownloadTemplate() {
    setDownloadingTemplate(true)
    setError('')
    try {
      await downloadStudentsTemplate({ empresaName, quotaLabel })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar la plantilla.')
    } finally {
      setDownloadingTemplate(false)
    }
  }

  async function handleFile(file: File | null | undefined) {
    if (!file) return
    setError('')
    setResult(null)
    setParsing(true)
    try {
      const data = await parseStudentsExcel(file)
      setParsed(data)
      setStep('preview')
    } catch (err) {
      setParsed(null)
      setError(err instanceof Error ? err.message : 'No se pudo leer el archivo Excel.')
    } finally {
      setParsing(false)
    }
  }

  function resetToUpload() {
    setStep('upload')
    setParsed(null)
    setError('')
    setResult(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleImport() {
    if (!parsed || importing) return
    if (sinCupo || importables <= 0) {
      setError('No hay cupo disponible para importar estudiantes en esta empresa.')
      return
    }
    setImporting(true)
    setError('')
    setProgress({ processed: 0, total: parsed.rows.length })
    try {
      const res = await importStudentsInBatches({
        tenantId,
        students: parsed.rows.map((row) => ({
          full_name: row.full_name,
          email: row.email,
          phone: row.phone,
          password: row.password,
        })),
        onProgress: (processed, total) => setProgress({ processed, total }),
      })
      const invalidSkipped = parsed.invalidRows.map((row) => ({
        full_name: row.full_name,
        email: row.email,
        reason: `${row.reason} (fila ${row.rowNumber})`,
      }))
      setResult({
        created: res.created,
        skipped: [...res.skipped, ...invalidSkipped],
        quota: res.quota,
      })
      setStep('result')
      onImported()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la importación.')
    } finally {
      setImporting(false)
    }
  }

  async function handleDownloadCredentials() {
    if (!result || downloadingCreds) return
    setDownloadingCreds(true)
    setError('')
    try {
      await downloadCredentialsWorkbook({
        empresaName,
        created: result.created,
        skipped: result.skipped,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el Excel de credenciales.')
    } finally {
      setDownloadingCreds(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !importing) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Importar estudiantes desde Excel"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] bg-[#f8fafc] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f1fd] text-[#1557c0]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0f172a]">Importar estudiantes desde Excel</h2>
              <p className="mt-0.5 text-xs text-[#64748b]">
                Plantilla oficial .xlsx con el diseño de marca Qaway · {empresaName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#64748b] transition hover:text-[#0f172a] disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'upload' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748b]">Cupo de estudiantes</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0f172a]">
                    {quota
                      ? quota.max === null
                        ? `${quota.used} estudiantes · Sin límite`
                        : `${quota.used} de ${quota.max} estudiantes usados${quota.defaulted ? ' (cupo por defecto)' : ''}`
                      : 'Consultando cupo...'}
                  </p>
                </div>
                {!sinCupo && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadTemplate()}
                    disabled={downloadingTemplate}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1557c0] bg-white px-3.5 text-xs font-semibold text-[#1557c0] transition hover:bg-[#e8f1fd] disabled:opacity-60"
                  >
                    {downloadingTemplate ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Descargar plantilla Excel (.xlsx)
                  </button>
                )}
              </div>

              {sinCupo ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm font-medium text-red-700">
                  Esta empresa alcanzó su cupo de estudiantes. Amplía el límite desde el panel de empresas para poder importar más.
                </div>
              ) : (
                <>
                  <label
                    className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] px-6 py-8 text-center transition hover:border-[#1557c0] hover:bg-[#f0f7ff]"
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xlsm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                      className="hidden"
                      disabled={parsing}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        void handleFile(file)
                      }}
                    />
                    {parsing ? (
                      <>
                        <Loader2 className="h-7 w-7 animate-spin text-[#1557c0]" />
                        <span className="text-sm font-semibold text-[#0f172a]">Leyendo y validando el archivo Excel...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-7 w-7 text-[#1557c0]" />
                        <span className="text-sm font-semibold text-[#0f172a]">
                          Haz clic para seleccionar tu archivo Excel (.xlsx)
                        </span>
                        <span className="text-xs text-[#64748b]">
                          Usa la plantilla oficial descargada. No se acepta CSV.
                        </span>
                      </>
                    )}
                  </label>

                  <div className="rounded-xl border border-[#e2e8f0] bg-white p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748b]">Columnas de la plantilla</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      {STUDENT_EXCEL_HEADERS.map((col) => (
                        <div key={col.key} className="flex items-start gap-2 text-xs">
                          <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${col.required ? 'bg-[#1557c0]' : 'bg-[#cbd5e1]'}`} />
                          <div>
                            <span className="font-semibold text-[#0f172a]">{col.label}</span>
                            <span className="ml-1 text-[#94a3b8]">{col.required ? 'Obligatorio' : 'Opcional'}</span>
                            <p className="mt-0.5 leading-4 text-[#64748b]">{col.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {step === 'preview' && parsed && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748b]">Paso 2 de 2 · Vista previa</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0f172a]">
                    {parsedCount} estudiante{parsedCount === 1 ? '' : 's'} listo{parsedCount === 1 ? '' : 's'} para importar
                    {invalidCount > 0 ? ` · ${invalidCount} fila${invalidCount === 1 ? '' : 's'} con errores` : ''}
                  </p>
                  <p className="text-xs text-[#64748b]">
                    Archivo: {parsed.fileName} · Hoja: {parsed.sheetName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetToUpload}
                  disabled={importing}
                  className="text-xs font-semibold text-[#1557c0] hover:underline disabled:opacity-50"
                >
                  Elegir otro archivo
                </button>
              </div>

              {sinCupo && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  Cupo completo. No se puede importar más estudiantes en esta empresa.
                </div>
              )}

              {!sinCupo && cupoRestante !== null && parsedCount > cupoRestante && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    El cupo disponible es {cupoRestante}. Se importarán hasta {cupoRestante} estudiante{cupoRestante === 1 ? '' : 's'}; las demás filas se omitirán por cupo.
                  </span>
                </div>
              )}

              {parsedCount > 0 && (
                <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                      <tr>
                        <th className="px-3 py-2">Fila</th>
                        <th className="px-3 py-2">Nombre completo</th>
                        <th className="px-3 py-2">Correo electrónico</th>
                        <th className="px-3 py-2">Teléfono</th>
                        <th className="px-3 py-2">Contraseña</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {parsed.rows.slice(0, 8).map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="px-3 py-2 text-[#94a3b8]">{row.rowNumber}</td>
                          <td className="px-3 py-2 font-semibold text-[#0f172a]">{row.full_name}</td>
                          <td className="px-3 py-2 text-[#334155]">{row.email}</td>
                          <td className="px-3 py-2 text-[#334155]">{row.phone || '—'}</td>
                          <td className="px-3 py-2 text-[#64748b]">{row.password ? 'Definida en archivo' : 'Se generará'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsedCount > 8 && (
                    <p className="border-t border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-center text-xs text-[#64748b]">
                      + {parsedCount - 8} estudiante{parsedCount - 8 === 1 ? '' : 's'} más en el archivo
                    </p>
                  )}
                </div>
              )}

              {parsedCount === 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
                  El archivo no tiene filas válidas para importar. Completa la hoja &quot;Estudiantes&quot; desde la fila 5 y vuelve a subirlo.
                </div>
              )}

              {invalidCount > 0 && (
                <div className="rounded-xl border border-red-200 bg-red-50/60 p-3">
                  <p className="text-xs font-bold text-red-700">Filas con errores (no se importarán)</p>
                  <ul className="mt-2 space-y-1 text-xs text-red-700">
                    {parsed.invalidRows.slice(0, 6).map((row) => (
                      <li key={row.rowNumber}>
                        Fila {row.rowNumber} · {row.full_name || '—'} {row.email ? `(${row.email})` : ''}: {row.reason}
                      </li>
                    ))}
                    {invalidCount > 6 && <li>+ {invalidCount - 6} fila{invalidCount - 6 === 1 ? '' : 's'} más con error</li>}
                  </ul>
                </div>
              )}

              {importing && (
                <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1557c0]">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Importando estudiantes...
                    </span>
                    <span>
                      {progress.processed} de {progress.total}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#dbeafe]">
                    <div
                      className="h-full rounded-full bg-[#1557c0] transition-all"
                      style={{
                        width: `${progress.total > 0 ? Math.round((progress.processed / progress.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[#475569]">
                    No cierres esta ventana mientras se crean las cuentas.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 'result' && result && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-bold text-emerald-800">
                    {result.created.length} estudiante{result.created.length === 1 ? '' : 's'} creado{result.created.length === 1 ? '' : 's'} o incorporado{result.created.length === 1 ? '' : 's'}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    {result.skipped.length > 0
                      ? `${result.skipped.length} fila${result.skipped.length === 1 ? '' : 's'} no importada${result.skipped.length === 1 ? '' : 's'}. Revisa el detalle abajo.`
                      : 'Todas las filas del archivo se importaron correctamente.'}
                  </p>
                  {result.quota && (
                    <p className="mt-1 text-xs font-medium text-[#0f172a]">
                      Cupo actual: {result.quota.used} {result.quota.max === null ? 'estudiantes · sin límite' : `de ${result.quota.max}`}
                    </p>
                  )}
                </div>
              </div>

              {result.created.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-[#e2e8f0]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f8fafc] text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                      <tr>
                        <th className="px-3 py-2">Nombre</th>
                        <th className="px-3 py-2">Correo</th>
                        <th className="px-3 py-2">Contraseña provisional</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e2e8f0]">
                      {result.created.slice(0, 10).map((row, idx) => (
                        <tr key={`${row.email}-${idx}`}>
                          <td className="px-3 py-2 font-semibold text-[#0f172a]">{row.full_name}</td>
                          <td className="px-3 py-2 text-[#334155]">{row.email}</td>
                          <td className="px-3 py-2 font-mono text-[#334155]">
                            {row.provisional_password || 'Usa su contraseña actual'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {result.created.length > 10 && (
                    <p className="border-t border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-center text-xs text-[#64748b]">
                      + {result.created.length - 10} estudiantes más. Descarga el Excel de credenciales para ver todos.
                    </p>
                  )}
                </div>
              )}

              {result.skipped.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                  <p className="text-xs font-bold text-amber-800">Filas no importadas</p>
                  <ul className="mt-2 space-y-1 text-xs text-amber-800">
                    {result.skipped.slice(0, 8).map((row, idx) => (
                      <li key={`${row.email}-${idx}`}>
                        {row.full_name || '—'} {row.email ? `(${row.email})` : ''}: {row.reason}
                      </li>
                    ))}
                    {result.skipped.length > 8 && (
                      <li>+ {result.skipped.length - 8} fila{result.skipped.length - 8 === 1 ? '' : 's'} más</li>
                    )}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 text-xs text-[#475569]">
                Los estudiantes creados tienen contraseña provisional y deberán cambiarla al ingresar.
                Descarga el Excel de credenciales y entrégalo por un canal privado.
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-6 py-4">
          {step === 'upload' && (
            <button type="button" onClick={onClose} className="btn-secondary text-sm">
              Cerrar
            </button>
          )}

          {step === 'preview' && (
            <>
              <button
                type="button"
                onClick={resetToUpload}
                disabled={importing}
                className="btn-secondary text-sm disabled:opacity-50"
              >
                Elegir otro archivo
              </button>
              <button
                type="button"
                onClick={() => void handleImport()}
                disabled={importing || parsedCount === 0 || sinCupo || importables <= 0}
                className="btn-primary inline-flex items-center gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Importando...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Importar {importables} estudiante{importables === 1 ? '' : 's'}
                  </>
                )}
              </button>
            </>
          )}

          {step === 'result' && result && (
            <>
              <button type="button" onClick={onClose} className="btn-secondary text-sm">
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadCredentials()}
                disabled={downloadingCreds}
                className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50"
              >
                {downloadingCreds ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Descargar credenciales (.xlsx)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
