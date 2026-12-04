import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { CheckCircle2, XCircle, CalendarClock, Loader2, ArrowLeft } from 'lucide-react'
import { useAgenda } from '../../../shared/context/AgendaContext'
import { buildModuleUrl } from '../../../config/routes'
import type { Booking } from '../../../shared/types'

export function GestionReservaView() {
  const { token } = useParams()
  const { getBookingByToken, cancelBooking, notify } = useAgenda()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [action, setAction] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  useEffect(() => {
    getBookingByToken(token as string).then((b) => {
      setBooking(b)
      setLoading(false)
    })
  }, [token, getBookingByToken])

  const handleCancel = async () => {
    if (!window.confirm('¿Estás seguro de que deseas cancelar esta cita? El horario quedará libre para otros clientes.')) return
    setAction('cancelling')
    const { error } = await cancelBooking(token as string)
    setAction(null)
    if (!error) {
      setDone('cancelled')
      notify('Cita cancelada correctamente', 'success')
    }
  }

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    )
  }

  if (!booking || booking.status === 'cancelled' || done === 'cancelled') {
    return (
      <div className="bg-surface border border-line rounded-2xl p-8 max-w-md mx-auto text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-danger-soft text-danger flex items-center justify-center mx-auto">
          <XCircle className="w-8 h-8" />
        </div>
        <h2 className="agenda-card-h2">Cita Cancelada</h2>
        <p className="agenda-card-subtitle">
          Tu cita fue cancelada exitosamente. El horario quedó disponible para otros clientes.
        </p>
        <div className="pt-2">
          <Link
            to={buildModuleUrl('inicio')}
            className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-accent hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-line rounded-2xl p-6 max-w-md mx-auto space-y-5">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-full bg-success-soft text-success flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h2 className="agenda-card-h2">Tu Cita está Confirmada</h2>
        <p className="agenda-card-subtitle">
          Desde este panel puedes consultar los detalles o cancelar tu cita si lo necesitas.
        </p>
      </div>

      <div className="bg-surface-hover border border-line rounded-xl p-4 text-[12.5px] space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-line-soft">
          <span className="text-muted font-medium">Servicio</span>
          <span className="font-bold text-main">{booking.event_types?.title || 'Servicio'}</span>
        </div>

        <div className="flex items-center justify-between pb-2 border-b border-line-soft">
          <span className="text-muted font-medium">Cliente</span>
          <span className="font-bold text-main">{booking.customer_name}</span>
        </div>

        <div className="flex items-center justify-between pb-2 border-b border-line-soft">
          <span className="text-muted font-medium">Fecha</span>
          <span className="font-bold text-main">
            {new Date(booking.start_at).toLocaleDateString('es-PE', {
              weekday: 'short',
              day: 'numeric',
              month: 'long',
            })}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-muted font-medium">Hora</span>
          <span className="font-bold text-main">
            {new Date(booking.start_at).toLocaleTimeString('es-PE', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleCancel}
          disabled={action === 'cancelling'}
          className="btn w-full bg-danger-soft hover:bg-danger/10 border border-danger/20 text-danger py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {action === 'cancelling' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CalendarClock className="w-4 h-4" />}
          Cancelar esta cita
        </button>

        <Link
          to={buildModuleUrl('inicio')}
          className="block text-center text-[12.5px] font-bold text-muted hover:text-main"
        >
          Volver a Agenda
        </Link>
      </div>
    </div>
  )
}
