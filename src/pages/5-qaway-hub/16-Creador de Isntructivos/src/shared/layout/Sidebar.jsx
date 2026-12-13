import { NavLink } from 'react-router-dom'
import {
  BookOpen, Camera, Clapperboard, Home, Layers3, ListChecks, Settings, Zap,
} from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'

export const NAV_ITEMS = [
  { label: 'Inicio', to: 'inicio', icon: Home },
  { label: 'Manuales', to: 'manuales', icon: BookOpen },
  { label: 'Flujos y pasos', to: 'flujos', icon: ListChecks },
  { label: 'Capturas', to: 'capturas', icon: Camera },
  { label: 'Videos', to: 'videos', icon: Clapperboard },
  { label: 'Plantillas', to: 'plantillas', icon: Layers3 },
  { label: 'Configuración', to: 'configuracion', icon: Settings },
]

function EngineCard() {
  const { engine, online, loading, procedures } = useEngine()
  const withSteps = procedures.filter((entry) => entry.procedure?.steps?.length).length
  return (
    <div className="qvd-engine-card">
      <div className="qvd-engine-title">
        <Zap size={17} fill="#f6c84a" color="#f6c84a" /> Motor local
      </div>
      <div className="qvd-engine-line">
        <span>Servidor 127.0.0.1</span>
        <span className={online ? 'qvd-engine-ok' : 'qvd-engine-off'}>{loading ? '…' : online ? 'Conectado' : 'Sin conexión'}</span>
      </div>
      <div className="qvd-engine-line">
        <span>FFmpeg</span>
        <span className={engine?.ffmpeg ? 'qvd-engine-ok' : 'qvd-engine-off'}>{engine ? (engine.ffmpeg ? 'Disponible' : 'No encontrado') : '—'}</span>
      </div>
      <div className="qvd-engine-line">
        <span>Python</span>
        <span className="qvd-engine-ok">{engine?.python || '—'}</span>
      </div>
      <div className="qvd-engine-line">
        <span>Procedimientos</span>
        <span className="qvd-engine-ok">{procedures.length} · {withSteps} con pasos</span>
      </div>
      <div className={online ? 'qvd-engine-ready' : 'qvd-engine-ready off'}>
        {online ? 'Motor conectado' : 'Enciende el motor local'}
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="qvd-sidebar">
      <div className="qvd-brand">
        <div className="qvd-brand-mark"><Layers3 size={27} strokeWidth={2.3} /></div>
        <div><strong>Qaway</strong><span>Visual Docs</span></div>
      </div>
      <nav className="qvd-nav">
        {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `qvd-nav-link ${isActive ? 'active' : ''}`}>
            <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
          </NavLink>
        ))}
      </nav>
      <EngineCard />
      <div className="qvd-sidebar-foot">QAWAY LAB <span>·</span> VISUAL DOCS</div>
    </aside>
  )
}
