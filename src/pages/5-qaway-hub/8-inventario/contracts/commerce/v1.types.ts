// ─────────────────────────────────────────────────────────────
// CONTRATO commerce v1 — re-export de la librería compartida.
// La fuente única vive en `y-librerías/4-Carrito/cart.types.ts`.
// Se conserva esta ruta para no romper imports ni tests existentes.
// ─────────────────────────────────────────────────────────────

export type {
  CartItem,
  CheckoutRequest,
  CommerceProductType,
} from '../../../y-librerías/4-Carrito/cart.types'
