# 1. Diagnóstico — 4-Carrito (librería compartida)

Fecha: 2026-12-14  
Ruta: `src/pages/5-qaway-hub/y-librerías/4-Carrito/`

## Qué es
Librería compartida **solo back/lógica** (sin front) del carrito central del Hub. Fuente única del contrato, validación, persistencia y API de carrito (`qaway-cart-v1`).

## Inventario (cobertura)
| Tipo | Encontrados | Revisados | Corregidos | Sin cambio |
|---|---:|---:|---:|---:|
| Módulos TS (lógica) | 6 | 6 | 6 | 0 |
| Docs | 4 | 4 | 4 | 0 |
| UI / páginas / rutas / vistas | 0 | 0 | 0 | 0 (no aplica) |
| Tablas SQL / migraciones / RLS | 0 | 0 | 0 | 0 (no aplica) |
| Secretos | 0 | 0 | 0 | 0 |

## Estado encontrado

### Archivos
- `index.ts` — barrel público.
- `cart.types.ts` — contrato commerce v1 (`CartItem`, `CheckoutRequest`, `CommerceProductType`).
- `cart.schema.ts` — guardas runtime + `parseCheckoutRequest`.
- `cart.storage.ts` — clave/eventos, normalización legacy, upsert canónico, persistencia, suscripción cross-tab.
- `addToCart.ts` — puente no-React.
- `useCart.ts` — hook React.

### Stack
- TypeScript + React 19 (solo hook).
- Sin dependencias externas.
- Persistencia `localStorage` (clave `qaway-cart-v1`).
- Contexto repo: Vite 8 / React 19 / TS 7 / React Router 7.

### Integración real (consumo)
- `8-inventario`: re-exporta `useCart` y contratos desde 4-Carrito; usa carrito en `CartPage`, `CheckoutPage`, `PublicCatalogPage` y tests.
- `9-qaway-tienda`: re-exporta `useCart`/tipo; mapper `productToCartItem`; páginas de tienda agregan al carrito.
- `z-gestor-proyectos-eliminar`: tenía copia local del hook + uso de storage compartido real. **Desconectado** (stub visual aislado).

## Problemas detectados
1. **Duplicación de lógica de upsert** entre `useCart` y `addToCart` (riesgo de drift).
2. **Guardia de cantidad débil** en add del hook.
3. **Mojibake/encoding basura** en comentarios/cadenas TS.
4. **Docs inexistentes**.
5. **Acoplamiento indebido** de `z-gestor-proyectos-eliminar` al carrito real.

## Seguridad / datos
- No tiene tablas, no tiene SQL, no tiene RLS, no llama Supabase.
- No maneja secretos/tokens.
- Única persistencia: `localStorage` del navegador, encapsulada en `cart.storage.ts` (fuente única). Los consumidores no deben escribirla directo.