import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, MessageCircle, ArrowLeft, Copy, Check } from 'lucide-react'
import { WHATSAPP_PHONE_LINK } from '@/data/navigation'

const APP_LABELS = {
  'gestor-proyectos': 'Gestor de Proyectos',
  inventario: 'Inventario',
  crm: 'CRM',
  agenda: 'Agenda',
  blog: 'Editor de Blog',
  marketing: 'Marketing Studio',
  panel: 'Hub Panel',
}

function buildAccessRequest({ moduleLabel, moduleKey, tenantName, tenantId, userEmail, requestedPath }) {
  const lines = [
    'Hola Qaway Lab, necesito habilitar el acceso a una app del Hub.',
    '',
    `App: ${moduleLabel}${moduleKey ? ` (${moduleKey})` : ''}`,
    tenantName ? `Empresa / tenant: ${tenantName}${tenantId ? ` (${tenantId})` : ''}` : null,
    userEmail ? `Usuario: ${userEmail}` : null,
    requestedPath ? `Ruta solicitada: ${requestedPath}` : null,
    '',
    'Por favor, habiliten la suscripción de esta app para mi empresa.',
  ]

  return lines.filter((line) => line !== null).join('\n')
}

function buildWhatsappAccessUrl(message) {
  // wa.me/message/... es un enlace corto que ignora el texto prellenado.
  // Usamos el número directo para que WhatsApp abra el chat con el mensaje.
  const base = WHATSAPP_PHONE_LINK.split('?')[0]
  return `${base}?text=${encodeURIComponent(message)}`
}

export default function AppAccessLockedView({
  moduleKey = null,
  appSlug = null,
  tenantName = null,
  tenantId = null,
  userEmail = null,
  requestedPath = null,
}) {
  const moduleLabel =
    (moduleKey && APP_LABELS[moduleKey]) ||
    (appSlug ? appSlug.replace(/-/g, ' ') : 'este módulo')
  const accessRequest = buildAccessRequest({
    moduleLabel,
    moduleKey,
    tenantName,
    tenantId,
    userEmail,
    requestedPath,
  })
  const whatsappHref = buildWhatsappAccessUrl(accessRequest)
  const [copied, setCopied] = useState(false)

  const handleCopyRequest = async () => {
    try {
      await navigator.clipboard.writeText(accessRequest)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main
      className="min-h-screen w-full bg-[#f8f9fc] text-[#191918] flex items-center justify-center px-6 py-16"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
    >
      <section className="w-full max-w-[460px] rounded-2xl border border-black/10 bg-white p-8 sm:p-10 text-center shadow-[0_24px_60px_rgba(15,23,42,0.08)]">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--qw2-primary,#0057ff)]/25 bg-[var(--qw2-primary,#0057ff)]/10 text-[var(--qw2-primary,#0057ff)]">
          <Lock size={28} strokeWidth={1.9} aria-hidden="true" />
        </div>

        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--qw2-primary,#0057ff)]">
          Acceso restringido
        </p>

        <h1 className="no-qw text-2xl font-bold tracking-[-0.02em] text-[#191918]">
          Módulo {moduleLabel} no habilitado
        </h1>

        <p className="mt-3 text-[15px] leading-relaxed text-[#4e4d4a]">
          {tenantName ? (
            <>
              Hola, <span className="font-semibold text-[#191918]">{tenantName}</span>.{' '}
            </>
          ) : (
            <>Hola.{' '}</>
          )}
          Por el momento no tienes acceso a{' '}
          <span className="font-semibold text-[#191918]">{moduleLabel}</span>. Si quieres una prueba o
          suscribirte a esta app, contáctanos.
        </p>

        <div className="mt-7 flex flex-col gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--qw2-primary,#0057ff)] px-5 py-3 text-[14.5px] font-bold text-white shadow-[0_12px_28px_rgba(0,87,255,0.22)] transition-colors hover:bg-[var(--qw2-primary-hover,#0046d5)]"
          >
            <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
            Solicitar permiso por WhatsApp
          </a>

          <button
            type="button"
            onClick={handleCopyRequest}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-black/12 bg-white px-5 py-2.5 text-[14.5px] font-semibold text-[#3e3d3b] transition-colors hover:bg-black/[0.03]"
          >
            {copied ? (
              <Check size={16} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Copy size={16} strokeWidth={1.9} aria-hidden="true" />
            )}
            {copied ? 'Solicitud copiada' : 'Copiar solicitud'}
          </button>

          <Link
            to="/"
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-black/12 bg-white px-5 py-2.5 text-[14.5px] font-semibold text-[#3e3d3b] transition-colors hover:bg-black/[0.03]"
          >
            <ArrowLeft size={16} strokeWidth={1.9} aria-hidden="true" />
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  )
}
