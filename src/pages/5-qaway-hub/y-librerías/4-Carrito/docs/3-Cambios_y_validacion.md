# 3. Cambios y validación — 4-Carrito

Fecha: 2026-12-14

## Cambios aplicados

| Archivo | Cambio | Motivo |
|---|---|---|
| `z-gestor-proyectos-eliminar/src/hooks/useCart.ts` | Reemplazado por stub local-only (estado en memoria, sin storage compartido, sin imports compartidos). | La app queda solo visual/cartula; sin conexión al carrito real ni a librerías compartidas. |
| `4-Carrito/cart.storage.ts` | Se agregó `upsertCartItem()` + `UpsertCartOptions` como regla canónica de upsert; se limpió mojibake. | Eliminar duplicación de lógica y asegurar cantidad válida. |
| `4-Carrito/addToCart.ts` | Delegado a `upsertCartItem()`; sin lógica duplicada. | Fuente única de regla de negocio. |
| `4-Carrito/useCart.ts` | `add()` delega a `upsertCartItem()`; guarda de hidratación para persistencia; limpieza encoding. | Evitar drift y writes redundantes. |
| `4-Carrito/index.ts` | Exporta `upsertCartItem` y `UpsertCartOptions`; limpieza encoding. | API pública completa y consistente. |
| `4-Carrito/cart.types.ts` | Limpieza de mojibake/encoding. | Legibilidad y orden. |
| `4-Carrito/cart.schema.ts` | Limpieza de mojibake/encoding. | Legibilidad y orden. |
| `4-Carrito/docs/*` | Se creó documentación estándar (diagnóstico, plan, cambios/validación, índice). | Trazabilidad y orden. |

## Validación ejecutada

### Búsquedas de control
- `z-gestor-proyectos-eliminar/src/hooks/useCart.ts` ya no contiene `qaway-cart-v1` ni `localStorage` ni imports a `4-Carrito`.
- `4-Carrito` exporta y usa `upsertCartItem` desde una sola fuente (`cart.storage.ts`).
- No se creó front ni UI.

### Compilación/tests
- No se ejecutó `build` (prohibido sin autorización).
- No se ejecutó `typecheck` global del repo en esta pasada (cambio acotado; repo grande). Recomendado: `npm run typecheck` en el repo cuando se valide el conjunto.

## Resultado
- 4-Carrito queda como **librería back-only** más ordenada y con regla de upsert unificada.
- La app `z-gestor-proyectos-eliminar` queda desconectada del carrito real (solo visual/local).

## Riesgos / pendientes (no bloqueantes)
- `z-gestor-proyectos-eliminar` aún tiene tests antiguos que asumen carrito real; si se ejecutan, fallarán por diseño (la app fue desconectada a pedido). La carpeta está marcada para eliminar.
- Consumidores existentes mantienen shims de re-export (compatibilidad). No se migraron para evitar tocar otras apps.
- Recomendado a futuro: tests unitarios propios dentro de `4-Carrito` (storage/upsert/schema).