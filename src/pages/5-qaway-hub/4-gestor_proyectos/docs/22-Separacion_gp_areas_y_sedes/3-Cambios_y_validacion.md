# Cambios y Validación: Separación de `gp_areas` y `gp_sedes`

## Fase 1 — Base de Datos **[EJECUTADO Y VALIDADO]**
- **Fecha de ejecución:** 2026-12-10
- **Resultado en Supabase SQL Editor:** `Success. No rows returned`
- **Migración registrada:** `supabase/migrations/20261210190000_gp_areas_y_area_id_sede_miembros.sql`
- **Resumen:**
  - Creada tabla `public.gp_areas` con índices `idx_gp_areas_empresa_id` e `idx_gp_areas_parent_id`.
  - Habilitado RLS con políticas `gp_areas_select_empresa` y `gp_areas_manage_admin` usando patrón InitPlan `(select ...)`.
  - Copiadas de forma idempotente las áreas existentes (`tipo_codigo = 'area'`) desde `public.gp_sedes` hacia `public.gp_areas`.
  - Agregada columna `area_id uuid NULL REFERENCES public.gp_areas(id) ON DELETE SET NULL` en `public.gp_sede_miembros` con índice `idx_gp_sede_miembros_area_id`.

## Fase 2 — Frontend **[EJECUTADO Y VALIDADO]**
- **Archivo:** `src/pages/5-qaway-hub/4-gestor_proyectos/src/modules/configuracion/PermisosTab.tsx`
- **Cambios:**
  - Lectura única en paralelo (`Promise.all`) de `gp_areas` por `empresa_id`, `gp_sede_miembros` (`user_id, sede_id, area_id`) y `gp_config_gestion_proyectos` (`unidad_responsable_id, metadata`).
  - `Sede principal` despliega el organigrama desde `gp_areas`.
  - `Sucursales` despliega las sedes/DRE/UGEL y, cuando `replicar_estructura_sedes = true`, adjunta en memoria las áreas de `gp_areas` bajo cada sucursal hoja (`sede_id::area_id`) sin duplicar filas en BD ni hacer consultas extra.
  - Al invitar o crear accesos directos, separa y envía `sede_id` y `area_id` correctamente.
- **Validación:**
  - `npx tsc --noEmit -p 5-qaway-hub/4-gestor_proyectos/tsconfig.json` → **EXIT 0**
  - `npm run typecheck` → **EXIT 0**
