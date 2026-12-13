const STATUS_TONE = {
  'al dia': 'success',
  'sin generar': 'neutral',
  'captura pendiente': 'warning',
  'texto pendiente': 'warning',
  'sin pasos': 'neutral',
}

const STATUS_LABEL = {
  'al dia': 'Al día',
  'sin generar': 'Sin generar',
  'captura pendiente': 'Captura pendiente',
  'texto pendiente': 'Texto pendiente',
  'sin pasos': 'Sin pasos',
}

export function StatusPill({ status, label }) {
  const tone = STATUS_TONE[status] || 'neutral'
  return <span className={`qvd-status ${tone}`}>{label || STATUS_LABEL[status] || status || 'sin estado'}</span>
}

export function EngineOffline({ error, onRetry }) {
  return (
    <section className="qvd-panel qvd-empty-state">
      <div className="qvd-empty-icon">
        <span className="qvd-offline-dot" />
      </div>
      <h2>Motor local no conectado</h2>
      <p>{error || 'No se pudo leer el estado del motor de generación.'}</p>
      <p className="qvd-code-line">python scripts/visual-docs/server.py</p>
      <button type="button" className="qvd-outline-button" onClick={onRetry}>
        Volver a conectar
      </button>
    </section>
  )
}

export function EmptyList({ title, description }) {
  return (
    <div className="qvd-empty-inline">
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  )
}
