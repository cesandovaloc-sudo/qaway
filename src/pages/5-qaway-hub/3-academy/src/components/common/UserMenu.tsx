import { Link } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  Award,
  ChevronDown,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react'

interface UserMenuProps {
  user: User | null
  profile: { full_name?: string | null; role?: string | null } | null
  signOut: () => Promise<void>
}

const menuItems = [
  { to: '/academy/app/panel', label: 'Mi Aprendizaje', icon: LayoutDashboard },
  { to: '/academy/app/panel/certificados', label: 'Certificados', icon: Award },
  { to: '/academy/app/panel/recursos', label: 'Recursos', icon: FolderOpen },
  { to: '/academy/app/panel/compras', label: 'Mis Compras', icon: ShoppingBag },
  { to: '/academy/app/panel/configuracion', label: 'Configuración', icon: Settings },
]

function formatShortName(name: string) {
  if (!name) return 'Usuario'
  // Si es un email, tomar la parte antes del @
  if (name.includes('@')) {
    const local = name.split('@')[0]
    return local.charAt(0).toUpperCase() + local.slice(1)
  }
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0]
  // "Nombre Apellido" → "Nombre A."
  const firstName = parts[0]
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase()
  return `${firstName} ${lastInitial}.`
}

function getInitial(name: string) {
  if (!name) return '?'
  const first = name.trim().charAt(0)
  return first.toUpperCase()
}

export default function UserMenu({ user, profile, signOut }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    function handleClickOutside(e: globalThis.MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [])

  const rawName = profile?.full_name || user?.email || ''
  const displayName = formatShortName(rawName)
  const initial = getInitial(rawName)
  const isTeacher = profile?.role === 'teacher'
  const isAdmin = profile?.role === 'admin'
  const isStudent = !isTeacher && !isAdmin && profile?.role !== 'editor' && profile?.role !== 'support'

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-surface-100"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700 transition-transform duration-200 hover:scale-105">
          {initial}
        </div>
        <span className="hidden sm:inline text-sm font-medium text-surface-700">
          {displayName}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-surface-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-64 origin-top-right rounded-[10px] border border-surface-200 bg-white p-2 shadow-lg ring-1 ring-black/5 z-50"
          role="menu"
        >
          <div className="border-b border-surface-100 px-3 pb-3 mb-1">
            <p className="text-sm font-semibold text-surface-900 truncate">{displayName}</p>
            <p className="text-xs text-surface-400 truncate">{user?.email}</p>
            {isTeacher && (
              <span className="mt-1 inline-block badge-primary">
                Docente
              </span>
            )}
            {isAdmin && (
              <span className="mt-1 inline-block badge bg-surface-100 text-surface-600">
                Administrador
              </span>
            )}
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-surface-700 transition-colors hover:bg-surface-100"
                role="menuitem"
              >
                <Icon className="h-4 w-4 text-surface-500 shrink-0" />
                {item.label}
              </Link>
            )
          })}

          {(isTeacher || isAdmin) && (
            <div className="border-t border-surface-100 mt-1 pt-1">
              {isAdmin && (
                <Link
                  to="/academy/app/admin"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-primary-600 transition-colors hover:bg-primary-50"
                  role="menuitem"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Panel Admin
                </Link>
              )}
              {isTeacher && (
                <Link
                  to="/academy/app/docente"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-primary-600 transition-colors hover:bg-primary-50"
                  role="menuitem"
                >
                  <GraduationCap className="h-4 w-4 shrink-0" />
                  Panel Docente
                </Link>
              )}
            </div>
          )}

          <div className="border-t border-surface-100 mt-1 pt-1">
            <button
              onClick={async () => {
                setOpen(false)
                try { await signOut() } catch {}
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50"
              role="menuitem"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
