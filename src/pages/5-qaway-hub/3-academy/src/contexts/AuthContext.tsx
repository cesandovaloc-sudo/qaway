import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '@/lib/types'
import { isSuperAdmin, logoutUser } from '../../../../../config/auth'
import {
  getSesionCompartida,
  consultaCacheada,
  invalidarCacheAcceso,
  invalidarCacheClave,
} from '../../../../../router/sessionCache'

interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  isPlatformAdmin: boolean
  loading: boolean
  refreshProfile: () => Promise<void>
  signIn: (email: string, password: string) => Promise<{ user: User | null; session: Session | null }>
  signUp: (email: string, password: string, metadata?: Record<string, unknown>) => Promise<{ user: User | null; session: Session | null }>
  signInWithOAuth: (provider: 'google') => Promise<void>
  resetPassword: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [centralPlatformAdmin, setCentralPlatformAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const isPlatformAdmin =
    centralPlatformAdmin ||
    Boolean(user?.user_metadata?.is_platform_admin) ||
    Boolean(user?.email && isSuperAdmin(user.email))

  useEffect(() => {
    let active = true

    getSesionCompartida()
      .then(({ data: { session: nextSession } }) => {
        if (!active) return
        if (nextSession?.user) {
          setSession(nextSession)
          setUser(nextSession.user)
          fetchProfile(nextSession.user.id, nextSession.user.email)
        } else {
          setSession(null)
          setUser(null)
          setProfile(null)
          setCentralPlatformAdmin(false)
          setLoading(false)
        }
      })
      .catch((error) => {
        if (!active) return
        console.error('No se pudo leer la sesión de Academy:', error)
        setSession(null)
        setUser(null)
        setProfile(null)
        setCentralPlatformAdmin(false)
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active || event === 'INITIAL_SESSION') return
      if (event === 'SIGNED_OUT') {
        invalidarCacheAcceso()
      }
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        fetchProfile(nextSession.user.id, nextSession.user.email)
      } else {
        setProfile(null)
        setCentralPlatformAdmin(false)
        setLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchProfile(userId: string, userEmail?: string) {
    try {
      const emailToCheck = userEmail || user?.email || ''
      const resolved = await consultaCacheada(`acad_profile:${userId}`, async () => {
        const [acadRes, centralRes, membershipRes] = await Promise.all([
          supabase.from('acad_profiles').select('*').eq('id', userId).maybeSingle(),
          supabase
            .from('core_users')
            .select('id, email, full_name, avatar_url, phone, role, is_platform_admin')
            .eq('id', userId)
            .maybeSingle(),
          supabase
            .from('core_tenant_memberships')
            .select('role, status, is_default')
            .eq('user_id', userId)
            .eq('status', 'active')
            .order('is_default', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ])

        const centralUser = centralRes.data as {
          id: string
          email?: string
          full_name?: string
          avatar_url?: string | null
          phone?: string | null
          role?: string
          is_platform_admin?: boolean
        } | null
        const membership = membershipRes.data as { role?: string } | null
        const mapHubRole = (r?: string | null): Profile['role'] | null =>
          r === 'admin'
            ? 'admin'
            : r === 'editor'
              ? 'teacher'
              : r === 'support'
                ? 'support'
                : null

        const membershipRole = mapHubRole(membership?.role) ?? mapHubRole(centralUser?.role)

        const platformAdmin =
          Boolean(centralUser?.is_platform_admin) || isSuperAdmin(emailToCheck)
        setCentralPlatformAdmin(platformAdmin)

        if (acadRes.data) {
          const existing = acadRes.data as Profile
          return {
            ...existing,
            email: centralUser?.email || existing.email || emailToCheck,
            full_name: centralUser?.full_name || existing.full_name || emailToCheck,
            avatar_url: centralUser?.avatar_url ?? existing.avatar_url ?? null,
            phone: centralUser?.phone ?? null,
            role: platformAdmin ? 'admin' : membershipRole || existing.role,
          } satisfies Profile
        }

        // Auto-aprovisiona acad_profiles para usuarios ya autenticados en Supabase Central
        const derivedRole: Profile['role'] = platformAdmin ? 'admin' : membershipRole || 'student'
        const newProfilePayload = {
          id: userId,
          email: centralUser?.email || emailToCheck,
          full_name:
            centralUser?.full_name ||
            (emailToCheck ? emailToCheck.split('@')[0] : 'Usuario Qaway'),
          avatar_url: centralUser?.avatar_url ?? null,
          role: derivedRole,
        }

        const { data: created } = await supabase
          .from('acad_profiles')
          .upsert(newProfilePayload, { onConflict: 'id' })
          .select('*')
          .maybeSingle()

        return created
          ? ({ ...(created as Profile), role: derivedRole } satisfies Profile)
          : { ...newProfilePayload, created_at: new Date().toISOString() }
      })

      setProfile(resolved)
    } catch {
      const emailToCheck = userEmail || user?.email || ''
      if (isSuperAdmin(emailToCheck)) {
        setCentralPlatformAdmin(true)
        setProfile({
          id: userId,
          email: emailToCheck,
          full_name: 'Super Administrador Qaway',
          role: 'admin',
          created_at: new Date().toISOString(),
        })
      } else {
        setCentralPlatformAdmin(false)
        setProfile(null)
      }
    } finally {
      setLoading(false)
    }
  }

  async function signIn(email: string, password: string) {
    const cleanEmail = email.trim()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    if (error) throw error
    return data
  }

  async function signUp(email: string, password: string, metadata: Record<string, unknown> = {}) {
    const safeData: Record<string, unknown> = {}
    if (typeof metadata.full_name === 'string') {
      safeData.full_name = metadata.full_name.slice(0, 120)
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: safeData },
    })
    if (error) throw error
    return data
  }

  async function signInWithOAuth(provider: 'google') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/academy/app/panel` },
    })
    if (error) throw error
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login?redirect=/academy/app/panel`,
    })
    if (error) throw error
  }

  async function refreshProfile() {
    if (!user?.id) return
    invalidarCacheClave(`acad_profile:${user.id}`)
    invalidarCacheAcceso()
    const { data } = await supabase.auth.getUser()
    if (data?.user) {
      setUser(data.user)
    }
    await fetchProfile(user.id, data?.user?.email || user.email)
  }

  async function signOut() {
    invalidarCacheAcceso()
    try {
      await supabase.auth.signOut()
    } catch (_) {}
    logoutUser()
    setUser(null)
    setSession(null)
    setProfile(null)
    setCentralPlatformAdmin(false)
  }

  return (
    <AuthContext.Provider
      value={{ user, session, profile, isPlatformAdmin, loading, refreshProfile, signIn, signUp, signInWithOAuth, resetPassword, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
