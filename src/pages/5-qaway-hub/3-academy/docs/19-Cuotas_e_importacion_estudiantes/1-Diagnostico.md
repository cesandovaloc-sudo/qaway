# 1. Diagnóstico — Cuotas por tenant e importación XLSX de estudiantes

**Fecha:** 2026-12-18

## Hallazgos en código

- `Students.tsx` crea estudiantes uno a uno con `admin-provision-user` (`action: 'create'`, rol `viewer`, app `academia`). No existe límite de alumnos por empresa.
- `core_tenants` tiene `features` (jsonb) editable por el admin de la empresa (trigger `fn_core_tenants_protect_sensitive_cols` del 2026-12-17 permite `features`).
- No existe importación masiva ni plantilla de estudiantes en Academy.
- Gestor de Proyectos ya tiene un Excel de marca: `Plantilla_Cronograma_Qaway_Lab.xlsx` + `cronogramaExcelService.ts` / `cronogramaExcelGantt.ts` (cabecera azul `#1557C0`, Tabla de Excel `TableStyleMedium2`, hoja Portada, hoja de datos aparte, vista sin cuadrícula).
- `package.json` de Academy ya incluye `exceljs ^4.4.0`; no hace falta instalar librerías.

## Decisión

- Cupo guardado en `core_tenants.features.limits.academy_students`:
  - ausente/vacío = 100 (por defecto),
  - entero positivo = límite,
  - `0` = sin límite.
- Se aplica en la Edge Function `admin-provision-user` (servidor) al crear (rol `viewer`) y al importar.
- La importación es solo `.xlsx`/`.xlsm`; se rechaza CSV.
- La plantilla replica el diseño de marca del cronograma de Gestor de Proyectos.
- `features.limits` queda protegido por migración para que un admin de empresa no pueda subirse el cupo.
