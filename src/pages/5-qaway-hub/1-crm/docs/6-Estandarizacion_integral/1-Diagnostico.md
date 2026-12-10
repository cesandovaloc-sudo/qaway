# 1. Diagnóstico — Estandarización Integral CRM (§3 estándar)

**Fecha:** 2026-12-03

## Brechas detectadas vs. `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` §3 y checklist `3-Cambios_y_validacion.md`

1. **Nombres de archivo no uniformes**: `resumen/DashboardView.jsx`, `pipeline/KanbanView.jsx`, `mensajes/WhatsAppInboxView.jsx`.
2. **Sin subcarpeta `views/`** en ningún módulo.
3. **Sin `viewMode`/`ViewSwitcher`** configurado.
4. **Adapter en `src/adapters/`** en lugar de `src/services/`.
5. **Validaciones no conectadas** en persistencia (`CRMContext`).
6. **ModuleHeader** con `text-2xl md:text-3xl` (>24px) y subtítulo 13/14px (≠13.5px).
7. **Tokens CSS** sin variables de escala.

## Correcciones aplicadas

- Renombrado a `ResumenView.jsx`, `PipelineView.jsx`, `MensajesView.jsx` + imports.
- Creada `views/` en los 10 módulos (con `.gitkeep`).
- `viewMode` state + `ViewSwitcher` compartido en los 10 módulos.
- `crmAdapter.js` movido a `src/services/`, import actualizado, `adapters/` eliminado.
- Validaciones conectadas en `sendChatMessage` y `simulateIncomingWebhook`.
- `ModuleHeader` ajustado a 24px/800 y subtítulo 13.5px/400.
- Variables de escala agregadas en `crm.css`.
- Barrido de secretos: 0 hallazgos (solo `import.meta.env`).
- `font-family` ad-hoc: 0; selectores globales: 0; textos <12px: 0.

## Verificación

- `npx tsc -p tsconfig.crm.json`: 0 errores.
- `vitest run src/.../tests`: 3 archivos / 7 pruebas verdes.
- grep `text-[10/11]px`: 0.
- grep `font-black`: 0.