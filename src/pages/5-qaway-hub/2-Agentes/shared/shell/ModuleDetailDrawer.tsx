import { useEffect } from 'react'
import { X } from 'lucide-react'
import { AGENTES_MODULE_LABELS } from '../../config/navigation'
import type { AgentesModuleKey } from '../../config/routes'
import type { TenantAgentWorkspace } from '../../types/agent.types'
import { getModuleDetailFacts } from './moduleMetrics'

export interface ModuleDetailDrawerProps {
  module: AgentesModuleKey
  workspace: TenantAgentWorkspace
  open: boolean
  onClose: () => void
}

/**
 * Ficha de detalle del módulo abierta desde el footer (`Ver Detalle`).
 * Muestra el estado real del workspace activo, no datos de demo.
 */
export function ModuleDetailDrawer({ module, workspace, open, onClose }: ModuleDetailDrawerProps) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const facts = getModuleDetailFacts(module, workspace)

  return (
    <div
      className="agentes-detail-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <aside
        className="agentes-detail-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Detalle de ${AGENTES_MODULE_LABELS[module]}`}
      >
        <div className="agentes-detail-head">
          <div>
            <h2>Detalle del módulo</h2>
            <p>{AGENTES_MODULE_LABELS[module]}</p>
          </div>
          <button
            type="button"
            className="agentes-detail-close"
            onClick={onClose}
            aria-label="Cerrar detalle"
          >
            <X size={16} />
          </button>
        </div>

        <div className="agentes-detail-body">
          <section className="agentes-detail-group">
            <h3>Workspace</h3>
            <dl>
              {facts.general.map((fact) => (
                <div className="agentes-detail-fact" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="agentes-detail-group">
            <h3>Estado del módulo</h3>
            <dl>
              {facts.module.map((fact) => (
                <div className="agentes-detail-fact" key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </aside>
    </div>
  )
}

export default ModuleDetailDrawer
