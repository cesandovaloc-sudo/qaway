import React from 'react'
import { PanelRightOpen } from 'lucide-react'

export interface ModuleFooterProps {
  start: number
  end: number
  total: number
  unit?: string
  onDetail?: () => void
  detailLabel?: string
  detailOpen?: boolean
}

/**
 * Footer funcional del módulo: contador visible/total + acción de detalle.
 * Va dentro de la cápsula del workspace, no como barra suelta al pie de la ventana.
 */
export function ModuleFooter({
  start,
  end,
  total,
  unit = 'registros',
  onDetail,
  detailLabel = 'Ver Detalle',
  detailOpen = false
}: ModuleFooterProps) {
  return (
    <footer className="agentes-footer">
      <span className="agentes-footer-counter">
        Mostrando {start}–{end} de {total} {unit}
      </span>

      {onDetail && (
        <button
          type="button"
          className="agentes-btn agentes-btn-secondary"
          onClick={onDetail}
          aria-expanded={detailOpen}
          title="Abrir o cerrar la ficha de detalle del módulo"
        >
          <PanelRightOpen size={14} />
          <span>{detailOpen ? 'Cerrar Detalle' : detailLabel}</span>
        </button>
      )}
    </footer>
  )
}

export default ModuleFooter
