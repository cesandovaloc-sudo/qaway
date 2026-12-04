import type { TenantAgentWorkspace } from '../types/agent.types'

export interface ValidationIssue {
  field: string
  message: string
}

export type WorkspaceValidator = (workspace: TenantAgentWorkspace) => ValidationIssue[]

export const isNonEmpty = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0

export const isTemperature = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1

export const isNonNegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
