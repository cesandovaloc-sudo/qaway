# 2. Plan de acción — Escala tipográfica única (CRM)

**Fecha:** 2026-12-03 · **Estado:** aplicado.

## Regla única (no módulo por módulo)

Todo el CRM usa **una sola familia** (Inter 400–800, definida en
`src/shared/styles/crm.css` bajo `.crm-v1`) y **una sola escala de tamaños**:

| Uso | Token permitido |
|---|---|
| Texto mínimo (badges, micro-etiquetas, tablas densas) | `text-[12px]` / `text-xs` |
| Cuerpo y descripciones | `text-[13px]` / `text-sm` |
| Títulos de tarjeta/fila destacada | `text-[14px]` / `text-base` |
| Títulos de sección | `text-lg` |
| Título de módulo (`ModuleHeader`) | `text-2xl md:text-3xl` |

**Prohibido** cualquier tamaño menor a 12 px y cualquier peso superior a 800
(`font-black`), porque Inter no carga 900 y el navegador lo falsifica.

## Ejecución

1. Reemplazo global en `src/**/*.jsx|*.tsx`: `text-[8px]`, `text-[9px]`,
   `text-[10px]`, `text-[11px]`, `text-[11.5px]`, `text-[12.5px]` → `text-[12px]`.
2. `font-black` → `font-extrabold` (peso real 800 de Inter).
3. Título de tarjeta de Campañas: `text-lg font-black` → `text-base font-bold`
   para igualarlo al resto de tarjetas.
