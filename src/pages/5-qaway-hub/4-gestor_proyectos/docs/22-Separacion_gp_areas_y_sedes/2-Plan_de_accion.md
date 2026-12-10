# Plan de Acción por Fases: `gp_areas` + `gp_sedes` + `gp_sede_miembros`

**Estado:** Pendiente de ejecución de Fase 1 en Supabase.

## Fase 1 — Base de Datos (Borrador SQL sin ejecutar)
Archivo: `fase1_gp_areas_borrador.sql`
1. Crear tabla `public.gp_areas` con `empresa_id`, `parent_id` (autorreferencia jerárquica), `nombre`, `codigo`, `orden`, `metadata` y `created_at`/`updated_at`.
2. Crear índices en `empresa_id` y `parent_id`.
3. Habilitar RLS en `gp_areas` usando patrón InitPlan `(select ...)`.
4. Copiar las áreas existentes (`tipo_codigo = 'area'`) desde `public.gp_sedes` hacia `public.gp_areas` conservando sus `id` y `parent_id` (sin borrar aún de `gp_sedes`).
5. Agregar columna `area_id uuid NULL REFERENCES public.gp_areas(id) ON DELETE SET NULL` en `public.gp_sede_miembros` con índice dedicado `idx_gp_sede_miembros_area_id`.
6. Actualizar la restricción única de `gp_sede_miembros` para soportar `(sede_id, user_id, area_id)` (o índice único parcial cuando `area_id IS NULL`).

## Fase 2 — Frontend (`OrganizacionTab.tsx` y `PermisosTab.tsx`)
1. `OrganizacionTab.tsx`: leer y guardar el organigrama de áreas en `gp_areas` (manteniendo `gp_sedes` solo para sedes físicas).
2. `PermisosTab.tsx`: al registrar o editar integrantes, guardar `sede_id` (Sede Principal o Sucursal/UGEL) y `area_id` (Área de `gp_areas`) en `gp_sede_miembros`.

## Fase 3 — Limpieza y Cierre
1. Validar en producción que todos los módulos lean áreas desde `gp_areas`.
2. Retirar las filas con `tipo_codigo = 'area'` de `public.gp_sedes`.
3. Registrar la migración final aprobada en `supabase/migrations/` y documentar `[EJECUTADO Y VALIDADO]` en `3-Cambios_y_validacion.md`.
