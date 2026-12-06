import React from 'react'

/**
 * Componentes tipográficos únicos de Web v2 (shared/).
 * Garantizan que todas las páginas consuman exactamente la misma fuente,
 * peso (750), tracking (-0.025em) y line-height desde tokens.css.
 */
export function WebH1({ compact = false, className = '', children }) {
  return (
    <h1 className={`qw2-h1 ${compact ? 'qw2-h1--compact' : ''} ${className}`.trim()}>
      {children}
    </h1>
  )
}

export function WebH2({ className = '', style, children }) {
  return (
    <h2 className={`qw2-h2 ${className}`.trim()} style={style}>
      {children}
    </h2>
  )
}

export function WebLead({ className = '', children }) {
  return (
    <p className={`qw2-lead ${className}`.trim()}>
      {children}
    </p>
  )
}

export function WebSectionLead({ className = '', style, children }) {
  return (
    <p className={`qw2-section-lead ${className}`.trim()} style={style}>
      {children}
    </p>
  )
}
