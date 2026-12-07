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
  profile: { full_name?: string | null; role?: string | null; avatar_url?: string | null } | null
  signOut: () => Promise<void>
}

const menuItems = [
  { to: '/academy/app/panel', label: 'Mi Aprendizaje', icon: LayoutDashboard },
  { to: '/academy/app/panel/certificados', label: 'Certificados', icon: Award },
  { to: '/academy/app/panel/recursos', label: 'Recursos', icon: FolderOpen },
  { to: '/academy/app/panel/compras', label: 'Mis Compras', icon: ShoppingBag },
  { to: '/academy/app/panel/configuracion', label: 'Configuración', icon: Settings },
]

function formatDisplayName(name: string) {
  if (!name) return 'Usuario'
  if (name.includes('@')) {
    const local = name.split('@')[0]
    return local.charAt(0).toUpperCase() + local.slice(1)
  }
  return name.trim()
}

function getInitials(name: string) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

export default function UserMenu({ user, profile, signOut }: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const [avatarError, setAvatarError] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const rawAvatarUrl = profile?.avatar_url || null

  useEffect(() => {
    setAvatarError(false)
  }, [rawAvatarUrl])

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
  const displayName = formatDisplayName(rawName)
  const initials = getInitials(displayName)
  const avatarUrl = avatarError ? null : rawAvatarUrl
  const isTeacher = profile?.role === 'teacher'
  const isAdmin = profile?.role === 'admin'
  const roleLabel = isAdmin ? 'Admin plataforma' : isTeacher ? 'Docente' : 'Estudiante'

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2.5 rounded-[10px] border px-2.5 py-1.5 transition-all duration-150 ${
          open
            ? 'border-[#0066ff] bg-[#f8faff] shadow-[0_0_0_3px_rgba(0,102,255,0.15)]'
            : 'border-surface-200 bg-white hover:border-surface-300 hover:bg-surface-50'
        }`}
        aria-haspopup="true"
        aria-expanded={open}
        title="Opciones de perfil"
      >
        <div
          className="flex h-[34px] w-[34px] shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold text-white shadow-xs"
          style={{ background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)' }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-full w-full object-cover"
              onError={() => setAvatarError(true)}
            />
          ) : (
            initials
          )}
        </div>
        <div className="hidden sm:block text-left min-w-0">
          <span className="block text-[13px] font-bold leading-tight text-surface-900 truncate max-w-[140px]">
            {displayName}
          </span>
          <span className="block text-[11px] font-medium leading-tight text-surface-500 truncate max-w-[140px]">
            {roleLabel}
          </span>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-surface-500 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-[300px] origin-top-right rounded-[14px] border border-surface-200 bg-white p-4 shadow-xl ring-1 ring-black/5 z-50"
          role="menu"
        >
          <div className="flex items-center gap-3 border-b border-surface-100 pb-3.5 mb-2">
            <div
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white shadow-xs"
              style={{ background: 'linear-gradient(135deg, #0066ff 0%, #0052cc 100%)' }}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-full w-full object-cover"
                  onError={() => setAvatarError(true)}
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-surface-900 truncate">{displayName}</p>
              <p className="text-xs text-surface-500 truncate">{user?.email}</p>
              <span className="mt-1.5 inline-block rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-2 py-0.5 text-[11px] font-bold text-[#0066ff]">
                {roleLabel}
              </span>
            </div>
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
