import React from 'react'
import './tokens.css'

/**
 * Shell raíz encapsulado para vistas Web v2 (.qw-v2).
 * Funciona por composición (children / slots) para aislar tokens visuales
 * sin acoplar lógica de negocio entre páginas.
 */
export default function WebV2Shell({ children, className = '' }) {
  return (
    <div className={`qw-v2 ${className}`.trim()}>
      {children}
    </div>
  )
}
