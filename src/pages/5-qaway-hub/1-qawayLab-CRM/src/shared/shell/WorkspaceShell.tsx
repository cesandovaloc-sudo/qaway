import type { ReactNode } from 'react';
import '../styles/crm.css';

interface WorkspaceShellProps {
  children: ReactNode;
}

/**
 * Contenedor único de workspace del CRM (estándar Hub §3.1).
 * Garantiza el MISMO padding, ancho útil y espaciado vertical para el 100%
 * de los módulos: aquí vive la única sangría de la app y ningún módulo define
 * su propio `padding`, `max-width` o `mx-auto`.
 */
export default function WorkspaceShell({ children }: WorkspaceShellProps) {
  return (
    <div className="crm-workspace flex flex-col min-h-full w-full min-w-0 px-5 md:px-8 py-6 gap-6">
      {children}
    </div>
  );
}
