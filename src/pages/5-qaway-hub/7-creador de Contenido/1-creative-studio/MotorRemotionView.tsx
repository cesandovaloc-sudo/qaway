import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileCode2,
  Film,
  GitBranch,
  Layers,
  Mic,
  Play,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react'

type RemotionStep = 1 | 2 | 3 | 4
type SceneComponentType = 'dashboard' | 'comparacion' | 'embudo' | 'proceso' | 'kpi_cards'

interface RemotionSceneConfig {
  id: number
  titulo: string
  tipo: SceneComponentType
  duracionSec: number
  elementos: string[]
  subtitulo: string
}

const INITIAL_SCENES: RemotionSceneConfig[] = [
  {
    id: 1,
    titulo: 'Hook: ¿Métricas o KPI?',
    tipo: 'comparacion',
    duracionSec: 9,
    elementos: ['Métricas (volumen)', 'KPI (decisión)'],
    subtitulo: 'Tener 10,000 visitas no significa vender más si no mides lo que importa.',
  },
  {
    id: 2,
    titulo: 'Dashboard Operativo',
    tipo: 'dashboard',
    duracionSec: 10,
    elementos: ['Visitas: 12,400', 'Clics: 840', 'Ventas: 34'],
    subtitulo: 'Una métrica describe actividad; un KPI mide el objetivo del negocio.',
  },
  {
    id: 3,
    titulo: 'Embudo de Conversión',
    tipo: 'embudo',
    duracionSec: 9,
    elementos: ['Alcance 100%', 'Leads 6.8%', 'Cierre 4.0%'],
    subtitulo: 'Cuando conectas el embudo completo, ves dónde se fuga el dinero.',
  },
  {
    id: 4,
    titulo: 'Flujo de Decisión',
    tipo: 'proceso',
    duracionSec: 9,
    elementos: ['Dato bruto', 'Filtro KPI', 'Acción semanal'],
    subtitulo: 'Convierte cada indicador en una acción semanal para tu equipo.',
  },
  {
    id: 5,
    titulo: 'Cierre + Tarjetas KPI',
    tipo: 'kpi_cards',
    duracionSec: 8,
    elementos: ['CAC: S/ 42', 'ROAS: 4.3x', 'Qaway Lab'],
    subtitulo: 'Usa esta plantilla y deja de adivinar con tus campañas.',
  },
]

const COMPONENT_CATALOG: { id: SceneComponentType; label: string; desc: string }[] = [
  { id: 'comparacion', label: 'Comparación', desc: 'Antes/después o Métricas vs KPI' },
  { id: 'dashboard', label: 'Dashboard', desc: 'Indicadores, cifras y mini gráficos' },
  { id: 'embudo', label: 'Embudo', desc: 'Conversión, leads y cierre de ventas' },
  { id: 'proceso', label: 'Proceso', desc: 'Etapas conectadas y diagramas' },
  { id: 'kpi_cards', label: 'Tarjetas KPI', desc: 'Contadores animados y cierre' },
]

interface MotorRemotionViewProps {
  onNotify: (msg: string) => void
  onBackToStudio: () => void
}

