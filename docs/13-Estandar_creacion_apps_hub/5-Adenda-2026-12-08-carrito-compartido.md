# ADENDA 2026-12-08 — Carrito compartido del Hub

> **Estado:** vigente desde el **2026-12-08**.
> **Aplica a:** toda app o módulo que agregue ítems al carrito central o lo consuma.
> **Revisión obligatoria:** cualquier agente que toque carrito, checkout, compras o un puente entre apps debe leer esta adenda antes de modificar `localStorage` o el shape del ítem.
> **Origen:** el carrito central vivía en `8-inventario` pero `9-qaway-tienda` y `3-academy` escribían la **misma clave** `qaway-cart-v1` con normalizadores distintos. Era posible que una app corrompiera el carrito de otra (duplicados por slug vs UUID, cantidades >1 en cursos, ítems inválidos).

---

## 0. Regla base

**Una sola clave, un solo normalizador, un solo tipo.** La fuente única del carrito es `src/pages/5-qaway-hub/y-librerías/4-Carrito/`. Ninguna app escribe `localStorage` a mano; usa `addToCart()` (sin React) o `useCart()` (con React).

---

## 1. Reglas (obligatorias)

### C-01 · Fuente única
Tipos, esquema runtime, storage, normalizador, `addToCart` y `useCart` viven en `y-librerías/4-Carrito`. Los shims históricos (`8-inventario/src/hooks/useCart.ts`, `8-inventario/contracts/commerce/*`, `9-qaway-tienda/src/hooks/useCart.ts`, `storefront/utils.js`) solo **re-exportan**; no reimplementes la lógica ahí.

### C-02 · Clave única
La clave canónica de persistencia es `qaway-cart-v1` (`CART_STORAGE_KEY`). No introduzcas claves paralelas ni copias por app.

### C-03 · Mismo `CartItem`
Todo ítem cumple el contrato commerce v1 (`product_id`, `title`, `unit_price`, `quantity`, `product_type`, `image_url?`, `metadata?`). La metadata específica del producto (sku, slug, `tenant_slug`, `course_id`, etc.) vive en el **mapper de cada app**, no en el normalizador central.

### C-04 · Normalizar al leer
Nunca confíes en el contenido persistido: usa `readCart()` / `normalizeCart()`, que colapsan líneas duplicadas por clave canónica (`sku → slug → id → product_id`) y fuerzan `quantity: 1` en `service` y `course`.

### C-05 · Escribir con el puente
Para agregar sin React usa `addToCart(item, { match })`. El `match` por defecto compara `product_id`; una app puede ampliarlo (Academy también compara `metadata.course_id`). No manipules el array persistido a mano.

### C-06 · Sincronización de misma pestaña
El evento nativo `storage` no se dispara en la pestaña que escribe. Por eso `notifyCartChanged()` emite `qaway:cart-changed` además de `storage`, y `subscribeToCart()` escucha ambos. No emitas `new Event('storage')` a mano como sincronización.

### C-07 · Doble copia de React
Si una app tiene su propio `node_modules/react` (como `8-inventario`), su Vite/Vitest debe aliasar `react` y `react-dom` a la copia local y declarar `dedupe: ['react', 'react-dom']`. Sin esto, un hook compartido fuera del root resuelve otra copia de React y lanza `Cannot read properties of null (reading 'useState')`.

---

## 2. Ubicación y alcance

```
y-librerías/4-Carrito/
  cart.types.ts    # CartItem, CheckoutRequest, CommerceProductType
  cart.schema.ts   # isValidCartItem, parseCheckoutRequest
  cart.storage.ts  # clave, read/write, normalizeCart, itemKey, subscribe
  useCart.ts       # hook React compartido
  addToCart.ts     # puente sin React (Academy)
  index.ts         # barrel
```

La **UI** de checkout/storefront (`Checkout.jsx`, `PurchaseHistory`, `storefront/*`, `storefront.css`) y las páginas (`CartPage`, `CheckoutPage`, `PurchasesPage`) permanecen en `8-inventario` porque ya están desacopladas por props (`paymentsService`, `ordersService`). Moverlas es una fase posterior, no parte de esta regla.

---

## 3. Validación mínima

Antes de cerrar un cambio de carrito:

1. `npm run typecheck` en `8-inventario` y `3-academy`.
2. `npx vitest run` de `useCart`, `useCart.singleInstance` y el flujo `CartPage` / `CheckoutPage` / `purchaseFlow`.
3. Confirmar que no aparece una segunda escritura directa de `qaway-cart-v1` ni de claves legacy de carrito (`qaway_cart`).

---

## 4. Consumidores conocidos y claves vecinas

| Consumidor | Cómo agrega al carrito | Estado |
|---|---|---|
| `8-inventario` (`CartPage` / `CheckoutPage` / `PurchasesPage`) | `useCart` compartido | Fuente del flujo de compra y pagos (Mercado Pago, TAYPI QR, manual Yape/Plin/transferencia) |
| `9-qaway-tienda` | `useCart` (shim) | Storefront multi-tenant |
| `3-academy` | `addToCart` compartido | Cursos |
| `8-landings/8-desarollo web` y `14-web-v2/landings/desarrollo-web` | `navigate('/carrito?add=<slug>')` | Delegan en el carrito; no escriben `qaway-cart-v1` |

Cada app conserva su **propio diseño e interfaz**; lo compartido es solo el estado, el contrato y la persistencia.

**Claves vecinas que NO son carrito:**
- `qaway_checkout_user`: solo precarga los datos del comprador en el checkout (nombre, email, teléfono). Un formulario de lead puede escribirla; no es estado del carrito.
- `qaway_orders`: respaldo local de pedidos.

Ninguna de las dos sirve para agregar productos. El agregado siempre pasa por `/carrito?add=<slug>`, `addToCart()` o `useCart()`.
