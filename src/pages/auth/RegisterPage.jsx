import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Lock, Mail, ArrowRight, User, Eye, EyeOff } from 'lucide-react'
import { getSupabaseClient, APP_BASE_URL } from '@/pages/5-qaway-hub/14-blog/services/supabaseClient'

// Registro Hub: MISMO diseño del login (dos paneles), solo suma el campo
// Nombre hacia abajo. Crea la cuenta y continúa a /onboarding.

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [oauthLoading, setOauthLoading] = useState('')

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const rawRedirect = searchParams.get('redirect')
  const redirectTarget = (rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//'))
    ? rawRedirect
    : '/onboarding/tu-plan'

  async function handleRegister(e) {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError('Escribe tu nombre.')
      return
    }
    if (lastName.trim().length < 2) {
      setError('Escribe tus apellidos.')
      return
    }
    if (password.length < 8) {
      setError('Mínimo 8 caracteres.')
      return
    }
    setLoading(true)
    try {
      const supabase = getSupabaseClient()
      if (!supabase) {
        setError('Servicio de autenticación no disponible.')
        return
      }
      const composedName = `${name.trim()} ${lastName.trim()}`.replace(/\s+/g, ' ').trim()
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: composedName, last_name: lastName.trim() },
          emailRedirectTo: `${APP_BASE_URL}/onboarding/tu-plan`,
        },
      })
      if (error) throw error
      if (data.session) {
        // Ruta canónica (aprobado 2026-09-23): ?redirect= explícito gana SOLO si el
        // usuario ya tiene marca (invitado). Cuenta nueva sin marca → /onboarding/tu-plan.
        let target = rawRedirect || null
        try {
          const { data: me } = await supabase.from('core_users').select('tenant_id, is_platform_admin').eq('id', data.user.id).maybeSingle()
          if (!target) target = (me && me.tenant_id !== null) ? '/hub/panel' : '/onboarding/tu-plan'
        } catch (_) {
          target = target || '/onboarding/tu-plan'
        }
        navigate(target, { replace: true })
        return
      } else {
        navigate(`/login?registered=1&email=${encodeURIComponent(email.trim())}`, { replace: true })
      }
    } catch (err) {
      setError(err.message || 'No se pudo crear la cuenta.')
    } finally {
      setLoading(false)
    }
  }

  async function handleOAuth(provider) {
    setError('')
    setOauthLoading(provider)
    try {
      const supabase = getSupabaseClient()
      if (!supabase) {
        setError('Servicio de autenticación no disponible.')
        return
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${APP_BASE_URL}${redirectTarget}` },
      })
      if (error) throw error
    } catch (err) {
      setError(err.message || 'No se pudo continuar.')
    } finally {
      setOauthLoading('')
    }
  }

  return (
    <>
      <div className="mb-6 text-center lg:text-left">
        <h2 className="mb-1.5 text-2xl font-black text-[var(--qw2-text-primary)] sm:text-3xl">Crear cuenta</h2>
        <p className="text-sm text-[var(--qw2-text-muted)]">Únete al ecosistema de trabajo Qaway Lab.</p>
      </div>

      {/* Selector: Iniciar Sesión / Crear Cuenta */}
      <div className="mb-6 flex rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] p-1">
        <Link
          to={redirectTarget !== '/onboarding' ? `/login?redirect=${encodeURIComponent(redirectTarget)}` : '/login'}
          className="flex-1 rounded-lg py-2.5 text-center text-xs font-bold text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
        >
          Iniciar Sesión
        </Link>
        <button
          type="button"
          className="flex-1 rounded-lg bg-white py-2.5 text-xs font-bold text-[var(--qw2-primary)] shadow-sm"
        >
          Crear Cuenta
        </button>
      </div>

      {/* OAuth */}
      <div className="mb-6 space-y-3">
        <button
          type="button"
          onClick={() => handleOAuth('google')}
          disabled={!!oauthLoading}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-[var(--qw2-border-light)] bg-white py-3 text-sm font-semibold text-[var(--qw2-text-primary)] transition-all hover:border-[var(--qw2-primary)]/40 hover:bg-[var(--qw2-surface-ice)] active:scale-[0.98] disabled:opacity-60"
        >
          {oauthLoading === 'google' ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--qw2-primary)] border-t-transparent" />
          ) : (
            <svg className="h-5 w-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
          )}
          Continuar con Google
        </button>
      </div>

      {/* Divisor */}
      <div className="mb-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--qw2-border-light)]" />
        <span className="text-xs font-medium text-[var(--qw2-text-muted)]">o con correo</span>
        <div className="h-px flex-1 bg-[var(--qw2-border-light)]" />
      </div>

      {/* Formulario nombre + correo + contraseña */}
      <form onSubmit={handleRegister} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
              Nombre
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                <User className="h-5 w-5 text-[var(--qw2-text-muted)]" />
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3 pl-12 pr-4 font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
                placeholder="Tu nombre"
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
              Apellidos
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                <User className="h-5 w-5 text-[var(--qw2-text-muted)]" />
              </div>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3 pl-12 pr-4 font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
                placeholder="Tus apellidos"
                required
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
            Correo Electrónico
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Mail className="h-5 w-5 text-[var(--qw2-text-muted)]" />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3 pl-12 pr-4 font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
              placeholder="ejemplo@qaway.pe"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
            Contraseña
          </label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Lock className="h-5 w-5 text-[var(--qw2-text-muted)]" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3 pl-12 pr-12 font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
              placeholder="Mínimo 8 caracteres"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
              tabIndex={-1}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="qw2-btn-primary w-full !rounded-xl !py-3.5 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? (
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <>
              Crear mi cuenta
              <ArrowRight className="h-5 w-5" />
            </>
          )}
        </button>
      </form>
    </>
  )
}
