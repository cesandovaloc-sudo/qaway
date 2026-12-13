export const initialApps = [
  { id: 'academy', name: 'Academy' },
  { id: 'agenda', name: 'Agenda' },
  { id: 'crm', name: 'CRM' },
]

export const initialFlows = [
  {
    id: 'academy-course', appId: 'academy', appName: 'Qaway Academy', name: 'Crear un curso', screenLabel: 'Cursos',
    steps: [
      { id: 'ac-1', title: 'Ingresar al módulo Academy', description: 'Abre Academy desde el menú principal.', instruction: 'Ingresa al módulo Academy.', screenTitle: 'Panel de Academy' },
      { id: 'ac-2', title: 'Hacer clic en “Nuevo curso”', description: 'Accede al formulario de creación.', instruction: 'Haz clic en “Nuevo curso”.', screenTitle: 'Cursos' },
      { id: 'ac-3', title: 'Completar los datos del curso', description: 'Introduce el título, descripción y configuración.', instruction: 'Completa los datos requeridos.', screenTitle: 'Nuevo curso' },
      { id: 'ac-4', title: 'Guardar y confirmar', description: 'Guarda y verifica que el curso aparezca en el listado.', instruction: 'Guarda y confirma el registro.', screenTitle: 'Confirmación' },
    ],
  },
  {
    id: 'agenda-booking', appId: 'agenda', appName: 'Qaway Agenda', name: 'Agendar una reunión', screenLabel: 'Agenda',
    steps: [
      { id: 'ag-1', title: 'Abrir la agenda', description: 'Ingresa al calendario.', instruction: 'Abre la agenda.', screenTitle: 'Calendario' },
      { id: 'ag-2', title: 'Seleccionar disponibilidad', description: 'Elige un espacio disponible.', instruction: 'Selecciona un horario.', screenTitle: 'Disponibilidad' },
      { id: 'ag-3', title: 'Registrar los datos', description: 'Completa la información del contacto.', instruction: 'Completa los datos.', screenTitle: 'Nueva reserva' },
    ],
  },
  {
    id: 'crm-contact', appId: 'crm', appName: 'Qaway CRM', name: 'Registrar un contacto', screenLabel: 'Contactos',
    steps: [
      { id: 'cr-1', title: 'Abrir contactos', description: 'Accede al módulo de contactos.', instruction: 'Abre contactos.', screenTitle: 'Contactos' },
      { id: 'cr-2', title: 'Crear un contacto', description: 'Inicia un nuevo registro.', instruction: 'Selecciona nuevo contacto.', screenTitle: 'Nuevo contacto' },
      { id: 'cr-3', title: 'Guardar el registro', description: 'Completa y guarda la información.', instruction: 'Guarda el contacto.', screenTitle: 'Confirmación' },
    ],
  },
]

export const initialManuals = [
  { id: 'm-1', app: 'Academy', flow: 'Crear un curso', formats: ['PDF','DOCX','HTML','MP4'], updated: 'Hoy, 10:24', status: 'Actualizado', steps: 4 },
  { id: 'm-2', app: 'Agenda', flow: 'Agendar una reunión', formats: ['PDF','DOCX','HTML'], updated: 'Ayer, 16:40', status: 'Sin cambios', steps: 3 },
  { id: 'm-3', app: 'CRM', flow: 'Registrar un contacto', formats: ['PDF','DOCX','HTML','MP4'], updated: 'Ayer, 11:20', status: 'Actualizado', steps: 3 },
]
