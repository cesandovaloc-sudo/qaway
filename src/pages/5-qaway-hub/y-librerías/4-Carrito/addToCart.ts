import type { CartItem } from './cart.types'
import { isSingleInstance, notifyCartChanged, persistCart, readCart } from './cart.storage'

export interface AddToCartOptions {
  /**
   * Cómo reconocer que el ítem entrante ya está en el carrito. Por defecto se
   * compara `product_id`; una app puede ampliar la coincidencia (p. ej.
   * Academy también compara `metadata.course_id`).
   */
  match?: (existing: CartItem, incoming: CartItem) => boolean
}

/**
 * Puente sin React para agregar un ítem al carrito central.
 * Lee, normaliza, hace upsert, persiste y notifica. Devuelve el carrito final.
 */
export function addToCart(item: CartItem, options: AddToCartOptions = {}): CartItem[] {
  const items = readCart()
  const single = isSingleInstance(item)
  const quantity = single ? 1 : Math.max(1, item.quantity || 1)
  const match =
    options.match ??
    ((existing: CartItem, incoming: CartItem) => existing.product_id === incoming.product_id)

  const index = items.findIndex((existing) => match(existing, item))

  const next: CartItem[] =
    index >= 0
      ? items.map((existing, i) =>
          i === index
            ? {
                ...existing,
                quantity:
                  isSingleInstance(existing) || single
                    ? 1
                    : existing.quantity + quantity,
              }
            : existing,
        )
      : [...items, { ...item, quantity }]

  persistCart(next)
  notifyCartChanged()
  return next
}
