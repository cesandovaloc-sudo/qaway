import React from 'react'
import { Routes, Route } from 'react-router-dom'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { AgendaProvider, useAgenda } from './src/shared/context/AgendaContext'
import { WorkspaceShell } from './src/shared/shell/WorkspaceShell'
import InicioView from './src/modules/inicio/InicioView'
import PanelView from './src/modules/panel/PanelView'
import ReservasView from './src/modules/reservas/ReservasView'
import GestionView from './src/modules/gestion/GestionView'
import './src/index.css'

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

function AgendaInnerRoutes() {
  return (
    <WorkspaceShell>
      <Routes>
        <Route index element={<InicioView />} />
        <Route path="inicio" element={<InicioView />} />
        <Route path="panel" element={<PanelView />} />
        <Route path="reservas" element={<ReservasView />} />
        <Route path="gestionar/:token" element={<GestionView />} />
        <Route path="gestion" element={<GestionView />} />
        <Route path=":slug/:eventSlug" element={<ReservasView />} />
        <Route path=":slug" element={<ReservasView />} />
      </Routes>
      <Toast />
    </WorkspaceShell>
  )
}

export default function AgendaAppPage() {
  return (
    <AgendaProvider>
      <AgendaInnerRoutes />
    </AgendaProvider>
  )
}
