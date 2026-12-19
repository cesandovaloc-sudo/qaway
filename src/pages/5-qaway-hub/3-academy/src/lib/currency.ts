const SUPPORTED_CURRENCIES: Record<string, string> = {
  PEN: 'S/',
  USD: '$',
  EUR: '€',
  MXN: '$',
  COP: '$',
  CLP: '$',
  ARS: '$',
}

export function normalizeCurrencyCode(raw?: unknown): string {
  if (typeof raw !== 'string') return 'PEN'
  const code = raw.trim().toUpperCase()
  return code in SUPPORTED_CURRENCIES ? code : 'PEN'
}

export function getCurrencySymbol(code?: string | null): string {
  const normalized = normalizeCurrencyCode(code)
  return SUPPORTED_CURRENCIES[normalized] ?? 'S/'
}

export function resolveTenantCurrency(
  paymentSettings?: Record<string, unknown> | null,
): string {
  return normalizeCurrencyCode(paymentSettings?.currency)
}

export function formatCoursePrice(
  price?: number | string | null,
  isFree?: boolean | null,
  currencyCode?: string | null,
): string {
  const numeric =
    typeof price === 'number'
      ? price
      : typeof price === 'string' && price.trim() !== ''
        ? Number(price.replace(/[^\d.-]/g, ''))
        : NaN

  if (isFree || !Number.isFinite(numeric) || numeric <= 0) return 'Gratis'

  const symbol = getCurrencySymbol(currencyCode)
  return `${symbol} ${numeric.toFixed(2)}`
}
