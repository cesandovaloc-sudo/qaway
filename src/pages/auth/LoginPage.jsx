import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { getSupabaseClient, APP_BASE_URL } from '@/pages/5-qaway-hub/14-blog/services/supabaseClient'
import { isSuperAdmin, logoutUser } from '@/config/auth'
import { hasPendingPasswordChange } from '@/components/auth/UpdatePasswordCard'
import QawayCleanLoader from '@/components/ui/QawayCleanLoader'

export default function LoginPage() {
  const [email, setEmail]               = useState(() => {
    try { return localStorage.getItem('qaway_remembered_email') || '' } catch { return '' }
  })
  const [password, setPassword]         = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe]     = useState(() => {
    try { return Boolean(localStorage.getItem('qaway_remembered_email')) } catch { return false }
  })
  const [error, setError]               = useState('')
  const [loading, setLoading]           = useState(false)
  const [oauthLoading, setOauthLoading] = useState('')
  const [resetSent, setResetSent]       = useState(false)
  const [showReset, setShowReset]       = useState(false)
  const [resetEmail, setResetEmail]     = useState('')
  const [checking, setChecking]         = useState(true)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const justRegistered = searchParams.get('registered') === '1'
  const verified = searchParams.get('verified') === '1'
  const rawRedirect = searchParams.get('redirect')
  const redirectTarget = (rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//'))
    ? rawRedirect
    : '/hub/panel'
  // Las invitaciones o enlaces directos de una aplicación conservan su destino
  // y no pasan por el flujo comercial/onboarding del Hub.
  const isGestorDirectEntry = [
    '/hub/gestor_proyectos',
    '/hub/gestor_proyecto',
    '/gestor_proyectos',
    '/hub/inventario',
    '/hub/crm',
    '/hub/agenda',
    '/hub/blog-editor',
    '/hub/marketing',
  ].some((prefix) => redirectTarget === prefix || redirectTarget.startsWith(`${prefix}/`))
  const regEmail = searchParams.get('email') || ''
  const linkError = searchParams.get('linkError') || ''
  const linkErrorDesc = searchParams.get('linkErrorDesc') || ''
  // Ruta canónica post-login:
  //   ?redirect= explícito     → gana (prioridad).
  //   platform_admin           → /hub/panel.
  //   sin marca (tenant_id NULL) → /onboarding (continuar empresa).
  //   tenant con app activa    → directo a su app contratada (sin pasar por /hub/panel).
  const APP_ROUTE_BY_SLUG = {
    'gestor-proyectos': '/hub/gestor_proyectos',
    inventario: '/hub/inventario',
    crm: '/hub/crm',
    agenda: '/hub/agenda',
    blog: '/hub/blog-editor',
    marketing: '/hub/marketing',
    academia: '/academy/app/panel',
    clinica: '/hub/clinica',
  }

  const resolvePostLoginTarget = async (supabase, userId) => {
    const explicitTarget = (rawRedirect && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')) ? rawRedirect : null
    try {
      const [{ data: me }, { data: activeCtx }, { data: memberships }, { data: authRes }] = await Promise.all([
        supabase.from('core_users').select('tenant_id, is_platform_admin').eq('id', userId).maybeSingle(),
        supabase.from('core_user_active_context').select('active_tenant_id').eq('user_id', userId).maybeSingle(),
        supabase.from('core_tenant_memberships').select('tenant_id').eq('user_id', userId).eq('status', 'active').limit(1),
        supabase.auth.getUser(),
      ])
      if (me?.is_platform_admin) return explicitTarget || '/hub/panel'
      if (hasPendingPasswordChange(authRes?.user)) {
        return explicitTarget ? `/update-password?redirect=${encodeURIComponent(explicitTarget)}` : '/update-password'
      }
      if (explicitTarget) return explicitTarget
      if (!me?.is_platform_admin && !isGestorDirectEntry) {
        const effectiveTenantId = activeCtx?.active_tenant_id || me?.tenant_id || memberships?.[0]?.tenant_id || null
        if (!effectiveTenantId) return '/onboarding'

        const { data: t } = await supabase.from('core_tenants').select('status, features').eq('id', effectiveTenantId).maybeSingle()
        const isLocallyDone = localStorage.getItem(`qaway.onboarding_completed.${effectiveTenantId}`) === 'true'
        const isDone = t?.features?.onboarding_completed === true || isLocallyDone
        if (t && (t.status === 'draft' || (!isDone && t.features?.onboarding_completed !== true))) return '/onboarding'

        const [{ data: appRoles }, { data: subs }, { data: catalog }] = await Promise.all([
          supabase.from('core_user_app_roles').select('app_id').eq('user_id', userId).eq('tenant_id', effectiveTenantId),
          supabase.from('hub_tenant_app_subscriptions').select('app_id, status').eq('tenant_id', effectiveTenantId).in('status', ['active', 'trialing']),
          supabase.from('hub_app_catalog_c').select('id, slug'),
        ])
        const slugById = Object.fromEntries((catalog || []).map((a) => [a.id, a.slug]))
        const activeSubAppIds = new Set((subs || []).map((s) => s.app_id))

        for (const roleRow of appRoles || []) {
          if (!activeSubAppIds.has(roleRow.app_id)) continue
          const slug = slugById[roleRow.app_id]
          if (slug && APP_ROUTE_BY_SLUG[slug]) return APP_ROUTE_BY_SLUG[slug]
        }
        for (const sub of subs || []) {
          const slug = slugById[sub.app_id]
          if (slug && APP_ROUTE_BY_SLUG[slug]) return APP_ROUTE_BY_SLUG[slug]
        }
        // Sin app asignada pero onboarding completado: al Hub público (evita /hub/panel que es platform_only).
        return '/hub'
      }
    } catch (_) { /* error de lectura: cae al destino seguro */ }
    return '/hub'
  }
  const mailHref = (() => {
    const e = regEmail.trim().toLowerCase()
    if (e.endsWith('@gmail.com')) return 'https://mail.google.com/mail/'
    if (/@(outlook|hotmail|live|msn)\./.test(e)) return 'https://outlook.live.com/mail/'
    if (e.endsWith('@yahoo.com')) return 'https://mail.yahoo.com/'
    return 'https://mail.google.com/mail/'
  })()

  // ─── Guardar sesión según "Recordarme" ────────────────────────────────────
  const persistSession = (token, emailVal, role) => {
    sessionStorage.setItem('qaway_auth_token', token)
    sessionStorage.setItem('qaway_auth_email', emailVal)
    sessionStorage.setItem('qaway_auth_role', role)
    if (rememberMe) {
      localStorage.setItem('qaway_auth_token', token)
      localStorage.setItem('qaway_auth_email', emailVal)
      localStorage.setItem('qaway_auth_role', role)
      localStorage.setItem('qaway_remembered_email', emailVal)
    } else {
      localStorage.removeItem('qaway_auth_token')
      localStorage.removeItem('qaway_auth_email')
      localStorage.removeItem('qaway_auth_role')
      localStorage.removeItem('qaway_remembered_email')
    }
  }

  // ─── Login con Email + Contraseña ─────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const cleanEmail = email.trim()

    try {
      const supabase = getSupabaseClient()
      if (!supabase) { setError('Servicio no disponible.'); return }

      // El login pasa por auth-login-guard: es el único punto que cuenta
      // intentos fallidos y puede avisar "te quedan N". GoTrue sigue validando
      // la clave; aquí NO hay fallback directo para no saltarse el contador.
      const { data: guardData, error: guardError, response: guardResponse } = await supabase.functions.invoke('auth-login-guard', {
        body: { email: cleanEmail, password },
      })
      let result = guardData
      if (!result) {
        // supabase-js 2.x NO pone el cuerpo en error.message en un 4xx/5xx:
        // error.message es siempre "Edge Function returned a non-2xx status
        // code"; el cuerpo JSON viene en error.context / response (Response).
        const ctx = guardResponse || guardError?.context
        let raw = ''
        if (ctx && typeof ctx.clone === 'function' && typeof ctx.text === 'function') {
          raw = await ctx.clone().text().catch(() => '')
        }
        if (!raw && guardError?.message && !String(guardError.message).startsWith('Edge Function returned')) {
          raw = String(guardError.message)
        }
        try { result = JSON.parse(raw) } catch (_) { /* se informa abajo */ }
        if (!result) {
          setError(
            guardError?.name === 'FunctionsFetchError'
              ? 'No se pudo conectar con el servicio de acceso. Revisa tu conexión.'
              : (raw || 'No se pudo conectar con el servicio de acceso.'),
          )
          return
        }
      }

      if (result?.error) {
        setError(
          result.code === 'email_not_confirmed' || String(result.error).toLowerCase().includes('confirm')
            ? 'Te falta confirmar tu correo.'
            : result.error,
        )
        return
      }
      if (!result?.access_token || !result?.refresh_token) {
        setError('No se pudo iniciar sesión. Intenta de nuevo.')
        return
      }

      // Instalamos la sesión en el cliente igual que lo hacía signInWithPassword.
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token,
      })
      if (sessionError) { setError('No se pudo iniciar la sesión. Intenta de nuevo.'); return }

      // F-AUTH run-2: default viewer (antes 'admin'). El rol real lo da el servidor.
      const role = isSuperAdmin(cleanEmail) ? 'admin' : (result.metadata?.role || 'viewer')
      persistSession(result.access_token, cleanEmail, role)
      const target = await resolvePostLoginTarget(supabase, result.user_id)
      navigate(target, { replace: true })
    } catch (err) {
      console.error('[Auth Error]', err)
      setError('Error al procesar la autenticación. Verifica tus datos.')
    } finally {
      setLoading(false)
    }
  }

  // ─── OAuth (Google / Microsoft) ───────────────────────────────────────────
  const handleOAuth = async (provider) => {
    setOauthLoading(provider)
    setError('')
    try {
      const supabase = getSupabaseClient()
      if (!supabase) { setError('Servicio de autenticación no disponible.'); return }
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${APP_BASE_URL}${redirectTarget}` },
      })
      if (oauthError) setError(`Error al conectar con ${provider}. Intenta de nuevo.`)
    } catch (_) {
      setError('No se pudo iniciar el flujo OAuth.')
    } finally {
      setOauthLoading('')
    }
  }

  const [resetMode, setResetMode]       = useState('password') // 'password' | 'activation'
  const [resendCooldown, setResendCooldown] = useState(0)

  // ─── Reenvío de confirmación de cuenta nueva (signup) ─────────────────────
  const handleResendActivation = async (e) => {
    e.preventDefault()
    if (!resetEmail.trim() || resendCooldown > 0) return
    setError('')
    try {
      const supabase = getSupabaseClient()
      if (!supabase) { setError('Servicio no disponible.'); return }
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: resetEmail.trim(),
        options: {
          emailRedirectTo: `${APP_BASE_URL}/login?verified=1`,
        },
      })
      if (resendErr) {
        setError(resendErr.message || 'No se pudo reenviar la activación.')
      } else {
        setResetSent(true)
        setResendCooldown(60)
      }
    } catch (_) {
      setError('Error al procesar la solicitud.')
    }
  }

  // ─── Recuperación de contraseña ───────────────────────────────────────────
  const handlePasswordReset = async (e) => {
    e.preventDefault()
    if (!resetEmail.trim()) return
    setError('')
    try {
      const supabase = getSupabaseClient()
      if (!supabase) { setError('Servicio no disponible.'); return }
      const resetOrigin = typeof window !== 'undefined' ? window.location.origin : APP_BASE_URL
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
        redirectTo: `${resetOrigin}/update-password`,
      })
      if (resetError) setError('No se pudo enviar el correo de recuperación.')
      else setResetSent(true)
    } catch (_) {
      setError('Error al procesar la solicitud.')
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  // Si ya hay una sesión Supabase válida (pestaña nueva con sesión global viva,
  // o tras confirmar correo), no mostramos el formulario: al panel directamente.
  useEffect(() => {
    let alive = true
    if (typeof window !== 'undefined' && window.location.hash.includes('type=recovery')) {
      navigate(`/update-password${window.location.hash}`, { replace: true })
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      if (alive) setChecking(false)
      return
    }
    supabase.auth.getSession()
      .then(async ({ data }) => {
        if (!alive) return
        if (data?.session) {
          // Verificar si el usuario realmente existe en la BD antes de redirigir a ciegas
          try {
            const { data: userCheck } = await supabase
              .from('core_users')
              .select('id')
              .eq('id', data.session.user.id)
              .maybeSingle()

            if (!userCheck) {
              // Usuario eliminado de Supabase: cerrar sesión huérfana localmente y mostrar formulario
              try { await supabase.auth.signOut({ scope: 'local' }) } catch (_) {}
              logoutUser()
              Object.keys(localStorage).forEach((k) => {
                if (k.startsWith('sb-') && k.endsWith('-auth-token')) localStorage.removeItem(k)
              })
              Object.keys(sessionStorage).forEach((k) => {
                if (k.startsWith('sb-') && k.endsWith('-auth-token')) sessionStorage.removeItem(k)
              })
              if (alive) setChecking(false)
              return
            }
          } catch (_) {}

          const target = await resolvePostLoginTarget(supabase, data.session.user.id)
          if (alive) navigate(target, { replace: true })
          return
        }
        setChecking(false)
      })
      .catch(() => { if (alive) setChecking(false) })
    return () => { alive = false }
  }, [redirectTarget, navigate])

  // Tras confirmar el correo (verified=1): si Supabase ya dejó sesión activa al
  // abrir el link, no hacemos que el usuario "vuelva a ingresar" — al panel.
  useEffect(() => {
    if (!verified) return
    let alive = true
    const supabase = getSupabaseClient()
    if (!supabase) {
      if (alive) setChecking(false)
      return
    }
    supabase.auth.getUser()
      .then(async ({ data }) => {
        if (!alive) return
        if (data?.user) {
          const target = await resolvePostLoginTarget(supabase, data.user.id)
          if (alive) navigate(target, { replace: true })
          return
        }
        setChecking(false)
      })
      .catch(() => { if (alive) setChecking(false) })
    return () => { alive = false }
  }, [verified, navigate])

  // Enlace de auth rechazado por el servidor (caducado/ya usado, #error=):
  // Si es otp_expired o error de enlace de confirmación, activa el modo de activación.
  useEffect(() => {
    if (!linkError) return
    const isActivationError = linkError.includes('otp_expired') || 
                              linkError.includes('access_denied') || 
                              linkErrorDesc.toLowerCase().includes('email') || 
                              linkErrorDesc.toLowerCase().includes('link')
    setResetMode(isActivationError ? 'activation' : 'password')
    setShowReset(true)
    if (resetEmail === '' && regEmail) setResetEmail(regEmail)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkError, linkErrorDesc])

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setInterval(() => setResendCooldown((prev) => prev - 1), 1000)
    return () => clearInterval(timer)
  }, [resendCooldown])

  return (
    <>
      {/* Loader mientras se verifica una sesión viva (pestaña nueva / correo
          confirmado): pantalla limpia completa (#f7f7f8) sin la vista de login de fondo. */}
      {checking ? (
        <QawayCleanLoader fullScreen={true} />
      ) : showReset ? (
            <div>
              <button
                onClick={() => { setShowReset(false); setResetSent(false); setError(''); setResetMode('password') }}
                className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
              >
                ← Volver al inicio de sesión
              </button>

              {resetMode === 'activation' ? (
                /* ── Caso A: Enlace de Activación Caducado / Nuevo Envío ── */
                <div>
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold tracking-wide text-amber-700">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                    ACTIVACIÓN DE CUENTA
                  </div>

                  <h2 className="mb-2 text-2xl font-black tracking-tight text-[var(--qw2-text-primary)]">Activa tu cuenta</h2>
                  <p className="mb-6 text-sm leading-relaxed text-[var(--qw2-text-muted)]">
                    Por seguridad, los enlaces de confirmación tienen vigencia limitada. Si tu enlace caducó o no te llegó, ingresa tu correo para enviarte uno nuevo de inmediato.
                  </p>

                  {resetSent ? (
                    <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium text-emerald-700">
                      <div className="flex items-center gap-2 font-bold text-emerald-800">
                        ✓ Enlace de activación enviado
                      </div>
                      <p className="text-xs leading-relaxed text-emerald-700">
                        Revisa tu bandeja de entrada o carpeta de spam en <span className="font-semibold underline">{resetEmail}</span> y confirma tu acceso.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleResendActivation} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
                          Correo Registrado
                        </label>
                        <div className="relative">
                          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                            <Mail className="h-5 w-5 text-[var(--qw2-text-muted)]" />
                          </div>
                          <input
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder="tu@correo.com"
                            required
                            className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3.5 pl-12 pr-4 text-sm font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
                          />
                        </div>
                      </div>

                      {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={resendCooldown > 0}
                        className="qw2-btn-primary w-full !rounded-xl !py-3.5 !text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {resendCooldown > 0
                          ? `Reenviar en ${resendCooldown}s...`
                          : 'Reenviar enlace de activación →'}
                      </button>

                      <div className="pt-2 text-center">
                        <button
                          type="button"
                          onClick={() => { setResetMode('password'); setError('') }}
                          className="text-xs text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
                        >
                          ¿Ya activaste tu cuenta y olvidaste tu clave? Restablécela aquí
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                /* ── Caso B: Recuperación de Contraseña Tradicional ── */
                <div>
                  <h2 className="mb-2 text-2xl font-black tracking-tight text-[var(--qw2-text-primary)]">Recuperar acceso</h2>
                  <p className="mb-6 text-sm leading-relaxed text-[var(--qw2-text-muted)]">
                    Te enviaremos un enlace seguro a tu correo electrónico para que puedas crear una nueva contraseña.
                  </p>

                  {resetSent ? (
                    <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium text-emerald-700">
                      <div className="flex items-center gap-2 font-bold text-emerald-800">
                        ✓ Enlace de recuperación enviado
                      </div>
                      <p className="text-xs leading-relaxed text-emerald-700">
                        Revisa tu bandeja de entrada o spam en <span className="font-semibold underline">{resetEmail}</span> y sigue los pasos para cambiar tu clave.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handlePasswordReset} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-[var(--qw2-text-secondary)]">
                          Correo Electrónico
                        </label>
                        <div className="relative">
                          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
                            <Mail className="h-5 w-5 text-[var(--qw2-text-muted)]" />
                          </div>
                          <input
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder="tu@correo.com"
                            required
                            className="w-full rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] py-3.5 pl-12 pr-4 text-sm font-medium text-[var(--qw2-text-primary)] placeholder:text-[var(--qw2-text-muted)] transition-all focus:border-[var(--qw2-primary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--qw2-primary-ring)]"
                          />
                        </div>
                      </div>

                      {error && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                          {error}
                        </div>
                      )}

                      <button
                        type="submit"
                        className="qw2-btn-primary w-full !rounded-xl !py-3.5 !text-sm"
                      >
                        Enviar enlace de recuperación
                      </button>

                      <div className="pt-2 text-center">
                        <button
                          type="button"
                          onClick={() => { setResetMode('activation'); setError('') }}
                          className="text-xs text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
                        >
                          ¿Tu cuenta es nueva y no lograste confirmarla? Actívala aquí
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* ── Modo: Inicio de Sesión Principal ─────────────────────── */
            <>
              <div className="mb-6 text-center lg:text-left">
                <h2 className="mb-1.5 text-2xl font-black text-[var(--qw2-text-primary)] sm:text-3xl">Iniciar Sesión</h2>
                <p className="text-sm text-[var(--qw2-text-muted)]">Ingresa al ecosistema de trabajo Qaway Lab.</p>
              </div>

              {verified && (
                <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-center text-sm font-medium leading-relaxed text-emerald-700">
                  ✓ Correo verificado. Tu cuenta está activa. Ya puedes iniciar sesión.
                </div>
              )}

              {/* Selector: Iniciar Sesión / Crear Cuenta */}
              <div className="mb-6 flex rounded-xl border border-[var(--qw2-border-light)] bg-[var(--qw2-surface-ice)] p-1">
                <button
                  type="button"
                  className="flex-1 rounded-lg bg-white py-2.5 text-xs font-bold text-[var(--qw2-primary)] shadow-sm"
                >
                  Iniciar Sesión
                </button>
                <Link
                  to={rawRedirect ? `/registrarse?redirect=${encodeURIComponent(rawRedirect)}` : '/registrarse'}
                  className="flex-1 rounded-lg py-2.5 text-center text-xs font-bold text-[var(--qw2-text-muted)] transition-colors hover:text-[var(--qw2-text-primary)]"
                >
                  Crear Cuenta
                </Link>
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
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--qw2-primary)] border-t-transparent" />
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                  )}
                  Continuar con Google
                </button>
              </div>

              {/* Divisor */}
              <div className="mb-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-[var(--qw2-border-light)]" />
                <span className="text-xs font-medium text-[var(--qw2-text-muted)]">o continúa con correo</span>
                <div className="h-px flex-1 bg-[var(--qw2-border-light)]" />
              </div>

              {/* Formulario email + contraseña */}
              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email */}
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

                {/* Contraseña con toggle Ver/Ocultar */}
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
                      placeholder="••••••••"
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

                {/* Recordarme + Olvidaste contraseña */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex cursor-pointer select-none items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-[var(--qw2-border-light)] bg-white accent-[var(--qw2-primary)]"
                    />
                    <span className="text-sm font-medium text-[var(--qw2-text-secondary)]">Recordarme</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => { setShowReset(true); setError('') }}
                    className="text-sm font-semibold text-[var(--qw2-primary)] transition-colors hover:text-[var(--qw2-primary-hover)]"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                {/* Error */}
                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                  </div>
                )}

                {/* Registro exitoso */}
                {justRegistered && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-center text-sm font-medium leading-relaxed text-emerald-700">
                    ✓ Cuenta creada correctamente. Revisa tu correo para confirmar tu registro y luego inicia sesión.
                  </div>
                )}

                {/* Submit */}
                {justRegistered ? (
                  <>
                    <a
                      href={mailHref}
                      target="_blank"
                      rel="noreferrer"
                      className="qw2-btn-primary w-full !rounded-xl !py-3.5"
                    >
                      Verificar mi cuenta
                      <ArrowRight className="h-5 w-5" />
                    </a>
                    <p className="text-center text-sm text-[var(--qw2-text-muted)]">
                      ¿Ya confirmaste tu correo?{' '}
                      <Link to="/login" className="font-semibold text-[var(--qw2-primary)] underline underline-offset-2 transition-colors hover:text-[var(--qw2-primary-hover)]">
                        Iniciar sesión
                      </Link>
                    </p>
                  </>
                ) : (
                  <button
                    type="submit"
                    disabled={loading}
                    className="qw2-btn-primary w-full !rounded-xl !py-3.5 disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? (
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    ) : (
                      <>
                        Ingresar al Hub
                        <ArrowRight className="h-5 w-5" />
                      </>
                    )}
                  </button>
                )}
              </form>
            </>
          )}
    </>
  )
}
