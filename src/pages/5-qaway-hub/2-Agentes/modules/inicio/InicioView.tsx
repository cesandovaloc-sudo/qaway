import React, { useState } from 'react'
import type { TenantAgentWorkspace } from '../../types/agent.types'
import type { AgentesModuleKey } from '../../config/routes'
import { InicioViewContent } from './views/InicioViewContent'

export type InicioViewMode = 'general'

export interface InicioViewProps {
  workspace: TenantAgentWorkspace
  onNavigateTab: (tab: AgentesModuleKey) => void
}

/** Orquestador del módulo Inicio (shell único + viewMode listo). */
export function InicioView({ workspace, onNavigateTab }: InicioViewProps) {
  const [viewMode] = useState<InicioViewMode>('general')

  return (
    <section data-view-mode={viewMode} className="contents">
      <InicioViewContent workspace={workspace} onNavigateTab={onNavigateTab} />
    </section>
  )
}

export default InicioView
