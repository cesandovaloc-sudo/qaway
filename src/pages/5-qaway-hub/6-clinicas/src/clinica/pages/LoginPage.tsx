import React, { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogIn, Mail, Lock, Loader2, HeartPulse } from 'lucide-react'
import { useClinica } from '../context/ClinicaContext'
import { VERTICAL_PROFILES, type ClinicaVertical } from '../../config/verticals'
import { buildHomeUrl, buildPanelUrl, buildVerticalHomeUrl } from '../../config/routes'

export default function LoginPage({ vertical }: { vertical?: ClinicaVertical }) {
  const { signIn, showToast } = useClinica()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const profile = vertical ? VERTICAL_PROFILES[vertical] : null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { error: err } = await signIn(email, password)
    setLoading(false)
    if (err) {
      setError('Credenciales inválidas. Verifica tu email y contraseña.')
      return
    }
    showToast('¡Bienvenido de nuevo!')
    navigate(buildPanelUrl())
  }

  return (
    <div className="min-h-dvh bg-ink text-slate-900 flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-accent items-center justify-center mb-4">
            <HeartPulse className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">{profile ? profile.appTitle : 'Qaway Lab · Clínica'}</h1>
          <p className="text-muted text-sm mt-1">
            {profile ? `Acceso al panel · ${profile.label}` : 'Panel de tu clínica'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-ink-2 border border-line rounded-2xl p-8 space-y-4 shadow-sm">
          <div>
            <label className="text-xs text-muted font-bold mb-1.5 block">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="email" required value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="tu@clinica.com"
                className="w-full bg-ink border border-line rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted font-bold mb-1.5 block">Contraseña</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="password" required value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-ink border border-line rounded-xl pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-muted outline-none focus:border-accent transition-colors"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-danger bg-danger/10 border border-danger/20 rounded-xl px-4 py-3">{error}</p>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full bg-accent hover:bg-accent-hover disabled:opacity-50 text-white font-bold rounded-xl py-3.5 text-sm transition-all inline-flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            Entrar al panel
          </button>

          <p className="text-center text-[11px] text-muted pt-2">
            ¿No tienes cuenta? Crea el usuario en Supabase Auth (Users → Add user) y entra.
          </p>
        </form>

        <p className="text-center mt-6">
          <Link to={profile ? buildVerticalHomeUrl(profile.slug) : buildHomeUrl()} className="text-xs text-muted hover:text-slate-900 transition-colors">← Volver al inicio</Link>
        </p>
      </motion.div>
    </div>
  )
}
