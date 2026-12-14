import React from 'react'

export interface MetricCardProps {
  icon: React.ReactNode
  label: string
  value: React.ReactNode
  note?: React.ReactNode
  stroke?: string
  points?: string
}

/**
 * Tarjeta KPI compartida para el 100% de los módulos de Inventario.
 * Consume los estilos scoped de `src/shared/styles/panel-system.css`.
 */
export default function MetricCard({
  icon,
  label,
  value,
  note,
  stroke = '#0066ff',
  points,
}: MetricCardProps) {
  return (
    <div className="pxp-metric">
      <div className="pxp-metric-top">
        <span className="pxp-metric-label">{label}</span>
        <div className="pxp-metric-icon">{icon}</div>
      </div>
      <div className="pxp-metric-value">{value}</div>
      {points ? (
        <svg viewBox="0 0 100 20" className="w-full h-5 mt-2" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={points}
            fill="none"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      {note ? <div className="pxp-metric-note">{note}</div> : null}
    </div>
  )
}