export const MotorRemotionView: React.FC<MotorRemotionViewProps> = ({
  onNotify,
  onBackToStudio,
}) => {
  const [step, setStep] = useState<RemotionStep>(1)
  const [videoTitle, setVideoTitle] = useState('Métricas vs KPI')
  const [scriptText, setScriptText] = useState(
    'Muchas empresas confunden métricas con KPI. Tener miles de visitas se siente bien, pero si no sabes cuánto cuesta cada venta, estás volando a ciegas. Un KPI conecta tus datos diarios con la meta real de negocio.'
  )
  const [audioFile, setAudioFile] = useState('locucion-metricas-kpi-elevenlabs.mp3')
  const [fps, setFps] = useState<30 | 60>(30)
  const [scenes, setScenes] = useState<RemotionSceneConfig[]>(INITIAL_SCENES)
  const [activeSceneId, setActiveSceneId] = useState<number>(1)

  const activeScene = scenes.find((s) => s.id === activeSceneId) || scenes[0]
  const totalDuration = scenes.reduce((acc, s) => acc + s.duracionSec, 0)

  const videoJson = JSON.stringify(
    {
      titulo: videoTitle,
      formato: '1080x1920',
      fps,
      audio: audioFile,
      identidad: 'qaway-navy-grid-v1',
      escenas: scenes.map((s) => ({
        tipo: s.tipo,
        duracion: s.duracionSec,
        elementos: s.elementos,
        subtitulo: s.subtitulo,
      })),
    },
    null,
    2
  )

  const updateActiveSceneType = (tipo: SceneComponentType) => {
    setScenes((prev) => prev.map((s) => (s.id === activeScene.id ? { ...s, tipo } : s)))
  }

  const updateActiveSceneDuration = (duracionSec: number) => {
    setScenes((prev) =>
      prev.map((s) => (s.id === activeScene.id ? { ...s, duracionSec } : s))
    )
  }

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(videoJson)
    onNotify('JSON de escenas copiado al portapapeles.')
  }

  return (
    <div className="production-layout">
      {/* COLUMNA IZQUIERDA: Flujo secuencial de 4 pasos */}
      <section className="panel setup-panel">
        <div className="panel-title">
          <div>
            <div className="kicker">MOTOR REMOTION · PRUEBA DE VISTA</div>
            <h1>Fábrica MP4</h1>
            <p>Flujo guiado en 4 pasos: guion, biblioteca visual, audio ElevenLabs y render 1080×1920.</p>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={onBackToStudio}
            title="Volver a Producción"
          >
            <ArrowLeft size={13} /> Estudio
          </button>
        </div>

        {/* Stepper interactivo */}
        <div className="step-tabs" role="tablist" aria-label="Pasos del motor MP4">
          {[
            { id: 1 as RemotionStep, label: '1. Guion' },
            { id: 2 as RemotionStep, label: '2. Escenas' },
            { id: 3 as RemotionStep, label: '3. Audio' },
            { id: 4 as RemotionStep, label: '4. Render' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                step === item.id ? 'active' : step > item.id ? 'done' : undefined
              }
              onClick={() => setStep(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* PASO 1 */}
        {step === 1 && (
          <div>
            <label className="field-label" htmlFor="remotion-title">
              Título de la pieza (Plantilla JSON)
            </label>
            <input
              id="remotion-title"
              className="text-input"
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
            />

            <label className="field-label" htmlFor="remotion-script">
              Guion base (se divide en escenas de 8–10s)
            </label>
            <textarea
              id="remotion-script"
              className="text-area"
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
            />

            <div className="objective-list" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="objective-option selected"
                onClick={() => {
                  setVideoTitle('Métricas vs KPI')
                  setScenes(INITIAL_SCENES)
                  onNotify('Plantilla «Métricas vs KPI» cargada.')
                }}
              >
                <span className="option-icon">
                  <Sparkles size={16} />
                </span>
                <div>
                  <b>Plantilla activa: Métricas vs KPI</b>
                  <small>5 escenas · Identidad azul marino + cuadrícula sutil</small>
                </div>
                <CheckCircle2 size={16} className="option-check" />
              </button>
            </div>

            <button
              type="button"
              className="generate-btn"
              onClick={() => {
                setStep(2)
                onNotify('Guion convertido a 5 escenas JSON. Elige los componentes.')
              }}
            >
              Convertir a Escenas JSON <ArrowRight size={15} />
            </button>
            <p className="helper-note">
              Paso 1 de 4 · La IA solo estructura el guion; el render no consume tokens.
            </p>
          </div>
        )}

        {/* PASO 2 */}
        {step === 2 && (
          <div>
            <label className="field-label">
              Escena activa #{activeScene.id}: {activeScene.titulo}
            </label>
            <div className="objective-list">
              {COMPONENT_CATALOG.map((comp) => {
                const selected = activeScene.tipo === comp.id
                return (
                  <button
                    key={comp.id}
                    type="button"
                    className={`objective-option ${selected ? 'selected' : ''}`}
                    onClick={() => updateActiveSceneType(comp.id)}
                  >
                    <span className="option-icon">
                      <Layers size={15} />
                    </span>
                    <div>
                      <b>{comp.label}</b>
                      <small>{comp.desc}</small>
                    </div>
                    {selected && <CheckCircle2 size={15} className="option-check" />}
                  </button>
                )
              })}
            </div>

            <div className="step-actions-row">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={14} /> Guion
              </button>
              <button
                type="button"
                className="generate-btn"
                onClick={() => setStep(3)}
              >
                Audio ElevenLabs <ArrowRight size={14} />
              </button>
            </div>
            <p className="helper-note">
              Paso 2 de 4 · Haz clic en el storyboard inferior para cambiar de escena.
            </p>
          </div>
        )}

        {/* PASO 3 */}
        {step === 3 && (
          <div>
            <label className="field-label" htmlFor="remotion-audio">
              Archivo de locución externa (ElevenLabs .mp3)
            </label>
            <input
              id="remotion-audio"
              className="text-input"
              value={audioFile}
              onChange={(e) => setAudioFile(e.target.value)}
            />

            <button
              type="button"
              className="secondary-btn full"
              onClick={() =>
                onNotify('En el motor local, coloca el .mp3 en public/audio/.')
              }
            >
              <Upload size={14} /> Seleccionar .mp3 local
            </button>

            <label className="field-label">
              Duración escena #{activeScene.id} ({activeScene.duracionSec}s)
            </label>
            <div className="duration-options">
              {[7, 8, 9, 10].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  className={activeScene.duracionSec === sec ? 'active' : undefined}
                  onClick={() => updateActiveSceneDuration(sec)}
                >
                  {sec} seg
                </button>
              ))}
            </div>

            <label className="field-label">FPS de salida</label>
            <div className="type-switch">
              <button
                type="button"
                className={fps === 30 ? 'active' : undefined}
                onClick={() => setFps(30)}
              >
                30 FPS
              </button>
              <button
                type="button"
                className={fps === 60 ? 'active' : undefined}
                onClick={() => setFps(60)}
              >
                60 FPS
              </button>
              <button type="button" className="active">
                1080×1920
              </button>
            </div>

            <div className="step-actions-row">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setStep(2)}
              >
                <ArrowLeft size={14} /> Escenas
              </button>
              <button
                type="button"
                className="generate-btn"
                onClick={() => setStep(4)}
              >
                Preview y Render <ArrowRight size={14} />
              </button>
            </div>
            <p className="helper-note">
              Paso 3 de 4 · Duración total sincronizada: {totalDuration}s ({totalDuration * fps} frames).
            </p>
          </div>
        )}

        {/* PASO 4 */}
        {step === 4 && (
          <div>
            <label className="field-label">Resumen listo para Remotion CLI</label>
            <div className="deliverable">
              <span className="deliver-icon">
                <Film size={15} />
              </span>
              <div>
                <b>{videoTitle}</b>
                <small>
                  1080×1920 · {fps} FPS · {totalDuration}s · H.264 MP4
                </small>
              </div>
            </div>
            <div className="deliverable">
              <span className="deliver-icon">
                <Mic size={15} />
              </span>
              <div>
                <b>{audioFile}</b>
                <small>Audio externo ElevenLabs · Subtítulos sincronizados</small>
              </div>
            </div>

            <div className="step-actions-row">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setStep(3)}
              >
                <ArrowLeft size={14} /> Audio
              </button>
              <button
                type="button"
                className="generate-btn"
                onClick={() => {
                  handleCopyJson()
                  onNotify('JSON listo. Siguiente fase: conectar motor 5-remotion-engine para exportar MP4.')
                }}
              >
                <Download size={14} /> Preparar Render MP4
              </button>
            </div>
            <p className="helper-note">
              Paso 4 de 4 · Vista previa validada. Al aprobar el flujo, conectamos el paquete Remotion para render real.
            </p>
          </div>
        )}
      </section>

      {/* COLUMNA CENTRAL: Preview Vertical 1080x1920 + Storyboard */}
      <section className="preview-column">
        <div className="panel preview-panel">
          <div className="preview-head">
            <span>
              <i className="live-dot" />
              PREVIEW REMOTION 9:16
              <b className="draft-tag">
                Escena {activeScene.id}/{scenes.length} · {activeScene.tipo}
              </b>
            </span>
            <span>
              {videoTitle} · {totalDuration}s
            </span>
          </div>

          <div className="remotion-stage-wrap">
            <div className="remotion-vertical-canvas">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: 1,
                  color: '#93b4dc',
                }}
              >
                <span>QAWAY LAB · MOTION</span>
                <span>00:{String(activeScene.duracionSec).padStart(2, '0')}s</span>
              </div>

              <div style={{ margin: 'auto 0' }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: '#60a5fa',
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                    marginBottom: 8,
                  }}
                >
                  {activeScene.tipo.replace('_', ' ')}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    letterSpacing: -0.6,
                    marginBottom: 14,
                  }}
                >
                  {activeScene.titulo}
                </div>

                <div style={{ display: 'grid', gap: 8 }}>
                  {activeScene.elementos.map((el, i) => (
                    <div
                      key={el}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '9px 11px',
                        borderRadius: 8,
                        background:
                          i === activeScene.elementos.length - 1
                            ? 'rgba(59, 130, 246, 0.22)'
                            : 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(148, 179, 214, 0.22)',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    >
                      <span>{el}</span>
                      <BarChart3 size={13} color="#93c5fd" />
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  background: 'rgba(7, 13, 27, 0.85)',
                  border: '1px solid rgba(148, 179, 214, 0.22)',
                  borderRadius: 8,
                  padding: '8px 10px',
                  fontSize: 10,
                  lineHeight: 1.4,
                  color: '#e2e8f0',
                  textAlign: 'center',
                }}
              >
                “{activeScene.subtitulo}”
              </div>
            </div>
          </div>

          <div className="preview-controls">
            <span>
              <i className="play-dot" />
              Vista previa en componente React (sin consumo de tokens)
            </span>
            <span className="preview-ratio">
              <Play size={11} /> 1080×1920 · {fps} FPS
            </span>
          </div>
        </div>

        {/* Storyboard inferior interactivo */}
        <div className="panel storyboard-panel">
          <div className="storyboard-heading">
            <div>
              <b>Secuencia de escenas ({scenes.length} bloques)</b>
              <small>Haz clic en una escena para inspeccionarla o cambiar su componente</small>
            </div>
            <button
              type="button"
              className="text-action"
              onClick={() => setStep(2)}
            >
              <SlidersHorizontal size={12} /> Editar componente
            </button>
          </div>

          <div className="scene-list">
            {scenes.map((scene) => (
              <button
                key={scene.id}
                type="button"
                className={`scene-card ${activeScene.id === scene.id ? 'active' : ''}`}
                onClick={() => setActiveSceneId(scene.id)}
              >
                <div className="scene-thumb scene-navy">
                  <span>{scene.tipo.toUpperCase()}</span>
                </div>
                <b>
                  {scene.id}. {scene.titulo}
                </b>
                <small>{scene.duracionSec}s · {scene.elementos.length} items</small>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* COLUMNA DERECHA: Estado del Pipeline & Entregables */}
      <aside className="right-column">
        <div className="panel agents-panel">
          <div className="side-panel-heading">
            <b>Pipeline Remotion</b>
            <span className="count-badge">Paso {step}/4</span>
          </div>
          {[
            { name: '1. Guion → JSON', role: 'Estructura en escenas', ok: step >= 1 },
            { name: '2. Biblioteca React', role: 'Componentes reutilizables', ok: step >= 2 },
            { name: '3. Audio ElevenLabs', role: audioFile, ok: step >= 3 },
            { name: '4. Render MP4 H.264', role: '1080×1920 · 30 FPS', ok: step === 4 },
          ].map((row) => (
            <div key={row.name} className="agent-row">
              <span className="agent-icon">
                <GitBranch size={14} />
              </span>
              <div>
                <b>{row.name}</b>
                <small>{row.role}</small>
              </div>
              {row.ok ? (
                <CheckCircle2 size={14} className="agent-ok" />
              ) : (
                <span className="soft-tag">Pendiente</span>
              )}
            </div>
          ))}
        </div>

        <div className="panel result-panel">
          <div className="side-panel-heading">
            <b>Entregables JSON / MP4</b>
          </div>
          <div className="deliverable">
            <span className="deliver-icon">
              <FileCode2 size={15} />
            </span>
            <div>
              <b>video.config.json</b>
              <small>{scenes.length} escenas · {totalDuration}s</small>
            </div>
          </div>
          <div className="deliverable muted">
            <span className="deliver-icon">
              <Film size={15} />
            </span>
            <div>
              <b>metricas-vs-kpi.mp4</b>
              <small>Listo en Etapa 2 (5-remotion-engine)</small>
            </div>
          </div>
          <button
            type="button"
            className="secondary-btn full"
            onClick={handleCopyJson}
          >
            <ClipboardCopy size={13} /> Copiar JSON del Video
          </button>
        </div>
      </aside>
    </div>
  )
}
