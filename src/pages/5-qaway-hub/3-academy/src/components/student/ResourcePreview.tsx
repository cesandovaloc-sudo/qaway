import { FileText } from 'lucide-react'
import { type StudentResource } from '@/lib/services/resources'
import { ResourceTypeIcon } from '@/shared/icons/ResourceTypeIcon'

export default function ResourcePreview({ resource, onClose }: { resource: StudentResource; onClose: () => void }) {
  const isPdf = resource.type === 'PDF'

  if (!resource?.file_url) {
    return (
      <div className="space-y-4">
        <ResourcePreviewHeader resource={resource} onClose={onClose} />
        <div className="rounded-lg border border-surface-200 bg-surface-50 p-8 text-center">
          <FileText className="h-8 w-8 mx-auto mb-3 text-surface-400" />
          <p className="text-sm text-surface-500">Archivo no disponible para vista previa.</p>
        </div>
        <BackButton onClick={onClose} />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <ResourcePreviewHeader resource={resource} onClose={onClose} />

      {isPdf ? (
        <div className="overflow-hidden rounded-lg border border-surface-200 bg-surface-50">
          <object
            data={resource.file_url ?? undefined}
            type="application/pdf"
            className="h-[600px] w-full"
          >
            <div className="p-8 text-center">
              <FileText className="h-8 w-8 mx-auto mb-3 text-surface-400" />
              <p className="text-sm text-surface-500 mb-4">
                Tu navegador no puede mostrar este PDF incrustado.
              </p>
              <ResourceOpenActions resource={resource} />
            </div>
          </object>
        </div>
      ) : (
        <div className="rounded-lg border border-surface-200 bg-surface-50 p-8 text-center">
          <FileText className="h-8 w-8 mx-auto mb-3 text-surface-400" />
          <p className="text-sm text-surface-500 mb-4">
            Este formato no tiene vista previa integrada. Ábrelo o descárgalo para consultarlo.
          </p>
          <ResourceOpenActions resource={resource} />
        </div>
      )}

      <BackButton onClick={onClose} />
    </div>
  )
}

function ResourceOpenActions({ resource }: { resource: StudentResource }) {
  const isLink = resource.type === 'Enlace'
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <a
        href={resource.file_url ?? undefined}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary text-xs"
      >
        Abrir en nueva pestaña
      </a>
      {!isLink && (
        <a
          href={resource.file_url ?? undefined}
          download
          className="btn-primary text-xs"
        >
          Descargar
        </a>
      )}
    </div>
  )
}

function ResourcePreviewHeader({ resource, onClose }: { resource: StudentResource; onClose: () => void }) {
  const isLink = resource.type === 'Enlace'
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 min-w-0">
        <span className="shrink-0 text-primary-600"><ResourceTypeIcon type={resource.type} className="h-5 w-5" /></span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-surface-900 truncate">{resource.title}</p>
          <p className="text-xs text-surface-400">{resource.type}{resource.file_size ? ` · ${resource.file_size}` : ''}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <a
          href={resource.file_url ?? undefined}
          {...(isLink ? {} : { download: true })}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost text-xs px-3 py-1.5 text-primary-600 font-semibold"
        >
          {isLink ? 'Abrir enlace' : 'Descargar'}
        </a>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-surface-400 hover:bg-surface-100 hover:text-surface-700 transition-colors"
          data-tooltip="Cerrar vista previa"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
    >
      ← Volver a recursos
    </button>
  )
}
