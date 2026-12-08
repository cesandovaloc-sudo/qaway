// ─────────────────────────────────────────────────────────────
// Validación en runtime del contrato commerce v1.
// La fuente única vive en `y-librerías/4-Carrito/cart.schema.ts`.
// Se conserva esta ruta para no romper imports ni tests existentes.
// ─────────────────────────────────────────────────────────────

export {
  COMMERCE_PRODUCT_TYPES,
  isRecord,
  isValidCartItem,
  isValidCheckoutRequest,
  parseCheckoutRequest,
} from '../../../y-librerías/4-Carrito/cart.schema'
export type { CheckoutParseResult } from '../../../y-librerías/4-Carrito/cart.schema'
