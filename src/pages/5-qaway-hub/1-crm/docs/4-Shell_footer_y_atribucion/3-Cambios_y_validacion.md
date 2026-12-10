# 3. Cambios y validación — Shell, footer y atribución (CRM)

**Fecha:** 2026-12-03

## Cambios aplicados

- `src/shared/shell/WorkspaceShell.tsx` (nuevo).
- `src/shared/shell/ModuleFooter.tsx` (nuevo).
- `src/shared/table-engine/exportCsv.ts` (nuevo).
- `src/shared/styles/crm.css`: tokens del footer para oscuro/contraste.
- `CRMPage.jsx`: `WorkspaceShell` en el lienzo, `p-6 md:p-8` retirado y leyenda
  institucional bajo `Configuración`.
- 10 módulos: `ModuleFooter` con contador y acciones; `ModuleHeader` en Mensajes;
  `max-w-7xl mx-auto` / `max-w-4xl` / `max-w-3xl` retirados.
- `TareasView`: botón "Nueva Tarea" movido del cuerpo al footer.
- `ConfiguracionView`: "Guardar Cambios" movido de la cabecera al footer.
- `ModuloModeloView`: footer propio reemplazado por `ModuleFooter`.

## Evidencia ejecutada

- `npx tsc --noEmit -p tsconfig.json` → 0 errores.
- `npx tsc --noEmit -p tsconfig.crm.json` → 0 errores.
- `npx vitest run …/CRM/src/tests` → 3 archivos / 7 pruebas en verde.
- `grep` en `src/modules`: `<ModuleFooter` en 10 archivos; `ModuleHeader` en 10;
  `max-w-7xl mx-auto`, `max-w-4xl`, `max-w-3xl` en 0.
- `grep` en `CRMPage.jsx`: `WorkspaceShell` 2 (import + apertura/cierre) y la
  leyenda `Sistema creado por Qaway Lab · Derechos reservados` 1.

## Limitación declarada

No se abrió navegador ni se comparó píxeles: el resultado no fue verificado
visualmente. Queda pendiente revisar en pantalla Resumen (ancho completo),
Automatizaciones (sin centrado), Configuración (paneles full-width) y Mensajes
(cabecera + footer dentro del alto de ventana).
