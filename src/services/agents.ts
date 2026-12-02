/**
 * ============================================================
 * ADAPTER DE AGENTE IA COMPARTIDO (src/services/)
 * ============================================================
 *
 * Punto único de consumo para las apps del Hub que necesiten
 * el agente IA entrenado en el módulo 2-Agentes.
 *
 * Cumple con el estándar de creación de apps (sección 4):
 * "Toda conexión hacia servicios o librerías compartidas del Hub
 *  entra exclusivamente por src/services/ (adaptador único)."
 *
 * Las apps importan desde aquí, NUNCA desde src/shared/agents/
 * ni desde src/pages/5-qaway-hub/2-Agentes/ directamente.
 * ============================================================
 */

// Re-exportar la API pública del módulo compartido
export * from '../shared/agents'

// Re-exportar tipos explícitamente para consumo tipado
export type {
  TenantAgentWorkspace,
  TenantContext,
  ContextPackage,
  ContextInspection,
  ComplianceAuditResult,
} from '../shared/agents'