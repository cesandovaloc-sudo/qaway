export type ClinicaVertical = 'human' | 'veterinary'
export type ClinicaVerticalSlug = 'medica' | 'veterinaria'

export interface VerticalPreviewData {
  avatar: string
  title: string
  subtitle: string
  status: string
  vitals: { k: string; v: string }[]
  items: { label: string; date: string }[]
  nextLabel: string
  nextDate: string
}

export interface VerticalProfile {
  vertical: ClinicaVertical
  slug: ClinicaVerticalSlug
  label: string
  appTitle: string
  badge: string
  heroTitleLine1: string
  heroTitleLine2: string
  heroDesc: string
  ctaLabel: string
  closingTitle: string
  closingDesc: string
  patientSingular: string
  patientPlural: string
  newPatientLabel: string
  contactSectionTitle: string
  contactShortLabel: string
  noContactLabel: string
  defaultPatientType: 'human' | 'animal'
  preview: VerticalPreviewData
  features: { n: string; title: string; desc: string }[]
}

export const VERTICAL_PROFILES: Record<ClinicaVertical, VerticalProfile> = {
  human: {
    vertical: 'human',
    slug: 'medica',
    label: 'Salud Humana',
    appTitle: 'Expedientes Médicos',
    badge: 'Historial clínico · Medicina general y especialidades',
    heroTitleLine1: 'Todo el historial',
    heroTitleLine2: 'clínico en un lugar.',
    heroDesc:
      'Fichas de pacientes, notas SOAP, vacunas, alergias, recetas y alertas automáticas para consultorios y clínicas médicas. Tus pacientes acceden con un link seguro, sin login.',
    ctaLabel: 'Crear mi clínica médica',
    closingTitle: 'Cada consulta, diagnóstico y receta en un expediente ordenado.',
    closingDesc: 'Diseñado para consultorios médicos, policlínicos y especialistas de salud.',
    patientSingular: 'Paciente',
    patientPlural: 'Pacientes',
    newPatientLabel: 'Nuevo paciente',
    contactSectionTitle: 'Contacto / Apoderado (opcional)',
    contactShortLabel: 'Contacto',
    noContactLabel: 'Sin contacto registrado',
    defaultPatientType: 'human',
    preview: {
      avatar: 'M',
      title: 'María López · HC #2481',
      subtitle: '34 años · Grupo O+ · DNI 45821903',
      status: 'Al día',
      vitals: [
        { k: 'PA', v: '118/76' },
        { k: 'Temp', v: '36.6°' },
        { k: 'FC', v: '72' },
      ],
      items: [
        { label: 'Vacuna Influenza', date: '12 mar 2026' },
        { label: 'Hemograma completo', date: '28 feb 2026' },
      ],
      nextLabel: 'Próximo control',
      nextDate: '30 may 2026',
    },
    features: [
      {
        n: '01',
        title: 'Expediente clínico completo',
        desc: 'Notas SOAP, signos vitales, diagnósticos y recetas en cada consulta médica.',
      },
      {
        n: '02',
        title: 'Seguimientos automáticos',
        desc: 'Controles por vencer, vacunas y recordatorios por email y WhatsApp sin programación manual.',
      },
      {
        n: '03',
        title: 'Privacidad con RLS',
        desc: 'Cada clínica aislada. El paciente revisa su historial por link seguro de solo lectura.',
      },
    ],
  },
  veterinary: {
    vertical: 'veterinary',
    slug: 'veterinaria',
    label: 'Veterinaria',
    appTitle: 'Expedientes Veterinarios',
    badge: 'Historial clínico · Clínicas veterinarias',
    heroTitleLine1: 'Todo el historial',
    heroTitleLine2: 'veterinario en un lugar.',
    heroDesc:
      'Fichas de mascotas, notas SOAP, cartilla de vacunas, desparasitaciones, alergias y alertas automáticas. Los tutores acceden con un link seguro, sin login.',
    ctaLabel: 'Crear mi veterinaria',
    closingTitle: 'Cada mascota con su cartilla y consultas al día.',
    closingDesc: 'Diseñado para clínicas veterinarias, consultorios y centros de atención animal.',
    patientSingular: 'Mascota',
    patientPlural: 'Mascotas',
    newPatientLabel: 'Nueva mascota',
    contactSectionTitle: 'Dueño / Tutor (opcional)',
    contactShortLabel: 'Dueño',
    noContactLabel: 'Sin dueño registrado',
    defaultPatientType: 'animal',
    preview: {
      avatar: 'L',
      title: 'Luna · Paciente #2481',
      subtitle: 'Canina · 3 años · 12.4 kg',
      status: 'Al día',
      vitals: [
        { k: 'Temp', v: '38.4°' },
        { k: 'FC', v: '92' },
        { k: 'FR', v: '24' },
      ],
      items: [
        { label: 'Vacuna DHPPL', date: '12 mar 2026' },
        { label: 'Desparasitación', date: '28 feb 2026' },
      ],
      nextLabel: 'Próxima: refuerzo',
      nextDate: '30 may 2026',
    },
    features: [
      {
        n: '01',
        title: 'Cartilla y notas SOAP',
        desc: 'Peso, temperatura, especie, raza, vacunas y recetas en cada atención veterinaria.',
      },
      {
        n: '02',
        title: 'Alertas de refuerzo',
        desc: 'Vacunas por vencer, desparasitaciones y avisos por email y WhatsApp al tutor.',
      },
      {
        n: '03',
        title: 'Datos protegidos',
        desc: 'Cada veterinaria aislada con RLS. El tutor ve la cartilla por link seguro, sin login.',
      },
    ],
  },
}

export function resolveVerticalFromClinicType(clinicType?: string | null): ClinicaVertical {
  return clinicType === 'human' ? 'human' : 'veterinary'
}

export function resolveVerticalFromSlug(slug?: string | null): ClinicaVertical {
  return slug === 'medica' ? 'human' : 'veterinary'
}
