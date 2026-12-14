# 4-Carrito — Estado actual (librería compartida de carrito)

> Fecha de revisión: 2026-12-14  
> Ubicación: `src/pages/5-qaway-hub/y-librerías/4-Carrito/`  
> Rol en el Hub: **fuente única** del contrato, persistencia y lógica del carrito central (`qaway-cart-v1`).

---

## 1. Resumen ejecutivo

`4-Carrito` **no es una app con UI propia**. Es una **librería compartida de lógica** (TypeScript/React) que define el contrato del carrito, valida datos, persiste en `localStorage`, sincroniza entre pestañas/apps y expone una API para agregar/leer/editar ítems.

Hoy cumple bien su función de **núcleo de datos del carrito** y ya está integrada al repo web general. Lo que falta para "reto de compra" de mañana no es esta librería, sino un **front web de carrito/checkout de vanguardia** (experiencia visual, confianza, conversión, estados, mobile polish) que la consuma.

---

## 2. Qué contiene ahora (inventario real)

| Archivo | Responsabilidad | Estado |
|---|---|---|
| `index.ts` | Barrel/export público de la librería. | Completo |
| `cart.types.ts` | Contrato `commerce v1` (`CartItem`, `CheckoutRequest`, `CommerceProductType`). | Completo |
| `cart.schema.ts` | Guardas/validación runtime manual (sin dependencias). `parseCheckoutRequest`. | Completo |
| `cart.storage.ts` | Clave `qaway-cart-v1`, normalización/coerción legacy, dedupe, persistencia, eventos y suscripción cross-tab. | Completo |
| `addToCart.ts` | Puente sin React para agregar ítems (lee, normaliza, upsert, persiste, notifica). | Completo |
| `useCart.ts` | Hook React: estado, persistencia silenciosa, sync externa, add/update/remove/clear, `count/subtotal`. | Completo |
| `docs/` | Documentación del módulo. | Creado en esta revisión |

**Total:** 6 archivos de código, 0 UI, 0 tests propios dentro de esta carpeta.

---

## 3. Stack y librerías

### Stack real
- **Lenguaje:** TypeScript.
- **Runtime UI:** React 19 (solo en `useCart.ts`, hooks `useState/useEffect/useCallback`).
- **Persistencia:** `localStorage` del navegador.
- **Build/contexto:** vive dentro del repo web principal `1-qawaylab-web` (Vite 8, React 19, TypeScript 7, React Router 7).

### Dependencias externas de la librería
- **Ninguna dependencia externa propia.** No usa `zod`, no usa stores externos, no usa librerías de carrito.
- La validación es manual con type guards (`cart.schema.ts`).
- Esto es positivo: liviana, portable y sin acoplamiento.

### Dependencias del entorno (repo)
- React/React DOM (provistos por la app host).
- Navegador con `window.localStorage` y eventos `storage`/`CustomEvent`.

---

## 4. Contrato de datos (commerce v1)

### `CartItem`
```ts
{
  product_id: string;
  title: string;
  unit_price: number;
  quantity: number;
  product_type: 'course' | 'digital' | 'service' | 'physical';
  image_url?: string | null;
  metadata?: Record<string, unknown>;
}
```

### `CheckoutRequest`
```ts
{
  items: CartItem[];
  currency: string;
  bucketName: string;
  userId: string | null;
  returnUrl: string;
}
```

### Reglas de negocio implementadas
- Clave de storage única: `qaway-cart-v1`.
- Evento de misma pestaña: `qaway:cart-changed` (además de `storage` para cross-tab).
- Normaliza ítems legados/canónicos (`product_id/id`, `title/name`, `unit_price/price/base_price`, `product_type/type`).
- Dedupe por clave canónica: prioriza `sku` → `slug` → `id` → `product_id`.
- `service` y `course` son compra única: fuerza `quantity = 1` y no acumula duplicados.
- `addToCart()` (puente no-React) y `useCart()` (React) mantienen la misma regla de negocio.
- Lectura segura: si JSON está corrupto o shape inválido, devuelve `[]` (no rompe la app).
- SSR-safe: guarda `typeof window === 'undefined'`.

---

## 5. Conexión con el repo web general (estado real)

**Sí, está conectada al repo web general.** Esta carpeta es la fuente única usada por apps del Hub.

### Consumidores detectados
- `src/pages/5-qaway-hub/8-inventario/`
  - `src/hooks/useCart.ts` re-exporta desde `4-Carrito`.
  - `contracts/commerce/v1.types.ts` y `v1.schema.ts` re-exportan desde `4-Carrito`.
  - `src/components/checkout/storefront/utils.js` re-exporta storage/utils desde `4-Carrito`.
  - Páginas: `CartPage.tsx`, `CheckoutPage.tsx`, `PublicCatalogPage.tsx`.
  - Tests existentes de carrito/checkout/purchase flow referencian `qaway-cart-v1`.
