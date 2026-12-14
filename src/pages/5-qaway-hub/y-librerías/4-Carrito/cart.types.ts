// -----------------------------------------------------------------------------
// Contrato de carrito commerce v1 — fuente única del Hub.
// Lo consumen Inventario, Qaway Tienda, Academy y cualquier app
// que agregue ítems al carrito central (`qaway-cart-v1`).
// Versionado semver: v1.0.0
// -----------------------------------------------------------------------------

export type CommerceProductType = 'course' | 'digital' | 'service' | 'physical'

/**
 * Ítem de carrito canónico. Todos los consumidores (catálogo,
 * checkout, puentes entre apps) deben usar este shape y no escribir
 * `localStorage` por su cuenta.
 */
export interface CartItem {
  /** id del producto en la app de origen */
  product_id: string
  /** nombre visible en el checkout */
  title: string
  /** precio unitario en la moneda configurada */
  unit_price: number
  quantity: number
  product_type: CommerceProductType
  /** imagen de referencia (opcional) */
  image_url?: string | null
  /** metadatos libres de la app de origen */
  metadata?: Record<string, unknown>
}

export interface CheckoutRequest {
  items: CartItem[]
  currency: string
  bucketName: string
  userId: string | null
  returnUrl: string
}
