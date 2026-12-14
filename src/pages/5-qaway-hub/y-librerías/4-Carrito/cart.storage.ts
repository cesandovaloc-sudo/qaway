// -----------------------------------------------------------------------------
// Persistencia y normalizaci?n del carrito central.
//
// Regla del Hub: una sola clave (`qaway-cart-v1`), un solo
// normalizador y un solo shape (`CartItem`). Ninguna app debe
// escribir localStorage a mano; usa `addToCart` o `useCart`.
// -----------------------------------------------------------------------------
import type { CartItem } from './cart.types'
import { isValidCartItem, isRecord } from './cart.schema'

export const CART_STORAGE_KEY = 'qaway-cart-v1'
/** Evento de misma pesta?a; `storage` solo cruza pesta?as. */
export const CART_CHANGED_EVENT = 'qaway:cart-changed'

/**
 * Clave can?nica de una l?nea de carrito.
 *
 * Un mismo producto puede llegar con identidades distintas seg?n su origen: el
 * cat?logo est?tico usa slugs mientras Supabase usa UUID. Se prioriza el
 * identificador de negocio (sku -> slug) y el `id` queda como ?ltimo recurso.
 */
export function itemKey(item: unknown): string {
  if (!isRecord(item)) return ''
  const raw = item.sku ?? item.slug ?? item.id ?? item.product_id
  return raw == null ? '' : String(raw)
}

/**
 * Servicios y cursos son intangibles de compra ?nica: no admiten cantidad
 * mayor a 1 ni filas duplicadas dentro del carrito.
 */
export function isSingleInstance(item: unknown): boolean {
  if (!isRecord(item)) return false
  const type = item.product_type ?? item.type
  return type === 'service' || type === 'course'
}

function itemQuantity(item: unknown): number {
  if (!isRecord(item)) return 1
  const quantity = Number(item.quantity)
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 1
}

/**
 * Acepta ?tems de or?genes distintos (can?nicos o legados) y los lleva al
 * shape commerce v1 antes de validarlos. No descarta por s? solo: la guarda
 * `isValidCartItem` decide.
 */
function coerceItem(raw: Record<string, unknown>): Record<string, unknown> {
  const rawPrice = raw.unit_price ?? raw.price ?? raw.base_price
  const unitPrice = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice)

  return {
    ...raw,
    product_id: raw.product_id ?? raw.id,
    title: raw.title ?? raw.product_title ?? raw.name,
    unit_price: unitPrice,
    quantity: raw.quantity ?? 1,
    product_type: raw.product_type ?? raw.type ?? 'physical',
  }
}

/**
 * Normaliza un carrito ya persistido antes de usarlo: colapsa l?neas
 * duplicadas por clave can?nica y fuerza cantidad 1 en servicios y cursos.
 */
export function normalizeCart(items: unknown): unknown[] {
  if (!Array.isArray(items)) return []

  const byKey = new Map<string, Record<string, unknown>>()
  for (const raw of items) {
    if (!isRecord(raw)) continue

    const item = coerceItem(raw)
    const key = itemKey(item) || String(item.title ?? '')
    if (!key) continue

    const quantity = isSingleInstance(item) ? 1 : itemQuantity(item)
    const current = byKey.get(key)

    if (current) {
      if (!isSingleInstance(current)) {
        current.quantity = Number(current.quantity ?? 0) + quantity
      }
      continue
    }

    byKey.set(key, { ...item, quantity })
  }

  return [...byKey.values()]
}

export interface UpsertCartOptions {
  match?: (existing: CartItem, incoming: CartItem) => boolean
}

/**
 * Regla can?nica de upsert (fuente ?nica para hook y puente no-React).
 * - service/course: compra ?nica (cantidad 1, no acumula).
 * - resto: suma cantidad (m?nimo 1).
 */
export function upsertCartItem(
  items: CartItem[],
  item: CartItem,
  options: UpsertCartOptions = {},
): CartItem[] {
  const single = isSingleInstance(item)
  const quantity = single ? 1 : Math.max(1, Number(item.quantity) || 1)
  const match =
    options.match ??
    ((existing: CartItem, incoming: CartItem) => existing.product_id === incoming.product_id)

  const index = items.findIndex((existing) => match(existing, item))

  if (index < 0) {
    return [...items, { ...item, quantity }]
  }

  return items.map((existing, i) =>
    i === index
      ? {
          ...existing,
          quantity:
            isSingleInstance(existing) || single
              ? 1
              : Number(existing.quantity || 0) + quantity,
        }
      : existing,
  )
}

/** Lee el carrito persistido, ya normalizado y validado. */
export function readCart(): CartItem[] {
  if (typeof window === 'undefined') return []

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (!raw) return []

    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return normalizeCart(parsed).filter(isValidCartItem)
  } catch {
    return []
  }
}

/** Persiste sin notificar. Lo usa el hook para evitar bucles de eventos. */
export function persistCart(items: CartItem[]): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // almacenamiento no disponible: el carrito vive solo en memoria
  }
}

/** Notifica a los consumidores de la misma pesta?a y a los de otras. */
export function notifyCartChanged(): void {
  if (typeof window === 'undefined') return

  window.dispatchEvent(new Event(CART_CHANGED_EVENT))
  window.dispatchEvent(new Event('storage'))
}

/**
 * Suscribe a cambios del carrito. El evento nativo `storage` solo llega a
 * otras pesta?as; `qaway:cart-changed` cubre la pesta?a actual.
 */
export function subscribeToCart(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const onStorage = (event: Event) => {
    const key = (event as StorageEvent).key
    // Evento sint?tico sin `key` o clave del carrito: siempre notificar.
    if (key !== undefined && key !== null && key !== CART_STORAGE_KEY) return
    listener()
  }

  window.addEventListener('storage', onStorage)
  window.addEventListener(CART_CHANGED_EVENT, onStorage)

  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(CART_CHANGED_EVENT, onStorage)
  }
}
