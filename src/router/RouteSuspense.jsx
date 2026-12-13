import { Suspense } from 'react'

export function RouteLoading() {
  return (
    <div
      role="status"
      aria-label="Cargando página"
      className="min-h-[40vh] w-full flex flex-col items-center justify-center gap-4 select-none"
    >
      {/* Azul v2 (--qw2-primary): el loader es global y la web publica ya usa la marca azul. */}
      <span className="w-9 h-9 rounded-full border-[3px] border-zinc-300 border-t-[var(--qw2-primary,#0057ff)] animate-spin" />
      <span className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-400">Qaway · Cargando</span>
    </div>
  )
}

/** `fallback` permite que una app concreta (Gestor) use su propio loader. */
export function RouteSuspense({ children, fallback }) {
  return <Suspense fallback={fallback || <RouteLoading />}>{children}</Suspense>
}