import React, { type ReactNode } from 'react'

export interface ModuleFooterProps {
  visibleCount: number
  totalCount: number
  entityLabel?: string
  actions?: ReactNode
}

export function ModuleFooter({
  visibleCount,
  totalCount,
  entityLabel = 'registros',
  actions,
}: ModuleFooterProps) {
  const start = totalCount === 0 ? 0 : 1
  const end = Math.min(visibleCount, totalCount)

  return (
    <footer className="footer">
      <div>
        Mostrando <strong className="text-main">{start}–{end}</strong> de{' '}
        <strong className="text-main">{totalCount}</strong> {entityLabel}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </footer>
  )
}