- `src/pages/5-qaway-hub/9-qaway-tienda/`
  - `src/hooks/useCart.ts` re-exporta desde `4-Carrito`.
  - `src/types/storefront.ts` re-exporta `CartItem`.
  - `src/lib/cart.ts` mapea producto storefront → `CartItem` canónico.
  - Páginas de tienda (`StoreHome/Category/Search/Product`) usan `useCart().add()`.
- `docs` del Hub/Tienda registran la integración con `qaway-cart-v1`.

### Flujo actual de venta (real)
1. Tienda o catálogo agrega ítems con `useCart().add()` / mapper canónico.
2. Se persisten en `localStorage` bajo `qaway-cart-v1`.
3. Inventario expone la experiencia de compra:
   - `/carrito` → `CartPage` (Mi pedido, revisión).
   - `/carrito/checkout` → `CheckoutPage` (datos + pago).
4. Checkout usa `qawaServices.payments/orders` + Supabase y limpia carrito solo en el caso manual (`onFinish`) según el flujo actual.

### Importante (aclaración)
- La "conexión al carrito de ventas" existe a nivel de **contrato + storage + consumo por apps**.
- **No existe un front web standalone dedicado a `4-Carrito`** como producto/landing/experiencia de compra independiente. La UI de compra hoy vive dentro de `8-inventario` (componentes storefront/checkout).

---

## 6. Evaluación de calidad

### Fortalezas (bien)
- Fuente única clara y documentada en código.
- Contrato tipado y versionado (`commerce v1`).
- Sin dependencias externas; fácil de mantener.
- Normalización legacy útil para convivencia de apps.
- Manejo de duplicados y regla de compra única para `service/course`.
- Sincronización cross-tab / cross-app en la misma pestaña.
- Resiliente ante storage corrupto / entorno sin `window`.
- Integración real con Inventario y Qaway Tienda.

### Gaps / riesgos (pendiente)
- **No hay UI propia del carrito** (solo lógica).
- **No hay tests dentro de `4-Carrito`** (los tests están en apps consumidoras / copias legacy).
- Existe **código legacy duplicado** en `z-gestor-proyectos-eliminar` (hook/cart/storage shape viejo) que puede confundir.
- Manejo monetario con `number` JS (aceptable MVP; para escala conviene estrategia de centavos/decimal).
- No contempla cupones, impuestos, envío dinámico, moneda múltiple operativa, stock en tiempo real, reservas ni expiración de carrito.
- No hay telemetría/analytics de embudo (add_to_cart, begin_checkout, purchase).
- `useCart().add()` y `addToCart()` tienen implementación separada (misma regla, pero duplicada); conviene unificar internamente para evitar drift.
- No hay capa de backend/cart server-side (hoy es client-side localStorage).

---

## 7. ¿Está optimizada y es de vanguardia?

### Como librería (núcleo)
- **Optimizada para MVP:** sí, razonablemente.
- **Sólida y limpia:** sí.
- **Vanguardia técnica de librería:** buena base (tipada, sin deps, SSR-safe, cross-tab), pero **no "state of the art" completa** para e-commerce exigente (falta server sync, observabilidad, tests propios, money precision strategy, promociones, idempotencia de checkout, etc.).

### Como experiencia de compra para "mañana me piden comprar"
- **No alcanza por sí sola.** Hoy es un motor, no una vitrina.
- La UI actual de carrito/checkout existe en Inventario y es funcional, pero **no se percibe como front de compra de vanguardia independiente** (marca/landing/checkout premium) lista para impresionar en demo comercial.
- Para cumplir ese reto con seguridad: **sí conviene crear (o elevar) el front web de compra** sobre esta librería.

---

## 8. Recomendación práctica (prioridad)

### Si mañana hay demo/compra
1. **No reescribir la librería**: reutilizar `4-Carrito` como fuente única.
2. **Crear un front web de carrito/checkout dedicado** (o una vista storefront premium) con:
   - resumen claro, confianza (seguridad/pago/soporte), CTA fuerte,
   - estados vacíos/carga/error pulidos,
   - mobile impecable,
   - checkout simple en 2 pasos con feedback visible,
   - confirmación de pedido/estado de pago clara.
3. Conectar ese front al flujo real existente (`/carrito`/`/carrito/checkout` o ruta dedicada) sin duplicar lógica.
4. Medir eventos mínimos: `add_to_cart`, `view_cart`, `begin_checkout`, `purchase`.

### Deuda técnica recomendada (después)
- Mover/asegurar tests propios de la librería en `4-Carrito`.
- Unificar lógica interna entre `addToCart` y `useCart`.
- Eliminar o aislar copias legacy en `z-gestor-proyectos-eliminar`.
- Definir estrategia de moneda/decimales y reglas de impuestos/envío/promos.

---

## 9. Conclusión

`4-Carrito` está **operativo como librería central** y **sí está integrado** al repo web general (Inventario + Qaway Tienda). Es una buena base técnica, pero **no es un front de compra listo para vender por impacto visual**. Para el reto de mañana, la decisión correcta es: **mantener esta librería y construir encima un front web de carrito/checkout atractivo y de vanguardia**.
