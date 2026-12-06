import MovimientosPanelLiteral from '@/modules/movements/views/MovementsPanelLiteral.jsx'
import MovimientosPanelOriginal from '@/modules/movements/views/MovementsPanel.jsx'

export default function MovementsPage() {
  return (
    <div className="w-full">
      <MovimientosPanelLiteral />
      <MovimientosPanelOriginal />
    </div>
  )
}
