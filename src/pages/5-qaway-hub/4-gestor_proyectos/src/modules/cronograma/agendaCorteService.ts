import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export type AgendaDatePreset = 'this_week' | 'next_week' | 'this_month' | 'custom';

export interface AgendaCorteTenantConfig {
  tituloPrincipal: string;
  subtitulo: string;
  entidadNombre: string;
  logoDataUrl: string;
  documentosMarco: string[];
  etiquetaOpcional: string;
  horariosEmision: string[];
  importanteNota1: string;
  importanteLinkTexto: string;
  importanteLinkUrl: string;
  importanteNota2: string;
  declaracionResponsabilidad: string;
  importantePiePautas: string;
  mecanismoEntregaDefault: string;
  participan: string;
  responsable: string;
  pautasDefault: string[];
}

export interface AgendaCorteItemDraft {
  id: string;
  included: boolean;
  codigo: string;
  titulo: string;
  descripcion: string;
  fechaLimite: string;
  entregable: string;
  subtituloPautas: string;
  pautas: string[];
  mecanismoEntrega: string;
}

export interface AgendaCorteSourceItem {
  id: string;
  wbsCode?: string | undefined;
  code?: string | undefined;
  name: string;
  description?: string | undefined;
  observaciones?: string | undefined;
  pautasCumplimiento?: string | null | undefined;
  end?: string | null | undefined;
  deliverable?: string | null | undefined;
  kind?: string | undefined;
  parentId?: string | null | undefined;
}

const STORAGE_PREFIX = 'qaway-agenda-corte-cfg-v2';

export function buildDefaultAgendaCorteConfig(entidadNombre?: string): AgendaCorteTenantConfig {
  return {
    tituloPrincipal: 'PROGRAMACIÓN DE ACTIVIDADES Y ENTREGABLES',
    subtitulo: entidadNombre?.trim() || 'SEGUIMIENTO DE PROYECTO',
    entidadNombre: entidadNombre?.trim() || 'Proyecto',
    logoDataUrl: '',
    documentosMarco: [
      'Documento o marco de referencia 1',
      '',
      '',
    ],
    etiquetaOpcional: '',
    horariosEmision: ['12:00 pm', '04:00 pm', '05:30 pm'],
    importanteNota1: 'Registrar y remitir la información y evidencias correspondientes mediante el Drive Regional.',
    importanteLinkTexto: 'Dar click aquí para ingresar',
    importanteLinkUrl: '',
    importanteNota2: 'Ubicar las carpetas con la numeración correspondiente al número de hito.',
    declaracionResponsabilidad:
      'la información proporcionada tendrá carácter declarativo y constituirá una declaración de veracidad, integridad y completitud de los datos reportados, bajo responsabilidad del funcionario o responsable designado.',
    importantePiePautas: '',
    mecanismoEntregaDefault:
      'cada responsable deberá cargar directamente los documentos y completar los formatos correspondientes en las carpetas habilitadas en el Drive Regional.',
    participan: 'Equipo técnico y responsables asignados.',
    responsable: 'Equipo de Seguimiento y Monitoreo.',
    pautasDefault: [
      'Documento oficial emitido: cargar el documento firmado y dirigido a los destinatarios correspondientes.',
      'Evidencias de difusión: adjuntar capturas o constancias de comunicación por los canales oficiales utilizados.',
      'Consolidado de seguimiento: completar el formato disponible registrando fechas y avances actualizados.',
    ],
  };
}

