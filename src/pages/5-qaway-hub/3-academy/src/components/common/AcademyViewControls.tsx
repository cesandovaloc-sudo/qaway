import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BookOpen, Check, ChevronDown, GraduationCap, Home, ShieldCheck } from 'lucide-react'

export type AcademyViewMode = 'admin' | 'teacher' | 'student'

const VIEW_MODE_KEY = 'qaway.academy.viewMode'

interface AcademyViewControlsProps {
  isAdminOrSupport: boolean
  isTeacherOrEditor: boolean
  isPlatformAdmin?: boolean
}

export function resolveAcademyViewMode(
  pathname: string,
  isAdminOrSupport: boolean,
  isTeacherOrEditor: boolean
): AcademyViewMode {
  if (!isAdminOrSupport && !isTeacherOrEditor) return 'student'

  if (pathname.startsWith('/academy/app/admin')) {
    return isAdminOrSupport ? 'admin' : 'teacher'
  }
  if (pathname.startsWith('/academy/app/docente')) {
    return 'teacher'
  }
  if (pathname === '/academy/app/panel' || (pathname.startsWith('/academy/app/panel/') && !pathname.startsWith('/academy/app/panel/configuracion'))) {
    return 'student'
  }

  try {
    const saved = sessionStorage.getItem(VIEW_MODE_KEY) as AcademyViewMode | null
    if (saved === 'admin' && isAdminOrSupport) return 'admin'
    if (saved === 'teacher' && (isAdminOrSupport || isTeacherOrEditor)) return 'teacher'
    if (saved === 'student') return 'student'
  } catch {
    // ignore storage errors
  }

  return isAdminOrSupport ? 'admin' : 'teacher'
}

export default function AcademyViewControls({
  isAdminOrSupport,
  isTeacherOrEditor,
  isPlatformAdmin = false,
}: AcademyViewControlsProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  const canSwitch = isAdminOrSupport || isTeacherOrEditor
  const currentView = resolveAcademyViewMode(location.pathname, isAdminOrSupport, isTeacherOrEditor)

  useEffect(() => {
    try {
      sessionStorage.setItem(VIEW_MODE_KEY, currentView)
    } catch {
      // ignore
    }
  }, [currentView])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  const options: Array<{
    id: AcademyViewMode
    label: string
    to: string
    Icon: typeof ShieldCheck
  }> = [
    ...(isAdminOrSupport
      ? [{ id: 'admin' as const, label: 'Administrador', to: '/academy/app/admin', Icon: ShieldCheck }]
      : []),
    ...(isAdminOrSupport || isTeacherOrEditor
      ? [{ id: 'teacher' as const, label: 'Docente', to: '/academy/app/docente', Icon: GraduationCap }]
      : []),
    { id: 'student' as const, label: 'Estudiante', to: '/academy/app/panel', Icon: BookOpen },
  ]

  const activeOption = options.find((o) => o.id === currentView) || options[0]
  const ActiveIcon = activeOption.Icon

  if (!isPlatformAdmin && !canSwitch) {
    return null
  }

  return (
    <div className="flex items-center gap-2">
      {isPlatformAdmin && (
        <Link
          to="/hub/panel"
          data-tooltip="Ir al Panel Hub"
          aria-label="Ir al Panel Hub"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-surface-200 bg-white text-surface-700 transition-colors hover:bg-surface-50 hover:text-primary-600"
        >
          <Home className="h-4 w-4" />
        </Link>
      )}

      {canSwitch && (
        <div className="relative" ref={wrapRef}>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-surface-200 bg-white px-3 text-[13px] font-semibold text-surface-700 transition-colors hover:bg-surface-50 hover:text-surface-900 cursor-pointer"
          >
            <ActiveIcon className="h-4 w-4 text-primary-600" />
            <span>Vista: {activeOption.label}</span>
            <ChevronDown className={`h-3.5 w-3.5 text-surface-400 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="absolute left-0 top-full z-50 mt-1.5 w-48 rounded-xl border border-surface-200 bg-white p-1.5 shadow-lg">
              {options.map((opt) => {
                const Icon = opt.Icon
                const selected = opt.id === currentView
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      try {
                        sessionStorage.setItem(VIEW_MODE_KEY, opt.id)
                      } catch {
                        // ignore
                      }
                      navigate(opt.to)
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors cursor-pointer ${
                      selected
                        ? 'bg-primary-50 font-semibold text-primary-700'
                        : 'text-surface-700 hover:bg-surface-50 hover:text-surface-900'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{opt.label}</span>
                    </span>
                    {selected && <Check className="h-3.5 w-3.5 text-primary-600" />}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
