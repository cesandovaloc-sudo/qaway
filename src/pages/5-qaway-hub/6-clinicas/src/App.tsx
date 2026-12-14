import { Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import './clinica-scoped.css'
import { ClinicaProvider, useClinica } from './clinica/context/ClinicaContext'
const HomePage = lazy(() => import('./clinica/pages/HomePage'))
const LoginPage = lazy(() => import('./clinica/pages/LoginPage'))
const PublicRecordPage = lazy(() => import('./clinica/pages/PublicRecordPage'))
const ResumenView = lazy(() => import('./modules/resumen/ResumenView'))
const PacientesView = lazy(() => import('./modules/pacientes/PacientesView'))
const PacienteDetalleView = lazy(() => import('./modules/pacientes/views/PacienteDetalleView'))
const VacunasView = lazy(() => import('./modules/vacunas/VacunasView'))
const CitasView = lazy(() => import('./modules/citas/CitasView'))
const CobrosView = lazy(() => import('./modules/cobros/CobrosView'))
const RecordatoriosView = lazy(() => import('./modules/recordatorios/RecordatoriosView'))
const ConfiguracionView = lazy(() => import('./modules/configuracion/ConfiguracionView'))
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { HUB_CLINICA_BASE } from './config/routes'
import ClinicaLayout from './shared/shell/ClinicaLayout'

function RouteFallback() {
  return <div className="p-6 text-sm text-muted">Cargando…</div>
}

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
      <Route path={`${p}/`} element={<Suspense fallback={<RouteFallback />}><HomePage /></Suspense>} />
      <Route path={`${p}/medica`} element={<Suspense fallback={<RouteFallback />}><HomePage vertical="human" /></Suspense>} />
      <Route path={`${p}/medica/login`} element={<Suspense fallback={<RouteFallback />}><LoginPage vertical="human" /></Suspense>} />
      <Route path={`${p}/veterinaria`} element={<Suspense fallback={<RouteFallback />}><HomePage vertical="veterinary" /></Suspense>} />
      <Route path={`${p}/veterinaria/login`} element={<Suspense fallback={<RouteFallback />}><LoginPage vertical="veterinary" /></Suspense>} />
      <Route path={`${p}/login`} element={<Suspense fallback={<RouteFallback />}><LoginPage /></Suspense>} />
      <Route element={<ClinicaLayout />}>
        <Route path={`${p}/panel`} element={<Suspense fallback={<RouteFallback />}><ResumenView /></Suspense>} />
        <Route path={`${p}/pacientes`} element={<Suspense fallback={<RouteFallback />}><PacientesView /></Suspense>} />
        <Route path={`${p}/vacunas`} element={<Suspense fallback={<RouteFallback />}><VacunasView /></Suspense>} />
        <Route path={`${p}/citas`} element={<Suspense fallback={<RouteFallback />}><CitasView /></Suspense>} />
        <Route path={`${p}/cobros`} element={<Suspense fallback={<RouteFallback />}><CobrosView /></Suspense>} />
        <Route path={`${p}/recordatorios`} element={<Suspense fallback={<RouteFallback />}><RecordatoriosView /></Suspense>} />
        <Route path={`${p}/configuracion`} element={<Suspense fallback={<RouteFallback />}><ConfiguracionView /></Suspense>} />
        <Route path={`${p}/paciente/:id`} element={<Suspense fallback={<RouteFallback />}><PacienteDetalleView /></Suspense>} />
      </Route>
      <Route path={`${p}/expediente/:token`} element={<Suspense fallback={<RouteFallback />}><PublicRecordPage /></Suspense>} />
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
