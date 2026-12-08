import React from 'react'

/**
 * Componentes tipográficos únicos de Web v2 (shared/).
 * Garantizan que todas las páginas consuman exactamente la misma fuente,
 * pesos, tracking y line-height desde tokens.css.
 */
export function WebH1({ compact = false, className = '', style, children }) {
  return (
    <h1 className={`qw2-h1 ${compact ? 'qw2-h1--compact' : ''} ${className}`.trim()} style={style}>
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

export function WebH3({ className = '', style, children }) {
  return (
    <h3 className={`qw2-h3 ${className}`.trim()} style={style}>
      {children}
    </h3>
  )
}

export function WebCardTitle({ as = 'h3', className = '', style, children }) {
  const Tag = as === 'h4' ? 'h4' : 'h3'
  return (
    <Tag className={`qw2-card-title ${className}`.trim()} style={style}>
      {children}
    </Tag>
  )
}

export function WebLead({ className = '', style, children }) {
  return (
    <p className={`qw2-lead ${className}`.trim()} style={style}>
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
