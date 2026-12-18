import type ExcelJS from 'exceljs'

/**
 * Plantilla Excel (.xlsx) e importación de estudiantes de Academy.
 *
 * Reutiliza el diseño de marca del Excel de cronograma de Gestor de Proyectos
 * (mismos colores institucionales, Tabla de Excel con cebras, cabecera
 * inmovilizada, hoja Portada con instrucciones y hoja de datos aparte).
 */

export const STUDENT_EXCEL_HEADERS = [
  {
    key: 'full_name',
    label: 'Nombre completo',
    required: true,
    description: 'Nombre y apellidos del estudiante.',
    example: 'Ana Torres Quispe',
  },
  {
    key: 'email',
    label: 'Correo electrónico',
    required: true,
    description: 'Correo con el que ingresará a Academy. Debe ser único en Qaway Hub.',
    example: 'ana.torres@empresa.com',
  },
  {
    key: 'phone',
    label: 'Teléfono (opcional)',
    required: false,
    description: 'Número de contacto del estudiante.',
    example: '987654321',
  },
  {
    key: 'password',
    label: 'Contraseña inicial (opcional)',
    required: false,
    description: 'Si queda vacía, el sistema genera una contraseña provisional para el estudiante.',
    example: 'ClaveSegura2026',
  },
] as const

export interface StudentExcelRow {
  rowNumber: number
  full_name: string
  email: string
  phone: string | null
  password: string | null
}

export interface StudentExcelInvalidRow {
  rowNumber: number
  full_name: string
  email: string
  reason: string
}

export interface ParsedStudentsExcel {
  fileName: string
  sheetName: string
  rows: StudentExcelRow[]
  invalidRows: StudentExcelInvalidRow[]
  totalRows: number
}

type WorkbookCtor = new () => ExcelJS.Workbook

async function getWorkbookCtor(): Promise<WorkbookCtor> {
  const mod = (await import('exceljs')) as unknown as {
    Workbook?: WorkbookCtor
    default?: { Workbook?: WorkbookCtor } | WorkbookCtor
  }
  if (mod.Workbook) return mod.Workbook
  if (mod.default && typeof mod.default === 'object' && mod.default.Workbook) {
    return mod.default.Workbook
  }
  throw new Error('No se pudo inicializar el motor ExcelJS en el navegador.')
}

const COLOR_TITULO = 'FF0F172A'
const COLOR_BANDA = 'FFE8F1FD'
const COLOR_ENCABEZADO = 'FF1557C0'
const COLOR_BLANCO = 'FFFFFFFF'
const COLOR_TEXTO = 'FF1E293B'
const COLOR_SUAVE = 'FF475569'
const COLOR_BORDE = 'FFCBD5E1'

function relleno(cell: ExcelJS.Cell, argb: string): void {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } }
}

function caja(cell: ExcelJS.Cell, argb = COLOR_BORDE, style: ExcelJS.BorderStyle = 'thin'): void {
  cell.border = {
    top: { style, color: { argb } },
    left: { style, color: { argb } },
    bottom: { style, color: { argb } },
    right: { style, color: { argb } },
  }
}

function fechaArchivo(): string {
  return new Date().toISOString().slice(0, 10)
}

function nombreSeguro(valor: string): string {
  return (
    String(valor ?? '')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Empresa'
  )
}

