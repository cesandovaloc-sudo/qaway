import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  Download,
  Film,
  FolderKanban,
  Home,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Menu,
  MessageSquareText,
  Palette,
  Play,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-react'
import './creative-studio-scoped.css'
import { MotorRemotionView } from './MotorRemotionView'

type Section =
  | 'Producción'
  | 'Motor MP4'
  | 'Inicio'
  | 'Proyectos'
  | 'Planificación'
  | 'Calendario'
  | 'Biblioteca'
  | 'Marca'
  | 'Agentes y Skills'
  | 'Integraciones'
  | 'Analítica'

type ContentType = 'Video' | 'Imagen' | 'Carrusel'

const objectives = [
  {
    id: 'ad',
    title: 'Anuncio corto',
    subtitle: 'Gancho rápido, demo y llamado a la acción',
    icon: Video,
  },
  {
    id: 'brand',
    title: 'Post de marca',
    subtitle: 'Comunica beneficios con estilo visual limpio',
    icon: ImageIcon,
  },
  {
    id: 'guide',
    title: 'Carrusel guía',
    subtitle: 'Explica tu servicio en láminas claras',
    icon: Layers,
  },
  {
    id: 'promo',
    title: 'Promoción directa',
    subtitle: 'Oferta puntual pensada para convertir',
    icon: Sparkles,
  },
]

const agents = [
  { name: 'Dirección Creativa', role: 'Concepto y enfoque visual' },
  { name: 'Guionista de Marca', role: 'Mensaje, gancho y guion' },
  { name: 'Director de Escenas', role: 'Secuencia y ritmo de cámara' },
  { name: 'Diseño Visual', role: 'Tipografía y composición' },
  { name: 'Control de Marca', role: 'Alineación visual Qaway Lab' },
  { name: 'Editor Social', role: 'Formatos de salida' },
]

const scenes = [
  { id: 1, title: 'Escena 1 · Gancho', time: '0–3s', kind: 'scene-red', badge: '2x' },
  { id: 2, title: 'Escena 2 · Problema', time: '3–7s', kind: 'scene-photo', badge: '' },
  { id: 3, title: 'Escena 3 · Demo UI', time: '7–13s', kind: 'scene-ui', badge: '' },
  { id: 4, title: 'Escena 4 · Beneficios', time: '13–17s', kind: 'scene-benefits', badge: '' },
  { id: 5, title: 'Escena 5 · Cierre CTA', time: '17–20s', kind: 'scene-end', badge: 'CTA' },
]

const calendarEvents: Record<number, { title: string; type: string; time: string }[]> = {
  4: [{ title: 'Video lanzamiento Web Pro', type: 'Entrega', time: '10:30' }],
  8: [{ title: 'Carrusel automatización CRM', type: 'Revisión', time: '15:00' }],
  11: [{ title: 'Reel testimonios clientes', type: 'Publicación', time: '18:00' }],
  15: [{ title: 'Anuncio campañas Q4', type: 'Entrega', time: '11:00' }],
  22: [{ title: 'Post identidad corporativa', type: 'Publicación', time: '12:00' }],
}

