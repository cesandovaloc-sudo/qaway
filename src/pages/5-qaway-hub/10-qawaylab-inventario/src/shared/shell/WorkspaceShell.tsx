import React, { forwardRef } from 'react'

export interface WorkspaceShellProps {
  id?: string
  className?: string
  isFullscreen?: boolean
  capsule?: boolean
  footer?: React.ReactNode
  children: React.ReactNode
}

/**
 * Contenedor universal de módulo para QawayLab Inventario.
 * Garantiza sangrías, ancho útil y cápsula con footer acoplado idénticos al 100%.
 */
const WorkspaceShell = forwardRef<HTMLDivElement, WorkspaceShellProps>(
  ({ id, className = '', isFullscreen = false, capsule = true, footer, children }, ref) => {
    const rootClasses = ['inv-workspace', isFullscreen ? 'is-fullscreen' : '', className]
      .filter(Boolean)
      .join(' ')

    return (
      <div ref={ref} id={id} className={rootClasses}>
        {capsule ? (
          <section className="inv-capsule">
            <div className="inv-capsule-body">{children}</div>
            {footer}
          </section>
        ) : (
          <>
            {children}
            {footer}
          </>
        )}
      </div>
    )
  },
)

WorkspaceShell.displayName = 'WorkspaceShell'

export default WorkspaceShell
