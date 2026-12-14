# 1. Diagnóstico — 4-Carrito (librería compartida)

Fecha: 2026-12-14  
Ruta: `src/pages/5-qaway-hub/y-librerías/4-Carrito/`

## Qué es
Librería compartida **solo back/lógica** (sin front) del carrito central del Hub. Fuente única del contrato, validación, persistencia y API de carrito (`qaway-cart-v1`).

## Estado encontrado

### Inventario
- `index.ts` — barrel público.
- `cart.types.ts` — contrato commerce v1 (`CartItem`, `CheckoutRequest`, `CommerceProductType`).
- `cart.schema.ts` — guardas runtime + `parseCheckoutRequest`.
- `cart.storage.ts` — clave/eventos, normalización legacy, upsert, persistencia, suscripción cross-tab.
- `addToCart.ts` — puente no-React.
- `useCart.ts` — hook React.
- `docs/` — documentación.

### Stack
- TypeScript + React 19 (solo hook).
- Sin dependencias externas.
- Persistencia `localStorage` (clave `qaway-cart-v1`).
- Contexto repo: Vite 8 / React 19 / TS 7 / React Router 7.

### Integración real (consumo)
- `8-inventario`: re-exporta `useCart` y contratos desde 4-Carrito; usa carrito en `CartPage`, `CheckoutPage`, `PublicCatalogPage` y tests.
- `9-qaway-tienda`: re-exporta `useCart`/tipo; mapper `productToCartItem`; páginas de tienda agregan al carrito.
- `z-gestor-proyectos-eliminar`: tenía copia local del hook + uso de la clave real (acoplamiento). **Corregido en esta intervención** (stub visual aislado, sin storage compartido ni imports compartidos).

## Problemas detectados
1. **Duplicación de lógica de upsert** entre `useCart` y `addToCart` (riesgo de drift).
2. **Guardia de cantidad débil en hook** (`quantity` podía propagarse sin normalizar en el add).
3. **Mojibake/encoding basura** en comentarios/cadenas de los archivos TS (caracteres corruptos).
4. **Docs inexistentes** en la carpeta de la librería.
5. **Acoplamiento indebido** de `z-gestor-proyectos-eliminar` al carrito real por clave/storage (app marcada para eliminar, debía quedar solo visual).

## Lo que NO es este módulo
- No es front/UI.
- No es checkout/pasarela.
- No es catálogo. 
La UI de compra vive en apps consumidoras (Inventario/Tienda); esta librería solo provee el motor compartido.
