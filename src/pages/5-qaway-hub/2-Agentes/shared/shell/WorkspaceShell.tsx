import React from 'react'
import '../styles/agentes-workspace.css'

export interface WorkspaceShellProps {
  /** Cabecera uniforme del módulo (ModuleHeader). */
  header?: React.ReactNode
  /** Footer funcional del módulo (ModuleFooter). */
  footer?: React.ReactNode
  children: React.ReactNode
  className?: string
}

/**
 * Contenedor único de todos los módulos de Agentes Studio.
 * Garantiza la misma sangría, ancho útil y espaciado vertical para los 10 módulos.
 */
export function WorkspaceShell({ header, footer, children, className = '' }: WorkspaceShellProps) {
  return (
    <section className={`agentes-v1 ${className}`.trim()}>
      <div className="agentes-workspace">
        {header}
        <div className="agentes-workspace-body">{children}</div>
        {footer}
      </div>
    </section>
  )
}

export default WorkspaceShell
