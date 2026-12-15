import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Calendar,
  ExternalLink,
  FileEdit,
  FolderKanban,
  Globe,
  GraduationCap,
  LayoutGrid,
  Package,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react'

export interface AppSwitcherDropdownProps {
  isOpen: boolean
  onClose: () => void
  allowedAppSlugs?: string[] | null
}

interface HubAppItem {
  slug: string
  name: string
  desc: string
  path: string
  icon: LucideIcon
  badge: string
}

const ALL_APPS: HubAppItem[] = [
  {
    slug: 'gestor-proyectos',
    name: 'Gestor de Proyectos',
    desc: 'Suite P6, Scrum y Monitoreo Territorial',
    path: '/hub/proyectos',
    icon: FolderKanban,
    badge: 'Pro',
  },
  {
    slug: 'crm',
    name: 'CRM Comercial & Leads',
    desc: 'Gestión de oportunidades y pipeline',
    path: '/hub/crm',
    icon: BarChart3,
    badge: 'Pro',
  },
  {
    slug: 'inventario',
    name: 'Inventario & ERP Comercial',
    desc: 'Control de stock, compras y facturación',
    path: '/hub/inventario',
    icon: Package,
    badge: 'Pro',
  },
  {
    slug: 'blog',
    name: 'Editor de Blog & Artículos',
    desc: 'Redactor visual Tiptap con SEO y anclas',
    path: '/hub/blog-editor',
    icon: FileEdit,
    badge: 'Pro',
  },
  {
    slug: 'agenda',
    name: 'Agenda & Citas',
    desc: 'Gestión de citas, calendario y reservas',
    path: '/hub/agenda',
    icon: Calendar,
    badge: 'Pro',
  },
  {
    slug: 'academia',
    name: 'Qaway Academy',
    desc: 'LMS de cursos, lecciones y certificados',
    path: '/academy/app/panel',
    icon: GraduationCap,
    badge: 'LMS',
  },
  {
    slug: 'clinica',
    name: 'Gestión de Clínicas',
    desc: 'Pacientes, historias clínicas y citas',
    path: '/hub/clinica',
    icon: Stethoscope,
    badge: 'Pro',
  },
]

export function AppSwitcherDropdown({
  isOpen,
  onClose,
  allowedAppSlugs = null,
}: AppSwitcherDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement | null>(null)
  const location = useLocation()

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const apps = Array.isArray(allowedAppSlugs)
    ? ALL_APPS.filter((a) => allowedAppSlugs.includes(a.slug))
    : ALL_APPS

  return (
    <div
      ref={dropdownRef}
      className="absolute left-0 top-[calc(100%+8px)] mt-0 w-80 rounded-xl border border-zinc-200 bg-white p-3 shadow-[0_20px_60px_rgba(0,0,0,0.15)] ring-1 ring-black/5 z-[100] text-left"
    >
      <div className="pb-2 border-b border-zinc-100">
        <p className="px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-zinc-400">
          Aplicaciones del Ecosistema
        </p>
        <div className="space-y-1 mt-1">
          {apps.map((app) => {
            const Icon = app.icon
            const isCurrent = location.pathname.startsWith(app.path)
            return (
              <Link
                key={app.path}
                to={app.path}
                onClick={onClose}
                className={`flex items-start gap-3 p-2.5 rounded-xl transition-all ${
                  isCurrent
                    ? 'bg-[#eff6ff] text-[#0f172a] font-medium border border-[#bfdbfe]'
                    : 'hover:bg-slate-50 text-slate-700 hover:text-slate-950'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                    isCurrent ? 'bg-[#0066ff] text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold truncate ${isCurrent ? 'text-[#0066ff]' : 'text-slate-900'}`}>
                      {app.name}
                    </span>
                    <span
                      className={`text-[12px] font-bold px-1.5 py-0.5 rounded ${
                        isCurrent ? 'bg-[#0066ff] text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {app.badge}
                    </span>
                  </div>
                  <p
                    className={`text-[12px] truncate mt-0.5 ${
                      isCurrent ? 'text-slate-600' : 'text-slate-500'
                    }`}
                  >
                    {app.desc}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      <div className="pt-2">
        <p className="px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-zinc-400">
          Portales Globales
        </p>
        <a
          href="https://www.qawaylab.com"
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#eff6ff] text-[#0066ff] flex items-center justify-center">
              <Globe size={16} />
            </div>
            <span>Web Pública (www.qawaylab.com)</span>
          </div>
          <ExternalLink size={14} className="text-zinc-400" />
        </a>

        <Link
          to="/hub"
          onClick={onClose}
          className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
              <LayoutGrid size={16} />
            </div>
            <span>Hub Central de Aplicaciones</span>
          </div>
        </Link>

        <Link
          to="/hub/biblioteca"
          onClick={onClose}
          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
            location.pathname.startsWith('/hub/biblioteca')
              ? 'bg-[#eff6ff] text-[#0066ff] border border-[#bfdbfe]'
              : 'text-slate-700 hover:bg-slate-50 hover:text-slate-950'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                location.pathname.startsWith('/hub/biblioteca')
                  ? 'bg-[#0066ff] text-white'
                  : 'bg-indigo-500/10 text-indigo-600'
              }`}
            >
              <BookOpen size={16} />
            </div>
            <span>Biblioteca de Recursos &amp; IAs</span>
          </div>
        </Link>
      </div>
    </div>
  )
}