async function descargarWorkbook(wb: ExcelJS.Workbook, filename: string): Promise<void> {
  const safeName = filename.toLowerCase().endsWith('.xlsx') ? filename : `${filename}.xlsx`
  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = safeName
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export interface StudentTemplateOptions {
  empresaName?: string
  /** Texto visible del cupo, ej. "12 de 100 cupos usados". */
  quotaLabel?: string
}

/**
 * Descarga la plantilla oficial de estudiantes (.xlsx) con el diseño de marca:
 * hoja Portada con instrucciones + hoja Estudiantes en tabla de Excel lista
 * para llenar desde la fila 5.
 */
export async function downloadStudentsTemplate({
  empresaName = 'Qaway Lab',
  quotaLabel = '',
}: StudentTemplateOptions = {}): Promise<void> {
  const Workbook = await getWorkbookCtor()
  const wb = new Workbook()
  wb.creator = 'Qaway Academy'
  wb.created = new Date()

  // ─── Hoja Portada ───
  const portada = wb.addWorksheet('Portada', {
    views: [{ showGridLines: false }],
  })
  portada.columns = [{ width: 26 }, { width: 16 }, { width: 68 }]

  portada.mergeCells('A1:C1')
  for (let col = 1; col <= 3; col++) {
    const cell = portada.getCell(1, col)
    relleno(cell, COLOR_TITULO)
    cell.border = {}
  }
  portada.getCell('A1').value = 'QAWAY ACADEMY · PLANTILLA DE ESTUDIANTES'
  portada.getCell('A1').font = { size: 15, bold: true, color: { argb: COLOR_BLANCO } }
  portada.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' }
  portada.getRow(1).height = 30

  portada.mergeCells('A2:C2')
  for (let col = 1; col <= 3; col++) {
    const cell = portada.getCell(2, col)
    relleno(cell, COLOR_BANDA)
    cell.border = {}
  }
  portada.getCell('A2').value = 'Carga masiva de estudiantes con la plantilla oficial (.xlsx)'
  portada.getCell('A2').font = { size: 10.5, color: { argb: 'FF334155' } }
  portada.getCell('A2').alignment = { vertical: 'middle' }
  portada.getRow(2).height = 22

  portada.getCell('A4').value = 'Empresa'
  portada.getCell('A4').font = { size: 11, bold: true, color: { argb: COLOR_SUAVE } }
  portada.mergeCells('B4:C4')
  portada.getCell('B4').value = empresaName
  portada.getCell('B4').font = { size: 11, bold: true, color: { argb: COLOR_TEXTO } }

  portada.getCell('A5').value = 'Cupo de estudiantes'
  portada.getCell('A5').font = { size: 11, bold: true, color: { argb: COLOR_SUAVE } }
  portada.mergeCells('B5:C5')
  portada.getCell('B5').value = quotaLabel || 'Se valida al importar en Academy'
  portada.getCell('B5').font = { size: 11, color: { argb: COLOR_TEXTO } }

  portada.mergeCells('A7:C7')
  portada.getCell('A7').value = 'Cómo usar esta plantilla'
  portada.getCell('A7').font = { size: 12, bold: true, color: { argb: COLOR_ENCABEZADO } }

  const pasos = [
    '1. Ve a la hoja "Estudiantes" y completa una fila por estudiante desde la fila 5.',
    '2. No cambies los encabezados de la fila 4: la importación los reconoce así.',
    '3. "Nombre completo" y "Correo electrónico" son obligatorios.',
    '4. "Teléfono" y "Contraseña inicial" son opcionales. Si dejas la contraseña vacía, se genera una contraseña provisional.',
    '5. Guarda el archivo (.xlsx) y súbelo en Academy → Administración → Usuarios → "Importar Excel".',
  ]
  pasos.forEach((texto, idx) => {
    const r = 8 + idx
    portada.mergeCells(`A${r}:C${r}`)
    portada.getCell(r, 1).value = texto
    portada.getCell(r, 1).font = { size: 11, color: { argb: 'FF334155' } }
    portada.getCell(r, 1).alignment = { vertical: 'middle' }
    portada.getRow(r).height = 20
  })

  portada.mergeCells('A14:C14')
  portada.getCell('A14').value = 'Columnas de la hoja "Estudiantes"'
  portada.getCell('A14').font = { size: 12, bold: true, color: { argb: COLOR_ENCABEZADO } }

  const cabecerasPortada = ['Columna', 'Obligatoria', 'Descripción']
  cabecerasPortada.forEach((texto, idx) => {
    const cell = portada.getCell(15, idx + 1)
    cell.value = texto
    relleno(cell, COLOR_ENCABEZADO)
    caja(cell, COLOR_BLANCO)
    cell.font = { size: 11, bold: true, color: { argb: COLOR_BLANCO } }
    cell.alignment = { vertical: 'middle', horizontal: idx === 2 ? 'left' : 'center' }
  })
  portada.getRow(15).height = 22

  STUDENT_EXCEL_HEADERS.forEach((h, idx) => {
    const r = 16 + idx
    const c1 = portada.getCell(r, 1)
    c1.value = h.label
    c1.font = { size: 11, bold: true, color: { argb: COLOR_TEXTO } }
    c1.alignment = { vertical: 'middle' }
    const c2 = portada.getCell(r, 2)
    c2.value = h.required ? 'Sí' : 'No'
    c2.font = { size: 11, bold: h.required, color: { argb: h.required ? 'FFB91C1C' : COLOR_SUAVE } }
    c2.alignment = { vertical: 'middle', horizontal: 'center' }
    const c3 = portada.getCell(r, 3)
    c3.value = `${h.description} Ejemplo: ${h.example}`
    c3.font = { size: 11, color: { argb: 'FF334155' } }
    c3.alignment = { vertical: 'middle', wrapText: true }
    portada.getRow(r).height = 22
    for (let col = 1; col <= 3; col++) {
      const cell = portada.getCell(r, col)
      relleno(cell, idx % 2 === 1 ? 'FFF8FAFC' : COLOR_BLANCO)
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      }
    }
  })

  portada.mergeCells('A22:C22')
  portada.getCell('A22').value =
    'Importante: los ejemplos son solo referencia. No escribas datos en la hoja Portada; los estudiantes se cargan únicamente en la hoja "Estudiantes".'
  portada.getCell('A22').font = { size: 10, italic: true, color: { argb: COLOR_SUAVE } }
  portada.getCell('A22').alignment = { vertical: 'middle', wrapText: true }
  portada.getRow(22).height = 30

  // ─── Hoja Estudiantes ───
  const ws = wb.addWorksheet('Estudiantes', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: false }],
    properties: { defaultRowHeight: 20 },
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  ws.columns = [{ width: 32 }, { width: 36 }, { width: 20 }, { width: 26 }]

  ws.mergeCells('A1:D1')
  for (let col = 1; col <= 4; col++) {
    const cell = ws.getCell(1, col)
    relleno(cell, COLOR_TITULO)
    cell.border = {}
  }
  ws.getCell('A1').value = 'QAWAY ACADEMY · REGISTRO DE ESTUDIANTES'
  ws.getCell('A1').font = { size: 15, bold: true, color: { argb: COLOR_BLANCO } }
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' }
  ws.getRow(1).height = 30

  ws.mergeCells('A2:D2')
  for (let col = 1; col <= 4; col++) {
    const cell = ws.getCell(2, col)
    relleno(cell, COLOR_BANDA)
    cell.border = {}
  }
  ws.getCell('A2').value =
    'Completa una fila por estudiante desde la fila 5. No cambies los encabezados de la fila 4.'
  ws.getCell('A2').font = { size: 10.5, color: { argb: 'FF334155' } }
  ws.getCell('A2').alignment = { vertical: 'middle' }
  ws.getRow(2).height = 20

  ws.getCell('A3').value = `Empresa: ${empresaName}${quotaLabel ? ` · Cupo: ${quotaLabel}` : ''}`
  ws.getCell('A3').font = { size: 11, bold: true, color: { argb: 'FF334155' } }
  ws.getCell('A3').alignment = { vertical: 'middle' }

  const headers = STUDENT_EXCEL_HEADERS.map((h) => h.label)
  headers.forEach((texto, idx) => {
    ws.getRow(4).getCell(idx + 1).value = texto
  })
  ws.getRow(4).height = 24

  const filasVacias: (string | null)[][] = Array.from({ length: 100 }, () => [null, null, null, null])
  ws.addTable({
    name: 'TablaEstudiantes',
    ref: 'A4',
    headerRow: true,
    totalsRow: false,
    style: { theme: 'TableStyleMedium2', showRowStripes: true },
    columns: headers.map((name) => ({ name, filterButton: true })),
    rows: filasVacias,
  })

  for (let col = 1; col <= 4; col++) {
    const cell = ws.getRow(4).getCell(col)
    relleno(cell, COLOR_ENCABEZADO)
    caja(cell, COLOR_BLANCO)
    cell.font = { size: 11, bold: true, color: { argb: COLOR_BLANCO } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
  }
  // Formato texto en correo/teléfono/contraseña para que Excel no los convierta
  ws.getColumn(2).numFmt = '@'
  ws.getColumn(3).numFmt = '@'
  ws.getColumn(4).numFmt = '@'
  for (let r = 5; r <= 104; r++) {
    const row = ws.getRow(r)
    for (let col = 1; col <= 4; col++) {
      const cell = row.getCell(col)
      cell.font = { ...(cell.font || {}), size: 11 }
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
    }
  }

  wb.views = [
    {
      x: 0,
      y: 0,
      width: 10000,
      height: 20000,
      firstSheet: 0,
      activeTab: 1,
      visibility: 'visible',
    },
  ]

  await descargarWorkbook(wb, `Plantilla_Estudiantes_Qaway_Academy_${fechaArchivo()}.xlsx`)
}

