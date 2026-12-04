import { Routes, Route } from 'react-router-dom'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAgenda } from './shared/context/AgendaContext'
import { WorkspaceShell } from './shared/shell/WorkspaceShell'
import InicioView from './modules/inicio/InicioView'
import PanelView from './modules/panel/PanelView'
import ReservasView from './modules/reservas/ReservasView'
import GestionView from './modules/gestion/GestionView'

function Toast() {
  const { toast } = useAgenda()
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 bg-surface border border-line text-main font-bold text-xs rounded-2xl px-5 py-3.5 shadow-2xl"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-danger" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-success" />
          )}
          {toast.msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function AppRoutes() {
  return (
    <WorkspaceShell>
      <Routes>
        <Route path="/" element={<InicioView />} />
        <Route path="/panel" element={<PanelView />} />
        <Route path="/gestionar/:token" element={<GestionView />} />
        <Route path="/:slug/:eventSlug" element={<ReservasView />} />
        <Route path="/:slug" element={<ReservasView />} />
      </Routes>
      <Toast />
    </WorkspaceShell>
  )
}
