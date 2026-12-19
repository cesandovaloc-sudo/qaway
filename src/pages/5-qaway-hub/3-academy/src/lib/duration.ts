import type { KeyboardEvent } from 'react'

/**
 * Extracts only the positive numeric value (in hours) from a stored duration string.
 * Examples:
 * - "4 h" -> "4"
 * - "2.5 horas" -> "2.5"
 * - "2,5h" -> "2.5"
 * - "0" / "-2" / "dhg" -> ""
 */
export function parseDurationHours(raw?: string | null): string {
  if (!raw) return ''
  const normalized = String(raw).trim().replace(',', '.')
  const match = normalized.match(/-?\d+(?:\.\d+)?/)
  if (!match) return ''
  const num = Number(match[0])
  if (!Number.isFinite(num) || num <= 0) return ''
  return String(num)
}

/**
 * Normalizes a numeric duration value (in hours) to "<value> h" for saving in acad_courses.duration.
 * Examples:
 * - "4" -> "4 h"
 * - "2.5" -> "2.5 h"
 * - "" / "0" / "-1" -> ""
 */
export function formatDurationHours(raw?: string | number | null): string {
  if (raw === null || raw === undefined) return ''
  const normalized = String(raw).trim().replace(',', '.')
  if (!normalized) return ''
  const num = Number(normalized)
  if (!Number.isFinite(num) || num <= 0) return ''
  return `${num} h`
}

/**
 * Blocks scientific notation and sign characters inside numeric duration inputs.
 */
export function blockInvalidDurationKey(e: KeyboardEvent<HTMLInputElement>): void {
  if (e.key === 'e' || e.key === 'E' || e.key === '+' || e.key === '-') {
    e.preventDefault()
  }
}
