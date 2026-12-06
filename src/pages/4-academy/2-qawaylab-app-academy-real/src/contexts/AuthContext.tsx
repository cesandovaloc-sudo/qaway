import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { Session, User } from '@supabase/supabase-js'
import type { Profile } from '@/lib/types'
import { isSuperAdmin, logoutUser } from '../../../../../config/auth'

interface AuthContextValue {
  user: User | null
  session: Session | null
  profile: Profile | null
  loading: boolean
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
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (session?.user) {
          setSession(session)
          setUser(session.user)
          fetchProfile(session.user.id, session.user.email)
        } else {
          setSession(null)
          setUser(null)
          setProfile(null)
          setLoading(false)
        }
      })
      .catch((error) => {
        console.error('No se pudo leer la sesión de Academy:', error)
        setSession(null)
        setUser(null)
        setProfile(null)
        setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        fetchProfile(nextSession.user.id, nextSession.user.email)
      } else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchProfile(userId: string, userEmail?: string) {
    try {
      const emailToCheck = userEmail || user?.email || ''
      const [acadRes, centralRes] = await Promise.all([
        supabase.from('acad_profiles').select('*').eq('id', userId).maybeSingle(),
        supabase
          .from('users')
          .select('id, email, full_name, avatar_url, role, is_platform_admin')
          .eq('id', userId)
          .maybeSingle(),
      ])

      const centralUser = centralRes.data as {
        id: string
        email?: string
        full_name?: string
        avatar_url?: string | null
        role?: string
        is_platform_admin?: boolean
      } | null

      const platformAdmin =
        Boolean(centralUser?.is_platform_admin) || isSuperAdmin(emailToCheck)

      if (acadRes.data) {
        const existing = acadRes.data as Profile
        setProfile({
          ...existing,
          email: existing.email || centralUser?.email || emailToCheck,
          full_name: existing.full_name || centralUser?.full_name || emailToCheck,
          avatar_url: existing.avatar_url ?? centralUser?.avatar_url ?? null,
          role: platformAdmin ? 'admin' : existing.role,
        })
        return
      }

      // Auto-aprovisiona acad_profiles para usuarios ya autenticados en Supabase Central
      const derivedRole: Profile['role'] = platformAdmin ? 'admin' : 'student'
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

      setProfile((created as Profile) || { ...newProfilePayload, created_at: new Date().toISOString() })
    } catch {
      const emailToCheck = userEmail || user?.email || ''
      if (isSuperAdmin(emailToCheck)) {
        setProfile({
          id: userId,
          email: emailToCheck,
          full_name: 'Super Administrador Qaway',
          role: 'admin',
          created_at: new Date().toISOString(),
        })
      } else {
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
      redirectTo: `${window.location.origin}/academy/app/acceder`,
    })
    if (error) throw error
  }

  async function signOut() {
    try {
      await supabase.auth.signOut()
    } catch (_) {}
    logoutUser()
    setUser(null)
    setSession(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, session, profile, loading, signIn, signUp, signInWithOAuth, resetPassword, signOut }}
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
