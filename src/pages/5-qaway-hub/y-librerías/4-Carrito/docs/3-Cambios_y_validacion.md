# 3. Cambios y validación — 4-Carrito

Fecha: 2026-12-14

## Cambios aplicados

| Archivo | Cambio | Motivo |
|---|---|---|
| `z-gestor-proyectos-eliminar/src/hooks/useCart.ts` | Reemplazado por stub local-only (estado en memoria, sin storage compartido, sin imports compartidos). | App solo visual/cartula; sin conexión al carrito real ni a librerías compartidas. |
| `4-Carrito/cart.storage.ts` | `upsertCartItem()` + `UpsertCartOptions` como regla canónica; limpieza mojibake. | Fuente única de upsert; cantidad válida. |
| `4-Carrito/addToCart.ts` | Delegado a `upsertCartItem()`. | Sin duplicación de lógica. |
| `4-Carrito/useCart.ts` | `add()` delega a `upsertCartItem()`; flag de hidratación; limpieza encoding. | Sin drift; sin write redundante inicial. |
| `4-Carrito/index.ts` | Exporta `upsertCartItem` y `UpsertCartOptions`; limpieza encoding. | API pública completa. |
| `4-Carrito/cart.types.ts` | Limpieza mojibake/encoding. | Orden/legibilidad. |
| `4-Carrito/cart.schema.ts` | Limpieza mojibake/encoding. | Orden/legibilidad. |
| `4-Carrito/docs/*` | Docs estándar 1-2-3 + README con reglas de consumo shared. | Trazabilidad y onboarding de agentes. |

## Validación ejecutada

### Búsquedas de control
- `z-gestor-proyectos-eliminar/src/hooks/useCart.ts`: sin `qaway-cart-v1`, sin `localStorage`, sin imports a `4-Carrito`. OK.
- No quedan definiciones de `STORAGE_KEY = 'qaway-cart-v1'` fuera de la librería (la librería usa `CART_STORAGE_KEY`). OK.
- No quedan usos de clave vieja `qaway_cart`. OK.
- `upsertCartItem` centralizado en `cart.storage.ts` y usado por `addToCart.ts` y `useCart.ts`. OK.
- No se creó front/UI. OK.

### Seguridad / tablas
- Sin tablas SQL, sin migraciones, sin RLS, sin Supabase, sin secretos. (barrido de patrones `service_role`/`eyJ`/`sk-`/`SECRET` en 4-Carrito: 0 hallazgos).
- Única escritura a `localStorage` está encapsulada en `cart.storage.ts` (fuente única permitida). El hallazgo del inventario automático es esperado para este módulo.

### Compilación/tests
- No se ejecutó `build` (prohibido sin autorización).
- No se ejecutó `typecheck` global del repo en esta pasada.

## Resultado
- 4-Carrito queda como **librería back-only** óptima y con regla de upsert unificada.
- `z-gestor-proyectos-eliminar` queda desconectado del carrito real (solo visual/local).
- Sin rutas/imports viejos hacia 4-Carrito desde la app eliminada.

## Deuda residual (consciente)
- Shims de re-export en `8-inventario` y `9-qaway-tienda` (compatibilidad, no duplican lógica). Migrarlos a import directo desde `4-Carrito` es mejora futura pero implica tocar esas apps; no se hizo para no tocar otras apps sin necesidad.
- Tests de carrito dentro de `z-gestor-proyectos-eliminar` pueden quedar desalineados con el stub (la app está marcada para eliminar y se desconectó a pedido). No se priorizó refactor de tests de una app en retiro.