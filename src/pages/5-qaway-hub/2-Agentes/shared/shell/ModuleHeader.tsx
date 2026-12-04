import React from 'react'
import type { LucideIcon } from 'lucide-react'

export interface ModuleHeaderProps {
  /** Ruta corta de contexto, ej. "Hub / Agentes / Entrenamiento". */
  eyebrow?: string
  title: string
  description: string
  icon?: LucideIcon
  badge?: string | number
  actions?: React.ReactNode
}

/**
 * Cabecera uniforme de módulo (equivalente a ModuleHeader del estándar Hub).
 * Se usa en el 100% de los módulos de Agentes, incluido el dashboard.
 */
export function ModuleHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  badge,
  actions
}: ModuleHeaderProps) {
  return (
    <header className="agentes-module-header">
      <div className="agentes-module-heading">
        {Icon && (
          <span className="agentes-module-icon" aria-hidden="true">
            <Icon size={22} />
          </span>
        )}
        <div className="agentes-module-copy">
          {eyebrow && <span className="agentes-module-eyebrow">{eyebrow}</span>}
          <div className="agentes-module-title-row">
            <h1>{title}</h1>
            {badge !== undefined && <span className="agentes-module-badge">{badge}</span>}
          </div>
          <p>{description}</p>
        </div>
      </div>
      {actions && <div className="agentes-module-actions">{actions}</div>}
    </header>
  )
}

export default ModuleHeader
