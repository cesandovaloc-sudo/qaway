import type { ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

interface AcademyConfirmModalProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  confirmIcon?: ReactNode
  cancelLabel?: string
  variant?: 'primary' | 'danger' | 'info'
  hideCancel?: boolean
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function AcademyConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  confirmIcon,
  cancelLabel = 'Cancelar',
  variant = 'primary',
  hideCancel = false,
  loading = false,
  onConfirm,
  onCancel,
}: AcademyConfirmModalProps) {
  if (!open) return null

  const iconWrapClass =
    variant === 'danger'
      ? 'bg-red-50 text-red-600'
      : variant === 'info'
        ? 'bg-emerald-50 text-emerald-600'
        : 'bg-primary-50 text-primary-600'

  const confirmBtnClass = variant === 'danger' ? 'btn-danger' : 'btn-primary'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="acad-confirm-title"
    >
      <div className="card w-full max-w-md bg-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconWrapClass}`}>
              {variant === 'danger' ? (
                <AlertTriangle className="h-5 w-5" />
              ) : variant === 'info' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <Info className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 id="acad-confirm-title" className="text-base font-bold text-surface-900">
                {title}
              </h3>
              <p className="content-list-item mt-1 leading-relaxed">{message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-surface-400 transition-colors hover:bg-surface-100 hover:text-surface-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          {!hideCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="btn-secondary"
            >
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={confirmBtnClass}
          >
            {loading ? (
              'Procesando...'
            ) : (
              <>
                {confirmLabel}
                {confirmIcon}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
