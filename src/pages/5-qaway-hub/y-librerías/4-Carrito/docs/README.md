# Docs — 4-Carrito

Librería compartida **solo back/lógica** del carrito central del Hub (`qaway-cart-v1`). Sin front. Sin tablas. Sin Supabase.

## Índice
1. [1-Diagnostico.md](./1-Diagnostico.md) — estado real, stack, integración y hallazgos.
2. [2-Plan_de_accion.md](./2-Plan_de_accion.md) — acciones ejecutadas y fuera de alcance.
3. [3-Cambios_y_validacion.md](./3-Cambios_y_validacion.md) — cambios, validación, seguridad y pendientes.

## Consumo (obligatorio, shared)

Fuente única: `src/pages/5-qaway-hub/y-librerías/4-Carrito/` (barrel `index.ts`).

```ts
// React (dentro de una app del Hub)
import { useCart } from '../../../y-librerías/4-Carrito'

// Fuera de React / puente
import { addToCart } from '../../../y-librerías/4-Carrito'

// Tipos / validación
import type { CartItem, CheckoutRequest } from '../../../y-librerías/4-Carrito'
import { parseCheckoutRequest, CART_STORAGE_KEY } from '../../../y-librerías/4-Carrito'
```

Reglas:
- Importar siempre desde `4-Carrito` (fuente única). No copiar lógica.
- No escribir `localStorage` del carrito a mano. Usar `useCart()` / `addToCart()`.
- No crear claves alternativas; la clave canónica es `qaway-cart-v1` (`CART_STORAGE_KEY`).
- El shape es commerce v1 (`CartItem`). Mappers de app (ej. producto -> CartItem) sí pueden vivir en la app consumidora.
- Shims/re-exports locales en apps: solo compatibilidad temporal, nunca copia de lógica.