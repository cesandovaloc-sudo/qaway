import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import WebV2Layout from '@/pages/14-web-v2/shared/WebV2Layout'

export default function NotFoundPage() {
  return (
    <WebV2Layout>
      <div className="min-h-[calc(100vh-76px)] flex items-center justify-center relative overflow-hidden py-24">
        <div className="absolute inset-0 bg-gradient-to-b from-[var(--qw2-primary)]/5 via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[400px] h-[400px] bg-[var(--qw2-primary)]/5 blur-[100px] rounded-full" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center relative z-10 px-6"
        >
          <div className="inline-flex items-center justify-center rounded-full border border-[var(--qw2-border-light)] bg-[var(--qw2-bg-light)] px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] text-[var(--qw2-primary)] mb-5">
            Error 404
          </div>
          <div className="text-8xl font-black text-[var(--qw2-border-light)] mb-4 select-none">404</div>
          <h1 className="text-3xl font-bold text-[var(--qw2-text-primary)] mb-4">Ups, un enlace fuera del workflow</h1>
          <p className="text-[var(--qw2-text-muted)] mb-8 max-w-lg mx-auto leading-relaxed">
            Este recurso no está disponible por el momento. <br />
            No te preocupes, el resto de la operación sigue en línea.
          </p>
          <Link to="/" className="qw2-btn-primary">
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </Link>
        </motion.div>
      </div>
    </WebV2Layout>
  )
}