function PreviewArt({
  type,
  title,
  duration,
}: {
  type: ContentType
  title: string
  duration: string
}) {
  if (type === 'Imagen') {
    return (
      <div className="artboard image-art">
        <div className="image-topline">
          <span>QAWAY LAB · CREATIVE</span>
          <span>FORMATO 4:5</span>
        </div>
        <div className="image-headline">
          Tu web <em>no</em> puede verse improvisada.
        </div>
        <p className="image-sub">
          {title || 'Diseño web profesional, rápido y optimizado para convertir visitas.'}
        </p>
        <div className="image-graphic">
          <div className="graphic-window">
            <div className="window-dots">
              <i />
              <i />
              <i />
            </div>
            <div className="window-bars">
              <b />
              <b />
              <b />
            </div>
            <div className="window-card" />
          </div>
          <div className="graphic-orbit" />
        </div>
        <div className="image-footer">
          <span>LISTO PARA INSTAGRAM</span>
          <span>QAWAYLAB.COM</span>
        </div>
      </div>
    )
  }

  if (type === 'Carrusel') {
    return (
      <div className="artboard carousel-art">
        <div className="carousel-cover">
          <span>CARRUSEL · LÁMINA 01/05</span>
          <h2>
            3 señales de que tu empresa necesita una <em>web pro</em>
          </h2>
          <b>
            Desliza para ver <ChevronRight size={14} />
          </b>
        </div>
        <div className="carousel-mini">
          <span>02 · CLARIDAD</span>
          <strong>Mensaje directo en menos de 5 segundos</strong>
          <small>Propuesta de valor visible sin ruido ni relleno.</small>
        </div>
      </div>
    )
  }

  return (
    <div className="artboard video-art">
      <div className="video-copy">
        <div className="eyebrow">
          <i /> QAWAY STUDIO · {duration}
        </div>
        <h2>
          Webs profesionales que <em>convierten</em>
        </h2>
        <div className="red-rule" />
        <p>{title || 'Diseño editorial, velocidad real y estructura pensada para vender.'}</p>
        <div className="benefit-row">
          <span>
            <CheckCircle2 size={14} /> Carga rápida
          </span>
          <span>
            <CheckCircle2 size={14} /> Mobile first
          </span>
          <span>
            <CheckCircle2 size={14} /> SEO técnico
          </span>
        </div>
      </div>
      <div className="laptop-wrap">
        <div className="laptop-screen">
          <div className="screen-brand">QAWAY</div>
          <div className="screen-nav">Servicios · Casos · Contacto</div>
          <div className="screen-hero">
            Tu empresa en nivel <b>editorial</b>
          </div>
          <div className="screen-button">Solicitar diagnóstico</div>
          <div className="screen-mountain" />
        </div>
        <div className="laptop-base" />
      </div>
      <div className="video-brand">QAWAY LAB</div>
    </div>
  )
}

function CalendarPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const [selectedDay, setSelectedDay] = useState(11)
  const days = useMemo(() => Array.from({ length: 30 }, (_, i) => i + 1), [])
  const events = calendarEvents[selectedDay] || []

  return (
    <div className="panel calendar-full">
      <div className="calendar-title">
        <b>Diciembre 2026 · Calendario de Producción</b>
        <div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onNotify('Mostrando calendario actual.')}
            aria-label="Mes anterior"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onNotify('Mostrando calendario actual.')}
            aria-label="Mes siguiente"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
      <div className="calendar-grid">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((w) => (
          <span key={w} className="weekday">
            {w}
          </span>
        ))}
        {days.map((d) => (
          <button
            key={d}
            type="button"
            className={`${selectedDay === d ? 'selected' : ''} ${
              calendarEvents[d] ? 'has-event' : ''
            }`}
            onClick={() => setSelectedDay(d)}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="calendar-legend">
        <span>
          <i className="dot-delivery" /> Entrega
        </span>
        <span>
          <i className="dot-review" /> Revisión
        </span>
        <span>
          <i className="dot-post" /> Publicación
        </span>
      </div>
      <div className="day-events">
        <b>Día {selectedDay} de diciembre</b>
        {events.length === 0 ? (
          <div>Sin entregas programadas para este día.</div>
        ) : (
          events.map((ev) => (
            <div key={ev.title}>
              <b>{ev.title}</b>
              <small>({ev.type})</small>
              <span>{ev.time}</span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default function CreativeStudioPage() {
  const navigate = useNavigate()
  const [section, setSection] = useState<Section>('Motor MP4')
  const [contentType, setContentType] = useState<ContentType>('Video')
  const [objective, setObjective] = useState('ad')
  const [projectTitle, setProjectTitle] = useState(
    'Lanzamiento web profesional para empresas'
  )
  const [duration, setDuration] = useState('20 seg')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const notify = (msg: string) => {
    setNotice(msg)
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev))
    }, 3200)
  }

  const navItems: { label: Section; icon: React.ComponentType<{ size?: number }>; badge?: string }[] = [
    { label: 'Motor MP4', icon: Film, badge: 'Nuevo' },
    { label: 'Producción', icon: Video },
    { label: 'Inicio', icon: Home },
    { label: 'Proyectos', icon: FolderKanban },
    { label: 'Planificación', icon: Layers },
    { label: 'Calendario', icon: Calendar },
    { label: 'Biblioteca', icon: LayoutGrid },
    { label: 'Marca', icon: Palette },
    { label: 'Agentes y Skills', icon: Bot },
    { label: 'Integraciones', icon: Share2 },
    { label: 'Analítica', icon: BarChart3 },
  ]

  return (
    <div className="qcs-v1">
      <div className="app-shell">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menú"
          >
            <Menu size={19} />
          </button>
          <div className="brand-lockup">
            <div className="brand-symbol" aria-hidden="true">
              <i />
              <i />
            </div>
            <div>
              <b>Qaway Studio</b>
              <span>Estudio Creativo + Motor MP4</span>
            </div>
          </div>

          <nav className="top-tabs" aria-label="Accesos principales">
            {(
              [
                { id: 'Motor MP4' as Section, icon: Film, label: 'Motor MP4' },
                { id: 'Producción' as Section, icon: Video, label: 'Producción' },
                { id: 'Calendario' as Section, icon: Calendar, label: 'Calendario' },
                { id: 'Biblioteca' as Section, icon: LayoutGrid, label: 'Biblioteca' },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={section === tab.id ? 'active' : undefined}
                  onClick={() => setSection(tab.id)}
                >
                  <Icon size={15} />
                  {tab.label}
                </button>
              )
            })}
          </nav>

          <div className="top-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={() => navigate('/hub/panel')}
              title="Volver al Panel del Hub"
            >
              <ArrowLeft size={13} /> Hub
            </button>
            <button
              type="button"
              className="icon-btn notification"
              onClick={() => notify('Motor Remotion listo para prueba de flujo en 4 pasos.')}
              aria-label="Notificaciones"
            >
              <Bell size={16} />
              <i />
            </button>
            <div className="profile">
              <span>Q</span>
              <div>
                <b>Qaway Lab</b>
              </div>
              <ChevronDown size={14} />
            </div>
          </div>
        </header>

        <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
          <button
            type="button"
            className="new-project"
            onClick={() => setCreateModalOpen(true)}
          >
            <Plus size={16} /> Nuevo proyecto
          </button>

          <div className="nav-list">
            {navItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.label}
                  type="button"
                  className={`nav-item ${section === item.label ? 'active' : ''}`}
                  onClick={() => {
                    setSection(item.label)
                    setMobileMenuOpen(false)
                  }}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                  {item.badge && <span className="nav-pill">{item.badge}</span>}
                </button>
              )
            })}
          </div>

          <div className="sidebar-bottom">
            <div className="studio-card">
              <div className="studio-glow" />
              <b>Motor Remotion</b>
              <span>
                Produce videos MP4 reutilizando componentes React sin gastar tokens de generación.
              </span>
              <div className="studio-wave" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="sidebar-foot">
              <Cpu size={13} />
              <span>Qaway Studio v1</span>
              <span>1080×1920</span>
            </div>
          </div>
        </aside>

        <main className="main-area">
          {section === 'Motor MP4' && (
            <MotorRemotionView
              onNotify={notify}
              onBackToStudio={() => setSection('Producción')}
            />
          )}

          {section === 'Producción' && (
            <div className="production-layout">
              <section className="panel setup-panel">
                <div className="panel-title">
                  <div>
                    <div className="kicker">ESTUDIO DE CONTENIDO</div>
                    <h1>Nueva pieza</h1>
                    <p>Configura el objetivo, el formato y pasa al Motor MP4 para renderizar.</p>
                  </div>
                </div>

                <div className="step-tabs">
                  <span className="active">1. Idea</span>
                  <span>2. Escenas</span>
                  <span>3. Exportar</span>
                </div>

                <label className="field-label">Objetivo de la pieza</label>
                <div className="objective-list">
                  {objectives.map((item) => {
                    const Icon = item.icon
                    const selected = objective === item.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`objective-option ${selected ? 'selected' : ''}`}
                        onClick={() => setObjective(item.id)}
                      >
                        <span className="option-icon">
                          <Icon size={16} />
                        </span>
                        <div>
                          <b>{item.title}</b>
                          <small>{item.subtitle}</small>
                        </div>
                        {selected && <CheckCircle2 size={16} className="option-check" />}
                      </button>
                    )
                  })}
                </div>

                <label className="field-label">Formato</label>
                <div className="type-switch">
                  {(['Video', 'Imagen', 'Carrusel'] as ContentType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={contentType === t ? 'active' : undefined}
                      onClick={() => setContentType(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <label className="field-label" htmlFor="studio-title">
                  Tema o título principal
                </label>
                <input
                  id="studio-title"
                  className="text-input"
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                />

                <label className="field-label">Duración objetivo</label>
                <div className="duration-options">
                  {['15 seg', '20 seg', '30 seg', '45 seg'].map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={duration === d ? 'active' : undefined}
                      onClick={() => setDuration(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="generate-btn"
                  onClick={() => {
                    setSection('Motor MP4')
                    notify('Enviado al flujo secuencial de Motor MP4 (Remotion).')
                  }}
                >
                  Continuar en Motor MP4 <ArrowRight size={15} />
                </button>
                <p className="helper-note">
                  Flujo conectado: pasa tu idea directo al pipeline de 4 pasos para exportar MP4.
                </p>
              </section>

              <section className="preview-column">
                <div className="panel preview-panel">
                  <div className="preview-head">
                    <span>
                      <i className="live-dot" />
                      LIENZO EN VIVO
                      <b className="draft-tag">{contentType}</b>
                    </span>
                    <span>{duration}</span>
                  </div>
                  <PreviewArt
                    type={contentType}
                    title={projectTitle}
                    duration={duration}
                  />
                  <div className="preview-controls">
                    <span>
                      <i className="play-dot" />
                      Vista previa interactiva de maqueta
                    </span>
                    <span className="preview-ratio">
                      <Play size={11} /> 16:9 / 4:5
                    </span>
                  </div>
                </div>

                <div className="panel storyboard-panel">
                  <div className="storyboard-heading">
                    <div>
                      <b>Storyboard de escenas</b>
                      <small>5 bloques sincronizados para locución</small>
                    </div>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => setSection('Motor MP4')}
                    >
                      <SlidersHorizontal size={12} /> Abrir en Motor MP4
                    </button>
                  </div>
                  <div className="scene-list">
                    {scenes.map((scene) => (
                      <button
                        key={scene.id}
                        type="button"
                        className="scene-card"
                        onClick={() => setSection('Motor MP4')}
                      >
                        <div className={`scene-thumb ${scene.kind}`}>
                          {scene.kind === 'scene-photo' && <div className="mini-person" />}
                          {scene.kind === 'scene-ui' && (
                            <div className="mini-window">
                              <i />
                              <i />
                              <i />
                            </div>
                          )}
                          {scene.kind === 'scene-benefits' && (
                            <div className="mini-bars">
                              <i />
                              <i />
                              <i />
                            </div>
                          )}
                          {scene.badge && <span>{scene.badge}</span>}
                        </div>
                        <b>{scene.title}</b>
                        <small>{scene.time}</small>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <aside className="right-column">
                <div className="panel agents-panel">
                  <div className="side-panel-heading">
                    <b>Agentes activos</b>
                    <span className="count-badge">{agents.length}</span>
                  </div>
                  {agents.map((a) => (
                    <div key={a.name} className="agent-row">
                      <span className="agent-icon">
                        <Bot size={14} />
                      </span>
                      <div>
                        <b>{a.name}</b>
                        <small>{a.role}</small>
                      </div>
                      <Check size={14} className="agent-ok" />
                    </div>
                  ))}
                </div>

                <div className="panel result-panel">
                  <div className="side-panel-heading">
                    <b>Siguiente paso</b>
                  </div>
                  <div className="deliverable">
                    <span className="deliver-icon">
                      <Film size={15} />
                    </span>
                    <div>
                      <b>Motor Remotion MP4</b>
                      <small>Guion → Escenas → Audio → MP4</small>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="generate-btn"
                    onClick={() => setSection('Motor MP4')}
                  >
                    Ir a Motor MP4 <ArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="secondary-btn full"
                    onClick={() => navigate('/hub/creador-contenido')}
                  >
                    <MessageSquareText size={13} /> Abrir Creador Modular
                  </button>
                </div>
              </aside>
            </div>
          )}

          {section === 'Calendario' && (
            <div className="module-view">
              <div className="module-heading">
                <div>
                  <h1>Calendario de Contenido</h1>
                  <p>Entregas programadas y publicaciones multicanal.</p>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setSection('Motor MP4')}
                >
                  <Plus size={15} /> Producir nuevo MP4
                </button>
              </div>
              <CalendarPanel onNotify={notify} />
            </div>
          )}

          {section === 'Biblioteca' && (
            <div className="module-view">
              <div className="module-heading">
                <div>
                  <h1>Biblioteca de Recursos</h1>
                  <p>Plantillas, audio ElevenLabs y recursos visuales reutilizables.</p>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setSection('Motor MP4')}
                >
                  <Film size={15} /> Usar en Motor MP4
                </button>
              </div>
              <div className="library-grid">
                <button
                  type="button"
                  className="library-drop"
                  onClick={() => setSection('Motor MP4')}
                >
                  <Upload size={22} />
                  <b>Subir locución ElevenLabs (.mp3)</b>
                  <span>Ir al Paso 3 del Motor MP4</span>
                </button>
                {[
                  { title: 'Plantilla: Métricas vs KPI', desc: '5 escenas · 1080×1920', cls: 'thumb-1' },
                  { title: 'Plantilla: Cómo funciona un CRM', desc: 'Embudo + Proceso', cls: 'thumb-2' },
                  { title: 'Avatar Oficial Qaway Lab', desc: 'Recurso permanente', cls: 'thumb-3' },
                ].map((item) => (
                  <div key={item.title} className="library-item">
                    <div className={`library-thumb ${item.cls}`}>
                      <Layers size={22} />
                    </div>
                    <b>{item.title}</b>
                    <small>{item.desc}</small>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'Integraciones' && (
            <div className="module-view">
              <div className="module-heading">
                <div>
                  <h1>Integraciones & Publicación</h1>
                  <p>Conexión futura con Meta Graph API / MCP para publicación directa.</p>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setSection('Motor MP4')}
                >
                  <ArrowRight size={15} /> Volver al Motor MP4
                </button>
              </div>
              <div className="integration-grid">
                {[
                  { letter: 'M', name: 'Meta (Facebook & Instagram)', status: 'Fase 3 · MCP Meta' },
                  { letter: 'E', name: 'ElevenLabs Audio', status: 'Carga .mp3 manual activa' },
                  { letter: 'R', name: 'Remotion MP4 Engine', status: 'Prueba de flujo activa' },
                ].map((card) => (
                  <div key={card.name} className="integration-card">
                    <span className="social-letter">{card.letter}</span>
                    <div>
                      <b>{card.name}</b>
                      <small>{card.status}</small>
                    </div>
                    <span className="status-pill pending">Configurar</span>
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setSection('Motor MP4')}
                    >
                      Probar flujo
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(section === 'Inicio' ||
            section === 'Proyectos' ||
            section === 'Planificación' ||
            section === 'Marca' ||
            section === 'Agentes y Skills' ||
            section === 'Analítica') && (
            <div className="module-view">
              <div className="module-heading">
                <div>
                  <h1>{section}</h1>
                  <p>Módulo conectado al flujo de producción de Qaway Studio.</p>
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setSection('Motor MP4')}
                >
                  Ir a Motor MP4 <ArrowRight size={15} />
                </button>
              </div>
              <div className="module-placeholder">
                <span className="placeholder-icon">
                  <Sparkles size={26} />
                </span>
                <h2>{section} · Flujo conectado</h2>
                <p>
                  Esta vista mantiene exactamente el diseño de la maqueta y te da acceso directo al
                  flujo secuencial del Motor MP4 (Remotion) o a Producción.
                </p>
                <div className="placeholder-stats">
                  <div>
                    <b>3</b>
                    <span>Videos base</span>
                  </div>
                  <div>
                    <b>1080×1920</b>
                    <span>Formato MP4</span>
                  </div>
                  <div>
                    <b>0 tokens</b>
                    <span>En renderizado</span>
                  </div>
                </div>
                <div className="step-actions-row" style={{ marginTop: 22 }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setSection('Producción')}
                  >
                    Ir a Producción
                  </button>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setSection('Motor MP4')}
                  >
                    Abrir Motor MP4 <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {createModalOpen && (
          <div className="modal-backdrop" onClick={() => setCreateModalOpen(false)}>
            <div className="create-modal" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="modal-close"
                onClick={() => setCreateModalOpen(false)}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
              <h2>Nuevo proyecto MP4</h2>
              <p>Inicia una pieza reutilizando la biblioteca de componentes de Qaway Lab.</p>
              <label htmlFor="modal-title">Título del video</label>
              <input
                id="modal-title"
                className="text-input"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
              />
              <button
                type="button"
                className="generate-btn"
                onClick={() => {
                  setCreateModalOpen(false)
                  setSection('Motor MP4')
                  notify('Proyecto iniciado en Motor MP4.')
                }}
              >
                <Clock size={14} /> Abrir en Motor MP4
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="toast" role="status">
            <CheckCircle2 size={15} />
            <span>{notice}</span>
          </div>
        )}
      </div>
    </div>
  )
}
