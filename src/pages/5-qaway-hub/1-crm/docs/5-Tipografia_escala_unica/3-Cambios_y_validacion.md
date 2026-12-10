# 3. Cambios y validación — Escala tipográfica (CRM)

**Fecha:** 2026-12-03

## Cambios

- Reemplazo global en `src/**/*.jsx` y `src/**/*.tsx` del CRM: todos los
  tamaños menores a 12 px pasan a `text-[12px]` (167 casos).
- `font-black` → `font-extrabold` (11 casos), peso real que sí carga Inter.
- Campañas: título de tarjeta `text-lg font-black` → `text-base font-bold`.
- Se mantiene una sola familia: Inter 400–800 desde `shared/styles/crm.css`.

## Escala resultante (verificada por grep)

`text-[12px]` ×185, `text-[13px]` ×27, `text-[14px]` ×6, `text-[15px]` ×1,
más `text-xs/sm/base/lg` y el `h1` de `ModuleHeader`.

## Evidencia

- `grep "font-black"` en `src/` → **0**.
- `grep "text-\[[0-9.]*px\]"` → **0** tamaños por debajo de 12 px.
- `tsc -p tsconfig.json` y `tsc -p tsconfig.crm.json` → **0 errores**.
- `vitest run …/CRM/src/tests` → **7/7 en verde**.

## Limitación

No se verificó en pantalla (la sesión del navegador de preview redirige a
`/login`). Queda revisar visualmente los badges y la tabla densa de
Automatizaciones por posibles desbordes al subir de 8–11 px a 12 px.