function normalizar(valor: unknown): string {
  return String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
}

function unwrapCellValue(raw: ExcelJS.CellValue): unknown {
  if (raw === null || raw === undefined) return null
  if (raw instanceof Date) return raw
  if (typeof raw === 'object') {
    if ('result' in raw) return raw.result ?? null
    if ('formula' in raw || 'sharedFormula' in raw) return null
    if ('text' in raw && typeof raw.text === 'string') return raw.text
    if ('richText' in raw && Array.isArray(raw.richText)) {
      return raw.richText.map((part) => part.text).join('')
    }
    return null
  }
  return raw
}

function textoCelda(raw: ExcelJS.CellValue): string {
  const valor = unwrapCellValue(raw)
  if (valor === null || valor === undefined) return ''
  if (valor instanceof Date) return valor.toISOString().slice(0, 10)
  return String(valor).trim()
}

type StudentField = 'full_name' | 'email' | 'phone' | 'password'

const FIELD_ALIASES: Record<StudentField, string[]> = {
  full_name: ['nombre completo', 'nombre y apellidos', 'nombre del estudiante', 'nombre', 'nombres', 'estudiante'],
  email: ['correo electronico', 'correo', 'email', 'e-mail'],
  phone: ['telefono (opcional)', 'telefono', 'celular', 'telefono / celular', 'whatsapp'],
  password: ['contrasena inicial (opcional)', 'contrasena inicial', 'contrasena', 'password', 'clave'],
}

