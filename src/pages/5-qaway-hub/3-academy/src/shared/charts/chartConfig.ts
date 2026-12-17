import type { CSSProperties } from 'react'

export const ACADEMY_CHART_TOOLTIP_PROPS: {
  isAnimationActive: boolean
  wrapperStyle: CSSProperties
  contentStyle: CSSProperties
  labelStyle: CSSProperties
  itemStyle: CSSProperties
} = {
  isAnimationActive: false,
  wrapperStyle: { zIndex: 30, pointerEvents: 'none' },
  contentStyle: {
    background: '#ffffff',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    fontSize: '12px',
    boxShadow: '0 4px 14px rgba(15,23,42,0.08)',
  },
  labelStyle: {
    fontWeight: 700,
    color: '#0f172a',
    marginBottom: '2px',
  },
  itemStyle: {
    fontWeight: 600,
    padding: '1px 0',
  },
}
