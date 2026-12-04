// Utilidades para generar enlaces y descargas de calendario (Google Calendar e ICS)

export interface CalendarEventInput {
  title: string
  description?: string | null | undefined
  startAt: string | Date
  endAt: string | Date
  location?: string | undefined
}

function toGoogleDate(isoOrDate: string | Date): string {
  const d = new Date(isoOrDate)
  return d.toISOString().replace(/-|:|\.\d+/g, '')
}

export function generateGoogleCalendarUrl({ title, description, startAt, endAt, location }: CalendarEventInput): string {
  const start = toGoogleDate(startAt)
  const end = toGoogleDate(endAt)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title || 'Cita reservada',
    dates: `${start}/${end}`,
    details: description || 'Cita agendada a través de Qaway Lab Agenda',
    location: location || 'Online / Videollamada',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export function downloadIcsFile({ title, description, startAt, endAt, location }: CalendarEventInput): void {
  const start = toGoogleDate(startAt)
  const end = toGoogleDate(endAt)
  const now = toGoogleDate(new Date().toISOString())
  const uid = `qaway-agenda-${Date.now()}@qawaylab.com`

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Qaway Lab//Agenda//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${title || 'Cita reservada'}`,
    `DESCRIPTION:${(description || 'Cita agendada').replace(/\n/g, '\\n')}`,
    `LOCATION:${location || 'Online'}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `cita-${(title || 'agenda').toLowerCase().replace(/[^a-z0-9]/g, '-')}.ics`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
