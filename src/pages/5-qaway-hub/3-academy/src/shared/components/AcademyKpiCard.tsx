import type { ReactNode } from 'react'

export interface AcademyKpiCardProps {
  icon: ReactNode
  iconClassName: string
  value: ReactNode
  label: string
  badge?: ReactNode
  onClick?: () => void
  active?: boolean
  className?: string
}

export default function AcademyKpiCard({
  icon,
  iconClassName,
  value,
  label,
  badge,
  onClick,
  active = false,
  className = '',
}: AcademyKpiCardProps) {
  const interactiveClasses = onClick
    ? `text-left cursor-pointer ${
        active
          ? 'border-primary-500 bg-primary-50/40 ring-1 ring-primary-500/20'
          : ''
      }`
    : ''

  const rootClasses = [
    'card acad-kpi-card p-4 flex items-center gap-3',
    interactiveClasses,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClassName}`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-1">
          <span className="text-xl font-extrabold text-surface-900 tabular-nums leading-tight">
            {value}
          </span>
          {badge !== undefined && badge !== null && badge !== '' && (
            <span className="text-xs font-bold text-surface-500 tabular-nums">
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs font-medium text-surface-500 truncate">{label}</p>
      </div>
    </>
  )

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={rootClasses}>
        {content}
      </button>
    )
  }

  return <div className={rootClasses}>{content}</div>
}