export function loadAgendaCorteConfig(
  tenantKey = 'default',
  projectId = 'default',
  fallbackEntidad?: string,
): AgendaCorteTenantConfig {
  const defaults = buildDefaultAgendaCorteConfig(fallbackEntidad);
  if (typeof window === 'undefined') return defaults;
  try {
    const v2Key = `${STORAGE_PREFIX}:${tenantKey}:${projectId || 'default'}`;
    const v1Key = `qaway-agenda-corte-cfg:${tenantKey}:${projectId || 'default'}`;
    const raw = window.localStorage.getItem(v2Key) ?? window.localStorage.getItem(v1Key);
    if (!raw) return defaults;
    const isFromV1 = !window.localStorage.getItem(v2Key);
    const parsed = JSON.parse(raw) as Partial<AgendaCorteTenantConfig> & { marcoReferencia?: string };
    const docsMarco =
      Array.isArray(parsed.documentosMarco) && parsed.documentosMarco.length > 0
        ? [
            parsed.documentosMarco[0] ?? '',
            parsed.documentosMarco[1] ?? '',
            parsed.documentosMarco[2] ?? '',
            ...parsed.documentosMarco.slice(3),
          ]
        : [parsed.marcoReferencia ?? defaults.documentosMarco[0] ?? '', '', ''];
    const merged: AgendaCorteTenantConfig = {
      ...defaults,
      ...parsed,
      documentosMarco: docsMarco,
      horariosEmision:
        Array.isArray(parsed.horariosEmision) && parsed.horariosEmision.length > 0
          ? parsed.horariosEmision
          : defaults.horariosEmision,
      pautasDefault:
        !isFromV1 && Array.isArray(parsed.pautasDefault) && parsed.pautasDefault.length > 0
          ? parsed.pautasDefault
          : defaults.pautasDefault,
      importanteNota1: isFromV1 ? defaults.importanteNota1 : (parsed.importanteNota1 ?? defaults.importanteNota1),
      mecanismoEntregaDefault: isFromV1
        ? defaults.mecanismoEntregaDefault
        : (parsed.mecanismoEntregaDefault ?? defaults.mecanismoEntregaDefault),
    };
    if (isFromV1) {
      window.localStorage.setItem(v2Key, JSON.stringify(merged));
    }
    return merged;
  } catch {
    return defaults;
  }
}

export function saveAgendaCorteConfig(
  tenantKey: string,
  projectId: string,
  config: AgendaCorteTenantConfig,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}:${tenantKey}:${projectId || 'default'}`,
      JSON.stringify(config),
    );
  } catch {
    // Silenciar errores de cuota en localStorage
  }
}

function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getPresetDateRange(
  preset: Exclude<AgendaDatePreset, 'custom'>,
  refDate: Date = new Date(),
): { from: string; to: string } {
  const base = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  if (preset === 'this_month') {
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const last = new Date(base.getFullYear(), base.getMonth() + 1, 0);
    return { from: toIsoDate(first), to: toIsoDate(last) };
  }
  const day = base.getDay(); // 0=Dom .. 6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday + (preset === 'next_week' ? 7 : 0));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { from: toIsoDate(monday), to: toIsoDate(sunday) };
}

export function formatIsoToLatam(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatIsoToLongEs(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
  ];
  return `${d} de ${months[m - 1] || ''} de ${y}`;
}

export function filterItemsForAgendaCorte(
  items: AgendaCorteSourceItem[],
  fromIso: string,
  toIso: string,
  pautasDefault: string[],
  mecanismoEntregaDefault: string = '',
): AgendaCorteItemDraft[] {
  if (!fromIso || !toIso) return [];
  const from = fromIso.slice(0, 10);
  const to = toIso.slice(0, 10);

  const parentIds = new Set(
    items.map((it) => it.parentId).filter((pid): pid is string => Boolean(pid)),
  );

  return items
    .filter((it) => {
      if (!it.end) return false;
      const endIso = String(it.end).slice(0, 10);
      if (endIso < from || endIso > to) return false;
      // Priorizar ítems operativos / hoja (paquetes, actividades, hitos) cuando hay hijos
      if (parentIds.has(it.id) && it.kind !== 'hito') return false;
      return true;
    })
    .map((it) => {
      const codigo = (it.wbsCode || it.code || it.id).trim();
      const rawPautas = (it.pautasCumplimiento || '').trim();
      const pautasColLines = rawPautas
        ? rawPautas
            .split(/\r?\n/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const rawObs = (it.observaciones || '').trim();
      const obsLines = rawObs
        ? rawObs
            .split(/\r?\n|;/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];
      const rawDesc = (it.description || '').trim();
      const rawDeliv = (it.deliverable || '').trim();
      const cleanDesc =
        /^entregable\s+oficial\s*:/i.test(rawDesc) || (rawDeliv && rawDesc === rawDeliv)
          ? ''
          : rawDesc;
      return {
        id: it.id,
        included: true,
        codigo,
        titulo: it.name,
        descripcion: cleanDesc,
        fechaLimite: String(it.end).slice(0, 10),
        entregable: rawDeliv || 'Informe o evidencia de cumplimiento',
        subtituloPautas: 'Información que deberá registrar y remitir cada responsable:',
        pautas:
          pautasColLines.length > 0
            ? pautasColLines
            : obsLines.length > 0
            ? obsLines
            : [...pautasDefault],
        mecanismoEntrega:
          mecanismoEntregaDefault ||
          'cada responsable deberá cargar directamente los documentos y completar el formato correspondiente en las carpetas habilitadas.',
      };
    });
}

export function normalizeExternalUrl(rawUrl?: string, fallbackText?: string): string {
  const candidate = (rawUrl || '').trim() || (fallbackText || '').trim();
  if (!candidate) return '';
  if (/^https?:\/\//i.test(candidate)) return candidate;
  if (/^(www\.|drive\.google\.com|docs\.google\.com)/i.test(candidate)) {
    return `https://${candidate}`;
  }
  return (rawUrl || '').trim() ? `https://${(rawUrl || '').trim()}` : '';
}

