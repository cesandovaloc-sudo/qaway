import React from 'react'
import { Link } from 'react-router-dom'
import { HeartPulse, ShieldCheck, Bell, PawPrint, Stethoscope, ArrowRight } from 'lucide-react'
import { VERTICAL_PROFILES, type ClinicaVertical, type VerticalProfile } from '../../config/verticals'
import { buildHomeUrl, buildLoginUrl, buildPanelUrl, buildVerticalHomeUrl, isHubRuntime } from '../../config/routes'

function RecordPreview({ profile }: { profile: VerticalProfile }) {
  const { preview } = profile
  return (
    <div className="bg-ink-2 border border-line rounded-2xl p-5 shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_20px_50px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center font-display font-bold text-accent">
            {preview.avatar}
          </span>
          <div>
            <p className="font-display font-bold text-sm">{preview.title}</p>
            <p className="text-[10px] text-muted">{preview.subtitle}</p>
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-success/15 text-success">
          {preview.status}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        {preview.vitals.map(m => (
          <div key={m.k} className="bg-ink-3 border border-line rounded-lg p-2.5 text-center">
            <p className="text-[9px] font-bold uppercase text-muted">{m.k}</p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">{m.v}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {preview.items.map(item => (
          <div key={item.label} className="flex items-center justify-between bg-ink-3 border border-line rounded-lg px-3 py-2 text-[11px]">
            <span className="text-muted">{item.label}</span>
            <span className="font-medium text-slate-900">{item.date}</span>
          </div>
        ))}
        <div className="flex items-center justify-between bg-warning/10 border border-warning/25 rounded-lg px-3 py-2 text-[11px]">
          <span className="text-warning">{preview.nextLabel}</span>
          <span className="font-medium text-warning">{preview.nextDate}</span>
        </div>
      </div>
    </div>
  )
}

function VerticalSelector() {
  return (
    <div className="min-h-[100dvh] bg-ink text-slate-900">
      <header className="border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center font-display font-bold text-sm">
              E
            </span>
            <span className="font-display font-bold tracking-tight">Expedientes Clínicos</span>
          </div>
          <Link to={buildPanelUrl()} className="text-xs bg-ink-2 hover:bg-ink-3 border border-line rounded-xl px-4 py-2 font-bold transition-colors">
            Entrar al panel
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-tight mb-4">
            Elige la especialidad de tu clínica
          </h1>
          <p className="text-muted-bright text-base">
            Cada entorno mantiene su propio flujo, terminología y fichas clínicas dedicadas sin mezclar conceptos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            to={buildVerticalHomeUrl('medica')}
            className="bg-ink-2 border border-line hover:border-accent-line rounded-2xl p-8 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
          >
            <div>
              <span className="w-12 h-12 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center mb-5">
                <Stethoscope className="w-6 h-6 text-accent" />
              </span>
              <h2 className="text-xl font-display font-bold mb-2">Clínica Médica</h2>
              <p className="text-sm text-muted-bright leading-relaxed mb-6">
                Para consultorios médicos, policlínicos y especialistas de salud humana. Historial SOAP, DNI, controles y recetas.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-accent">
              Ver versión Salud Humana <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          <Link
            to={buildVerticalHomeUrl('veterinaria')}
            className="bg-ink-2 border border-line hover:border-accent-line rounded-2xl p-8 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
          >
            <div>
              <span className="w-12 h-12 rounded-xl bg-accent-soft border border-accent-line flex items-center justify-center mb-5">
                <PawPrint className="w-6 h-6 text-accent" />
              </span>
              <h2 className="text-xl font-display font-bold mb-2">Clínica Veterinaria</h2>
              <p className="text-sm text-muted-bright leading-relaxed mb-6">
                Para clínicas y consultorios veterinarios. Cartilla de mascotas, especie, raza, microchip, tutores y refuerzos.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 text-sm font-bold text-accent">
              Ver versión Veterinaria <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </main>
    </div>
  )
}

export default function HomePage({ vertical }: { vertical?: ClinicaVertical }) {
  if (!vertical) {
    return <VerticalSelector />
  }

  const profile = VERTICAL_PROFILES[vertical]
  const BadgeIcon = vertical === 'human' ? Stethoscope : PawPrint
  const otherSlug = vertical === 'human' ? 'veterinaria' : 'medica'
  const otherLabel = vertical === 'human' ? 'Ver Veterinaria' : 'Ver Salud Humana'
  const panelEntryUrl = isHubRuntime() ? buildPanelUrl() : buildLoginUrl(undefined, profile.slug)

  return (
    <div className="min-h-[100dvh] bg-ink text-slate-900">
      <header className="border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-3">
          <Link to={buildHomeUrl()} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity" title="Ir al inicio">
            <span className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center font-display font-bold text-sm">
              {profile.appTitle.charAt(0)}
            </span>
            <span className="font-display font-bold tracking-tight">{profile.appTitle}</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to={buildVerticalHomeUrl(otherSlug)}
              className="text-xs text-muted hover:text-slate-900 px-3 py-2 font-semibold transition-colors"
            >
              {otherLabel}
            </Link>
            <Link
              to={panelEntryUrl}
              className="text-xs bg-ink-2 hover:bg-ink-3 border border-line rounded-xl px-4 py-2 font-bold transition-colors"
            >
              Entrar al panel
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6">
        <section className="pt-10 sm:pt-14 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
            <div>
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-accent bg-accent-soft border border-accent-line rounded-full px-4 py-1.5 mb-6">
                <BadgeIcon className="w-3.5 h-3.5" />
                {profile.badge}
              </span>
              <h1 className="text-4xl sm:text-5xl lg:text-[4.15rem] font-display font-bold tracking-tight leading-[1.02] mb-6">
                {profile.heroTitleLine1}
                <br />
                <span className="text-accent">{profile.heroTitleLine2}</span>
              </h1>
              <p className="text-muted-bright max-w-xl text-base sm:text-lg mb-10 leading-relaxed">
                {profile.heroDesc}
              </p>
              <Link
                to={panelEntryUrl}
                className="inline-flex items-center gap-2 bg-accent hover:bg-accent-hover active:scale-[0.98] text-white font-display font-bold px-8 py-4 rounded-xl transition-all"
              >
                {profile.ctaLabel} <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="lg:pl-4">
              <RecordPreview profile={profile} />
            </div>
          </div>
        </section>

        <section className="pb-14 border-t border-line pt-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-line overflow-hidden rounded-2xl border border-line">
            {profile.features.map((f, idx) => {
              const Icon = idx === 0 ? Stethoscope : idx === 1 ? Bell : ShieldCheck
              return (
                <div key={f.n} className="bg-ink-2 p-6 sm:p-7 flex flex-col">
                  <span className="text-[11px] font-semibold text-muted mb-8">{f.n}</span>
                  <Icon className="w-6 h-6 text-accent mb-4" />
                  <h3 className="font-display font-bold text-lg mb-2">{f.title}</h3>
                  <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="pb-20">
          <div className="bg-ink-2 border border-line rounded-2xl p-10 sm:p-12 flex flex-col items-center text-center gap-4">
            <HeartPulse className="w-8 h-8 text-accent" />
            <h2 className="text-2xl md:text-3xl font-display font-bold max-w-xl">
              {profile.closingTitle}
            </h2>
            <p className="text-muted max-w-lg text-sm">
              {profile.closingDesc}
            </p>
          </div>
        </section>
      </main>
    </div>
  )
}
