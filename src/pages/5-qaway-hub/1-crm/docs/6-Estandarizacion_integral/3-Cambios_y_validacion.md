# 3. Cambios y validación — Estandarización Integral CRM

**Fecha:** 2026-12-03

## Archivos modificados

- `CRMPage.jsx` (imports renombrados)
- `src/modules/resumen/ResumenView.jsx` (renombrado)
- `src/modules/pipeline/PipelineView.jsx` (renombrado)
- `src/modules/mensajes/MensajesView.jsx` (renombrado)
- `src/modules/*/...View.jsx` (viewMode + ViewSwitcher import)
- `src/modules/modulo/ModuloModeloView.tsx`
- `src/services/crmAdapter.js` (movido desde adapters/)
- `src/context/CRMContext.jsx` (import + validaciones)
- `src/shared/shell/ModuleHeader.tsx` (escala)
- `src/shared/shell/ViewSwitcher.tsx` (nuevo)
- `src/shared/styles/crm.css` (tokens de escala)
- `docs/0-INDICE-Y-BITACORA.md` (nueva fila)

## Validación

- `npx tsc -p tsconfig.crm.json`: 0 errores.
- `vitest run src/.../tests`: 3 archivos / 7 pruebas verdes.
- grep `text-[10/11]px`: 0.
- grep `font-black`: 0.
- grep `font-family` ad-hoc: 0 (solo crm.css).
- barrido secretos: 0.