# 2. Plan de acción — 4-Carrito

Fecha: 2026-12-14

## Objetivo
Dejar `4-Carrito` como librería compartida **solo back/lógica**, óptima, sin duplicación de regla de negocio y sin conexiones indebidas desde apps que no deben consumirla.

## Acciones

### A. Desconexión (z-gestor-proyectos-eliminar)
- [x] Reemplazar `z-gestor-proyectos-eliminar/src/hooks/useCart.ts` por stub visual/local-only.
- [x] Eliminar uso de clave/storage compartido y de imports compartidos en ese hook.
- [x] Mantener API del hook para no romper render visual de la app.

### B. Optimización de la librería (fuente única)
- [x] Centralizar regla de upsert en `upsertCartItem()` dentro de `cart.storage.ts`.
- [x] Hacer que `addToCart.ts` use `upsertCartItem()` (sin duplicar lógica).
- [x] Hacer que `useCart.ts` use `upsertCartItem()` (sin duplicar lógica).
- [x] Normalizar cantidad con guarda (`Math.max(1, Number(quantity) || 1)`) en ruta canónica.
- [x] Exportar `upsertCartItem` y `UpsertCartOptions` en barrel `index.ts`.
- [x] Evitar escritura redundante de hidratación inicial en hook (flag `hydrated`).

### C. Limpieza/orden
- [x] Corregir mojibake/encoding en `cart.types.ts`, `cart.schema.ts`, `cart.storage.ts`, `addToCart.ts`, `useCart.ts`, `index.ts`.
- [x] Mantener estructura simple de librería compartida (sin front, sin `src/` innecesario).
- [x] Dejar API pública estable (no romper imports existentes).

### D. Documentación
- [x] Crear `docs/1-Diagnostico.md`.
- [x] Crear `docs/2-Plan_de_accion.md`.
- [x] Crear `docs/3-Cambios_y_validacion.md`.
- [x] Actualizar `docs/README.md` como índice.

## Fuera de alcance (decisión)
- No crear front/UI de carrito.
- No cambiar rutas/imports de otras apps del Hub (riesgo innecesario).
- No ejecutar build.
- No tocar lógica de checkout/pagos (vive en apps consumidoras).
