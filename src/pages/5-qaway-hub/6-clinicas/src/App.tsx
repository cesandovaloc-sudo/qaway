import { Routes, Route } from 'react-router-dom'
import './clinica-scoped.css'
import { ClinicaProvider, useClinica } from './clinica/context/ClinicaContext'
import HomePage from './clinica/pages/HomePage'
import LoginPage from './clinica/pages/LoginPage'
import PublicRecordPage from './clinica/pages/PublicRecordPage'
import ResumenView from './modules/resumen/ResumenView'
import PacientesView from './modules/pacientes/PacientesView'
import PacienteDetalleView from './modules/pacientes/views/PacienteDetalleView'
import VacunasView from './modules/vacunas/VacunasView'
import CitasView from './modules/citas/CitasView'
import CobrosView from './modules/cobros/CobrosView'
import RecordatoriosView from './modules/recordatorios/RecordatoriosView'
import ConfiguracionView from './modules/configuracion/ConfiguracionView'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { HUB_CLINICA_BASE } from './config/routes'

function Toast() {
  const { toast } = useClinica()
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 bg-slate-900 text-white font-bold text-sm rounded-full px-5 py-3 shadow-2xl"
        >
          {toast.type === 'err' ? <AlertCircle className="w-4 h-4 text-red-500" /> : <CheckCircle2 className="w-4 h-4 text-green-500" />}
          {toast.msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function RouteGroup({ prefix }: { prefix: string }) {
  const p = prefix
  return (
    <>
      <Route path={`${p}/`} element={<HomePage />} />
      <Route path={`${p}/medica`} element={<HomePage vertical="human" />} />
      <Route path={`${p}/medica/login`} element={<LoginPage vertical="human" />} />
      <Route path={`${p}/veterinaria`} element={<HomePage vertical="veterinary" />} />
      <Route path={`${p}/veterinaria/login`} element={<LoginPage vertical="veterinary" />} />
      <Route path={`${p}/login`} element={<LoginPage />} />
      <Route path={`${p}/panel`} element={<ResumenView />} />
      <Route path={`${p}/pacientes`} element={<PacientesView />} />
      <Route path={`${p}/vacunas`} element={<VacunasView />} />
      <Route path={`${p}/citas`} element={<CitasView />} />
      <Route path={`${p}/cobros`} element={<CobrosView />} />
      <Route path={`${p}/recordatorios`} element={<RecordatoriosView />} />
      <Route path={`${p}/configuracion`} element={<ConfiguracionView />} />
      <Route path={`${p}/paciente/:id`} element={<PacienteDetalleView />} />
      <Route path={`${p}/expediente/:token`} element={<PublicRecordPage />} />
    </>
  )
}

function AppRoutes() {
  return (
    <Routes>
      {RouteGroup({ prefix: '' })}
      {RouteGroup({ prefix: HUB_CLINICA_BASE })}
    </Routes>
  )
}

export default function App() {
  return (
    <ClinicaProvider>
      <div className="qw-clinica-root min-h-screen">
        <AppRoutes />
        <Toast />
      </div>
    </ClinicaProvider>
  )
}
