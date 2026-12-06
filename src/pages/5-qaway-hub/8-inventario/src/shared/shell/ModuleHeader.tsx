import React from 'react'

export interface ModuleHeaderProps {
  title: string
  description: string
  icon?: React.ReactNode
  actions?: React.ReactNode
}

/** Encabezado universal compartido por el 100% de los módulos de Inventario. */
export default function ModuleHeader({ title, description, icon, actions }: ModuleHeaderProps) {
  return (
    <header className="inv-header">
      <div className="inv-heading">
        {icon ? <span className="inv-heading-icon">{icon}</span> : null}
        <div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
      </div>
      {actions ? <div className="inv-head-actions">{actions}</div> : null}
    </header>
  )
}
