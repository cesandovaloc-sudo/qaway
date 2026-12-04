import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  CalendarCheck,
  CreditCard,
  Zap,
} from 'lucide-react'
import { buildModuleUrl, buildPublicBookingUrl } from '../../../config/routes'

function InteractiveBookingPreview() {
  const [selectedSlot, setSelectedSlot] = useState('10:30')
  const [selectedDay, setSelectedDay] = useState(15)
  const slots = ['09:00', '10:30', '11:45', '14:30', '16:00', '17:15']

  return (
    <div className="bg-surface border border-line rounded-3xl p-6 shadow-2xl shadow-purple-500/10 space-y-5 max-w-sm mx-auto">
      <div className="flex items-center justify-between pb-3 border-b border-line-soft">
        <div>
          <span className="text-[12px] font-bold text-purple bg-purple-soft px-2.5 py-0.5 rounded-full uppercase">
            Vista en vivo
          </span>
          <h4 className="font-bold text-sm text-main mt-1">Asesoría Estratégica</h4>
        </div>
        <span className="text-xs font-bold text-muted">45 min</span>
      </div>

      <div>
        <div className="flex justify-between items-center text-xs font-bold text-main mb-2">
          <span>Septiembre 2026</span>
          <span className="text-[12px] text-accent font-semibold">12 turnos libres</span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[12px] font-bold">
          {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d, i) => (
            <span key={`${d}-${i}`} className="text-muted-light py-0.5">
              {d}
            </span>
          ))}
          {[11, 12, 13, 14, 15, 16, 17].map((d) => {
            const isSelected = d === selectedDay
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`py-1.5 rounded-lg transition-all ${
                  isSelected
                    ? 'bg-accent text-white font-bold shadow-sm'
                    : 'bg-surface-hover hover:bg-purple-soft text-main border border-line'
                }`}
              >
                {d}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <span className="text-[12px] font-semibold text-muted">
          Horarios disponibles ({selectedDay} Sept):
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {slots.map((s) => {
            const isChosen = s === selectedSlot
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedSlot(s)}
                className={`py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  isChosen
                    ? 'bg-accent text-white border-accent shadow-xs'
                    : 'bg-surface-hover hover:bg-purple-soft text-main border-line'
                }`}
              >
                {s}
              </button>
            )
          })}
        </div>
      </div>

      <div className="pt-2 border-t border-line-soft flex items-center justify-between text-xs">
        <span className="text-muted">Total:</span>
        <span className="font-black text-main">S/ 50.00 PEN</span>
      </div>
    </div>
  )
}

export function InicioOverviewView() {
  return (
    <div className="min-h-[100dvh] bg-page text-main flex flex-col justify-between">
      <header className="bg-surface/80 backdrop-blur-md border-b border-line sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to={buildModuleUrl('inicio')} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent text-white flex items-center justify-center font-bold text-base shadow-md shadow-accent/20">
              <Calendar className="w-5 h-5" />
            </div>
            <span className="font-bold text-base tracking-tight text-main">
              Agenda <span className="text-accent">Qaway</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to={buildPublicBookingUrl('demo')}
              className="text-xs font-bold text-muted hover:text-main px-3 py-2 rounded-xl transition-colors"
            >
              Ver Demo Cliente
            </Link>
            <Link
              to={buildModuleUrl('panel')}
              className="text-xs bg-accent hover:bg-accent-hover text-white font-bold px-4 py-2.5 rounded-xl shadow-md shadow-accent/20 transition-all flex items-center gap-1.5"
            >
              Panel de Administración <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-6 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-soft text-purple text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Nueva Generación de Agendamiento
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-main tracking-tight leading-[1.15]">
            Tus clientes reservan en segundos. <br />
            <span className="text-accent">Cero llamadas. Cero solapes.</span>
          </h1>

          <p className="text-muted text-base sm:text-lg max-w-xl leading-relaxed">
            Comparte tu enlace de reserva personalizado, recibe pagos por Yape/transferencia, bloquea horarios automáticamente y sincroniza con Google Calendar y WhatsApp.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={buildModuleUrl('panel')}
              className="bg-accent hover:bg-accent-hover text-white font-bold px-6 py-3.5 rounded-2xl shadow-xl shadow-accent/25 flex items-center gap-2 text-sm transition-all active:scale-[0.99]"
            >
              <Zap className="w-4 h-4" /> Entrar al Panel de Control
            </Link>
            <Link
              to={buildPublicBookingUrl('demo')}
              className="bg-surface hover:bg-surface-hover border border-line text-main font-bold px-6 py-3.5 rounded-2xl shadow-sm flex items-center gap-2 text-sm transition-all"
            >
              Probar flujo de reserva <ArrowRight className="w-4 h-4 text-muted" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-line">
            <div>
              <span className="font-bold text-sm text-main flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" /> Cero Solapes
              </span>
              <p className="text-xs text-muted mt-0.5">Control atómico anti doble reserva en base de datos.</p>
            </div>
            <div>
              <span className="font-bold text-sm text-main flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-accent" /> Google Calendar
              </span>
              <p className="text-xs text-muted mt-0.5">Sincronización y descarga directa para el cliente.</p>
            </div>
            <div>
              <span className="font-bold text-sm text-main flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-purple" /> Pagos Online
              </span>
              <p className="text-xs text-muted mt-0.5">Cobro de anticipos por Yape/transferencia con confirmación del staff.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <InteractiveBookingPreview />
        </div>
      </main>

      <footer className="bg-surface border-t border-line py-6 text-center text-xs text-muted">
        <p>Sistema creado por Qaway Lab · Derechos reservados</p>
      </footer>
    </div>
  )
}
