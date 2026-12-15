import React from 'react'

export interface ModuleFooterProps {
  visibleStart: number
  visibleEnd: number
  total: number
  label?: string
  actions?: React.ReactNode
}

/**
 * Footer acoplado dentro de la cápsula del contenido.
 * Muestra contador dinámico `Mostrando X–Y de Z registros` y acciones rápidas.
 */
export default function ModuleFooter({
  visibleStart,
  visibleEnd,
  total,
  label = 'registros',
  actions,
}: ModuleFooterProps) {
  return (
    <footer className="footer">
      <span>
        Mostrando {visibleStart} a {visibleEnd} de {total} {label}
      </span>
      {actions ? <div className="inv-footer-actions">{actions}</div> : null}
    </footer>
  )
}
