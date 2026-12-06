import {
  ClipboardList,
  FileSpreadsheet,
  FileText,
  Paperclip,
  Video,
  type LucideIcon,
} from 'lucide-react'

const RESOURCE_ICON_MAP: Record<string, LucideIcon> = {
  PDF: FileText,
  Video: Video,
  Ejercicio: FileText,
  Plantilla: ClipboardList,
  Archivo: Paperclip,
  Excel: FileSpreadsheet,
  Word: FileText,
}

export function ResourceTypeIcon({
  type,
  className = 'h-4 w-4 shrink-0',
}: {
  type?: string | null
  className?: string
}) {
  const Icon = (type && RESOURCE_ICON_MAP[type]) || Paperclip
  return <Icon className={className} />
}