async function renderSlideInIsolatedIframe(canvasEl: HTMLElement): Promise<HTMLCanvasElement> {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-99999px';
  iframe.style.top = '0';
  iframe.style.width = '1120px';
  iframe.style.height = '700px';
  iframe.style.border = 'none';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  try {
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('No se pudo inicializar el lienzo de exportación');
    doc.open();
    doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, Helvetica, sans-serif !important; }
      body { background: #ffffff; }
    </style></head><body></body></html>`);
    doc.close();

    const clone = canvasEl.cloneNode(true) as HTMLElement;
    clone.style.margin = '0';
    clone.style.border = 'none';
    clone.style.fontFamily = "'Segoe UI', Arial, Helvetica, sans-serif";
    doc.body.appendChild(clone);

    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 100));

    return await html2canvas(clone, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: clone.scrollWidth || 1060,
      windowHeight: clone.scrollHeight || 596,
    });
  } finally {
    document.body.removeChild(iframe);
  }
}

export async function exportAgendaCortePng(
  canvasEl: HTMLElement,
  fileName: string,
): Promise<void> {
  const canvas = await renderSlideInIsolatedIframe(canvasEl);
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportAgendaCortePdf(
  slideEls: HTMLElement[],
  fileName: string,
): Promise<void> {
  const validSlides = slideEls.filter(Boolean);
  if (validSlides.length === 0) return;

  const win = window.open('', '_blank', 'width=1160,height=720');
  if (!win) {
    // Fallback a descarga directa si el navegador bloqueó popups
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: [297, 167.0625],
    });
    for (let i = 0; i < validSlides.length; i++) {
      if (i > 0) pdf.addPage([297, 167.0625], 'landscape');
      const slideEl = validSlides[i];
      if (!slideEl) continue;
      const canvas = await renderSlideInIsolatedIframe(slideEl);
      const imgData = canvas.toDataURL('image/png');
      pdf.addImage(imgData, 'PNG', 0, 0, 297, 167.0625);
    }
    pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
    return;
  }

  const pagesHtml = validSlides
    .map((el, idx) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.style.margin = '0';
      clone.style.border = 'none';
      clone.style.width = '1060px';
      clone.style.minHeight = '596px';
      const pageBreak = idx < validSlides.length - 1 ? 'page-break-after: always; break-after: page;' : '';
      return `<div id="agenda-corte-hoja-${idx + 1}" class="print-stage" style="${pageBreak}"><div class="print-scale">${clone.outerHTML}</div></div>`;
    })
    .join('\n');

  const title = fileName.replace(/\.pdf$/i, '');
  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: 297mm 167.0625mm; margin: 0; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: 'Inter', 'DM Sans', 'Segoe UI', Arial, sans-serif;
    }
    .print-stage {
      width: 297mm;
      height: 167.0625mm;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      background: #ffffff;
    }
    .print-scale {
      width: 1060px;
      height: 596px;
      transform: scale(1.059);
      transform-origin: center center;
    }
    @media screen {
      body { background: #e2e8f0; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px; }
      .print-stage { box-shadow: 0 12px 32px rgba(15, 23, 42, 0.18); }
    }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      setTimeout(function() { window.focus(); window.print(); }, 220);
    };
  </script>
</body>
</html>`);
  win.document.close();
}
