import type { LucideIcon } from 'lucide-react';

interface ModuleHeaderProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

/**
 * Bloque de identidad de cabecera de cada módulo del CRM: icono, título y
 * subtítulo. Es el patrón de `Resumen` y ninguna vista lo replica a mano.
 * La fila contenedora y las acciones de la derecha viven en cada vista.
 */
export default function ModuleHeader({ icon: Icon, title, subtitle }: ModuleHeaderProps) {
  return (
    <div className="flex items-center gap-3.5">
      <div className="w-[38px] h-[38px] rounded-[10px] bg-zinc-100 border border-zinc-200/80 text-zinc-800 flex items-center justify-center shrink-0 shadow-2xs">
        <Icon size={20} strokeWidth={1.8} />
      </div>
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-zinc-900 leading-tight m-0">
          {title}
        </h1>
        <p className="text-[13px] md:text-[14px] text-zinc-500 font-medium mt-1 leading-normal">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