function resolverCampo(header: string): StudentField | null {
  if (!header) return null
  const orden: StudentField[] = ['full_name', 'email', 'phone', 'password']
  for (const field of orden) {
    if (FIELD_ALIASES[field].includes(header)) return field
  }
  if (header.startsWith('nombre')) return 'full_name'
  if (header.startsWith('correo') || header.startsWith('email') || header.startsWith('e-mail')) return 'email'
  if (header.startsWith('telefono') || header.startsWith('celular')) return 'phone'
  if (header.startsWith('contrasena') || header.startsWith('password')) return 'password'
  return null
}

/**
 * Lee un archivo .xlsx/.xlsm de estudiantes y devuelve filas válidas e inválidas.
 * No acepta CSV: la importación trabaja solo con la plantilla oficial Excel.
 */
export async function parseStudentsExcel(file: File): Promise<ParsedStudentsExcel> {
  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (ext !== 'xlsx' && ext !== 'xlsm') {
    throw new Error('Formato no permitido. Usa la plantilla oficial en Excel (.xlsx).')
  }

  const Workbook = await getWorkbookCtor()
  const wb = new Workbook()
  await wb.xlsx.load(await file.arrayBuffer())

  const ws =
    wb.worksheets.find((sheet) => normalizar(sheet.name) === 'estudiantes') ??
    wb.worksheets.find((sheet) => !['portada', 'listas', 'instrucciones'].includes(normalizar(sheet.name))) ??
    wb.worksheets[0]
  if (!ws) throw new Error('El archivo no contiene hojas legibles.')

  const maxScan = Math.min(Math.max(ws.rowCount || 15, 10), 25)
  let headerRowNumber = 4
  let bestMatches = 0
  for (let r = 1; r <= maxScan; r++) {
    let matches = 0
    ws.getRow(r).eachCell((cell) => {
      const header = normalizar(unwrapCellValue(cell.value))
      if (header && resolverCampo(header)) matches += 1
    })
    if (matches > bestMatches && matches >= 2) {
      bestMatches = matches
      headerRowNumber = r
    }
  }

  const colByField: Partial<Record<StudentField, number>> = {}
  ws.getRow(headerRowNumber).eachCell((cell, colNumber) => {
    const header = normalizar(unwrapCellValue(cell.value))
    const field = resolverCampo(header)
    if (field && !colByField[field]) colByField[field] = colNumber
  })

  if (!colByField.full_name || !colByField.email) {
    throw new Error(
      'La hoja "Estudiantes" debe tener las columnas "Nombre completo" y "Correo electrónico". Descarga la plantilla oficial.'
    )
  }

  const rows: StudentExcelRow[] = []
  const invalidRows: StudentExcelInvalidRow[] = []
  const seenEmails = new Set<string>()
  let totalRows = 0

  for (let r = headerRowNumber + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r)
    const fullName = textoCelda(row.getCell(colByField.full_name).value).replace(/\s+/g, ' ')
    const email = textoCelda(row.getCell(colByField.email).value).toLowerCase()
    const phone = colByField.phone ? textoCelda(row.getCell(colByField.phone).value) : ''
    const password = colByField.password ? textoCelda(row.getCell(colByField.password).value) : ''
    if (!fullName && !email && !phone && !password) continue

    // Ignorar si alguien pegó la fila de encabezados dentro de los datos
    if (normalizar(fullName) === 'nombre completo' && normalizar(email) === 'correo electronico') continue

    totalRows += 1
    const problems: string[] = []
    if (fullName.length < 2) problems.push('Nombre completo obligatorio')
    if (!email) problems.push('Correo electrónico obligatorio')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('Correo electrónico inválido')
    else if (seenEmails.has(email)) problems.push('Correo duplicado en el archivo')
    if (password && password.length < 8) problems.push('La contraseña debe tener al menos 8 caracteres')

    if (problems.length > 0) {
      invalidRows.push({
        rowNumber: r,
        full_name: fullName || '—',
        email,
        reason: problems.join('. '),
      })
      continue
    }

    seenEmails.add(email)
    rows.push({
      rowNumber: r,
      full_name: fullName,
      email,
      phone: phone || null,
      password: password || null,
    })
  }

  return { fileName: file.name, sheetName: ws.name, rows, invalidRows, totalRows }
}

