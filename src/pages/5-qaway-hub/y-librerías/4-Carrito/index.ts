// Librer?a compartida del carrito central del Hub.
// Fuente ?nica de tipos, persistencia, normalizaci?n y puente entre apps.
// Ver regla: docs/13-Estandar_creacion_apps_hub (adenda de carrito, 2026-12-08).

export type { CartItem, CheckoutRequest, CommerceProductType } from './cart.types'

export {
  COMMERCE_PRODUCT_TYPES,
  isRecord,
  isValidCartItem,
  isValidCheckoutRequest,
  parseCheckoutRequest,
} from './cart.schema'
export type { CheckoutParseResult } from './cart.schema'

export {
  CART_CHANGED_EVENT,
  CART_STORAGE_KEY,
  isSingleInstance,
  itemKey,
  normalizeCart,
  notifyCartChanged,
  persistCart,
  readCart,
  subscribeToCart,
  upsertCartItem,
} from './cart.storage'
export type { UpsertCartOptions } from './cart.storage'

export { addToCart } from './addToCart'
export type { AddToCartOptions } from './addToCart'

export { useCart } from './useCart'
