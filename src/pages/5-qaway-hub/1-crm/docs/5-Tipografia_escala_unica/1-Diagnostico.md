# 1. Diagnóstico — Escala tipográfica (CRM)

**Fecha:** 2026-12-03

## Hallazgos

1. **Texto demasiado pequeño**: había 167 usos por debajo de 12 px
   (`text-[8px]` ×3, `text-[9px]` ×25, `text-[10px]` ×58, `text-[11px]` ×73,
   `text-[11.5px]` ×7, `text-[12.5px]` ×1). En Automatizaciones la descripción
   de cada regla caía en `text-[11px]`.
2. **Peso falso**: `font-black` (900) se usaba 11 veces, pero `crm.css` importa
   Inter solo hasta 800; el navegador sintetizaba la negrita y el título de las
   tarjetas de Campañas parecía otra tipografía.
3. **Título fuera de escala**: la tarjeta de Campañas usaba `text-lg font-black`
   frente a `text-base font-bold` del resto.

## Causa raíz

No existía una escala declarada: cada vista elegía tamaños arbitrarios de 8 a
15 px y pesos hasta 900. La corrección no puede ser revisar módulo por módulo;
se aplica una regla global y verificable en todo `src/`.
