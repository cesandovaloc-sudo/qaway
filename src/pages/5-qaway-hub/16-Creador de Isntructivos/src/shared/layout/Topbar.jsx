import { Bell, ChevronDown, CircleHelp, Layers3 } from 'lucide-react'
import { useEngine } from '../../services/EngineProvider'

export function Topbar() {
  const { online, error } = useEngine()
  return (
    <header className="qvd-topbar">
      <div className="qvd-mobile-brand"><Layers3 size={22} /> Qaway Visual Docs</div>
      <div className="qvd-top-spacer" />
      <span className={online ? 'qvd-local-pill' : 'qvd-local-pill off'} title={online ? 'Motor local conectado' : error || 'Motor local sin conexión'}>
        <span /> {online ? 'Ejecución local' : 'Motor sin conexión'}
      </span>
      <button type="button" className="qvd-icon-button" aria-label="Ayuda" disabled><CircleHelp size={19} /></button>
      <button type="button" className="qvd-icon-button" aria-label="Notificaciones" disabled><Bell size={18} /></button>
      <div className="qvd-account"><div className="qvd-avatar">QL</div><strong>Qaway Lab</strong><ChevronDown size={16} /></div>
    </header>
  )
}

export function PageHeading({ title, description }) {
  return (
    <div className="qvd-page-heading">
      <div><h1>{title}</h1><p>{description}</p></div>
    </div>
  )
}
