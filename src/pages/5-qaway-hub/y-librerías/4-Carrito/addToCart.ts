import type { CartItem } from './cart.types'
import { notifyCartChanged, persistCart, readCart, upsertCartItem } from './cart.storage'
import type { UpsertCartOptions } from './cart.storage'

export type AddToCartOptions = UpsertCartOptions

/**
 * Puente sin React para agregar un ?tem al carrito central.
 * Lee, normaliza, hace upsert, persiste y notifica. Devuelve el carrito final.
 */
export function addToCart(item: CartItem, options: AddToCartOptions = {}): CartItem[] {
  const next = upsertCartItem(readCart(), item, options)
  persistCart(next)
  notifyCartChanged()
  return next
}