export interface CredentialsCreatedExport {
  full_name: string
  email: string
  provisional_password?: string | null
  status?: string
}

export interface CredentialsSkippedExport {
  full_name?: string
  email: string
  reason: string
}

/**
 * Genera un Excel de resultados con las credenciales provisionales de los
 * estudiantes creados y el detalle de las filas no importadas.
 */
export async function downloadCredentialsWorkbook({
  empresaName = 'Empresa',
  created,
  skipped,
}: {
  empresaName?: string
  created: CredentialsCreatedExport[]
  skipped: CredentialsSkippedExport[]
}): Promise<void> {
  const Workbook = await getWorkbookCtor()
  const wb = new Workbook()
  wb.creator = 'Qaway Academy'
  wb.created = new Date()

  const ws = wb.addWorksheet('Resultado', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: false }],
    properties: { defaultRowHeight: 20 },
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })
  ws.columns = [{ width: 6 }, { width: 32 }, { width: 36 }, { width: 24 }, { width: 46 }]

  ws.mergeCells('A1:E1')
  for (let col = 1; col <= 5; col++) {
    const cell = ws.getCell(1, col)
    relleno(cell, COLOR_TITULO)
    cell.border = {}
  }
  ws.getCell('A1').value = 'QAWAY ACADEMY · RESULTADO DE IMPORTACIÓN'
  ws.getCell('A1').font = { size: 15, bold: true, color: { argb: COLOR_BLANCO } }
  ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left' }
  ws.getRow(1).height = 30

  ws.mergeCells('A2:E2')
  for (let col = 1; col <= 5; col++) {
    const cell = ws.getCell(2, col)
    relleno(cell, COLOR_BANDA)
    cell.border = {}
  }
  ws.getCell('A2').value = `Empresa: ${empresaName} · ${created.length} creados/incorporados · ${skipped.length} no importados`
  ws.getCell('A2').font = { size: 10.5, color: { argb: 'FF334155' } }
  ws.getCell('A2').alignment = { vertical: 'middle' }
  ws.getRow(2).height = 22

  ws.getCell('A3').value =
    'Las contraseñas son provisionales y el estudiante deberá cambiarla al ingresar. Este archivo es privado: no lo compartas en canales abiertos.'
  ws.getCell('A3').font = { size: 10, italic: true, color: { argb: COLOR_SUAVE } }

  const headers = ['N°', 'Nombre completo', 'Correo electrónico', 'Contraseña temporal', 'Resultado']
  headers.forEach((texto, idx) => {
    ws.getRow(4).getCell(idx + 1).value = texto
  })
  ws.getRow(4).height = 24

  const dataRows: (string | number)[][] = []
  created.forEach((row, idx) => {
    const estado =
      row.status === 'member_invited'
        ? 'Vinculado a la empresa (ya existía en Qaway; usa su contraseña actual)'
        : 'Cuenta creada'
    dataRows.push([
      idx + 1,
      row.full_name || '—',
      row.email || '—',
      row.provisional_password || '—',
      estado,
    ])
  })
  skipped.forEach((row, idx) => {
    dataRows.push([
      created.length + idx + 1,
      row.full_name || '—',
      row.email || '—',
      '—',
      `No importado: ${row.reason}`,
    ])
  })

  if (dataRows.length > 0) {
    ws.addTable({
      name: 'TablaResultadoImportacion',
      ref: 'A4',
      headerRow: true,
      totalsRow: false,
      style: { theme: 'TableStyleMedium2', showRowStripes: true },
      columns: headers.map((name) => ({ name, filterButton: true })),
      rows: dataRows,
    })
  }

  for (let col = 1; col <= 5; col++) {
    const cell = ws.getRow(4).getCell(col)
    relleno(cell, COLOR_ENCABEZADO)
    caja(cell, COLOR_BLANCO)
    cell.font = { size: 11, bold: true, color: { argb: COLOR_BLANCO } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
  }
  ws.getColumn(3).numFmt = '@'
  ws.getColumn(4).numFmt = '@'
  for (let r = 5; r <= 4 + dataRows.length; r++) {
    const row = ws.getRow(r)
    for (let col = 1; col <= 5; col++) {
      const cell = row.getCell(col)
      cell.font = { ...(cell.font || {}), size: 11 }
      cell.alignment = { vertical: 'middle', horizontal: col === 1 ? 'center' : 'left' }
    }
  }

  wb.views = [
    {
      x: 0,
      y: 0,
      width: 10000,
      height: 20000,
      firstSheet: 0,
      activeTab: 0,
      visibility: 'visible',
    },
  ]

  await descargarWorkbook(
    wb,
    `Credenciales_Estudiantes_${nombreSeguro(empresaName)}_${fechaArchivo()}.xlsx`
  )
}
