import { Command, FileText, MoreHorizontal, Play } from 'lucide-react'
import { artifactUrl, formatDate } from '../../services/visualDocsApi'
import { StatusPill } from './StatusPill'

export function FormatIcon({ format, size = 20 }) {
  if (format === 'pdf') return <FileText className="format-pdf" size={size} />
  if (format === 'docx') return <FileText className="format-doc" size={size} />
  if (format === 'html') return <Command className="format-html" size={size} />
  return <Play className="format-video" size={size - 1} />
}

export function FormatPresence({ artifacts }) {
  const keys = ['html', 'pdf', 'docx', 'mp4']
  return (
    <div className="qvd-table-formats">
      {keys.map((key) => (
        <span key={key} className={artifacts?.[key] ? 'qvd-format-present' : 'qvd-format-missing'} title={`${key.toUpperCase()}: ${artifacts?.[key] ? 'generado' : 'no generado'}`}>
          <FormatIcon format={key} size={17} />
        </span>
      ))}
    </div>
  )
}

export function ProcedureTable({ entries, onOpen, activeId, limit }) {
  const rows = limit ? entries.slice(0, limit) : entries
  return (
    <div className="qvd-table-wrap">
      <table className="qvd-table">
        <thead>
          <tr><th>Aplicación</th><th>Procedimiento</th><th>Archivos</th><th>Pasos</th><th>Última ejecución</th><th>Estado</th><th></th></tr>
        </thead>
        <tbody>
          {rows.map((entry) => {
            const procedure = entry.procedure
            const manifest = entry.manifest
            return (
              <tr key={procedure.id} className={activeId === procedure.id ? 'selected' : ''}>
                <td><strong>{procedure.app || 'Sin aplicación'}</strong><small>{procedure.module || procedure.id}</small></td>
                <td>{procedure.name || 'Sin nombre'}</td>
                <td><FormatPresence artifacts={entry.artifacts} /></td>
                <td>{procedure.steps?.length || 0}</td>
                <td>{manifest?.last_run?.at ? formatDate(manifest.last_run.at) : 'Nunca'}</td>
                <td><StatusPill status={entry.status} /></td>
                <td>
                  {entry.artifacts?.html ? (
                    <a className="qvd-plain-icon" href={artifactUrl(entry.artifacts.html)} target="_blank" rel="noreferrer" title="Abrir manual HTML">
                      <MoreHorizontal size={18} />
                    </a>
                  ) : (
                    <button type="button" className="qvd-plain-icon" title="Sin artefactos generados" disabled><MoreHorizontal size={18} /></button>
                  )}
                  {onOpen && (
                    <button type="button" className="qvd-text-button" onClick={() => onOpen(procedure.id)}>Abrir</button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
