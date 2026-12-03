import type { ReactNode } from 'react';

interface ModuleFooterProps {
  label: string;
  from: number;
  to: number;
  total: number;
  actions?: ReactNode;
}

/**
 * Footer funcional oficial de cada módulo del CRM (estándar Hub §3.1):
 * izquierda con el contador dinámico `Mostrando X–Y de Z` y derecha con las
 * acciones rápidas del módulo. Deja resguardo a la derecha frente a los
 * botones flotantes del asistente (52 px + margen) y es sticky dentro del
 * lienzo con scroll.
 */
export default function ModuleFooter({ label, from, to, total, actions }: ModuleFooterProps) {
  return (
    <footer className="footer sticky bottom-0 z-20 -mx-5 md:-mx-8 -mb-6 mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 bg-[#fafafa]/95 py-3 pl-5 pr-24 text-xs text-zinc-500 backdrop-blur-md md:pl-8 md:pr-32">
      <span className="font-medium">
        Mostrando{' '}
        <strong className="font-bold text-zinc-700">
          {from}–{to}
        </strong>{' '}
        de <strong className="font-bold text-zinc-700">{total}</strong> {label}
      </span>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </footer>
  );
}
