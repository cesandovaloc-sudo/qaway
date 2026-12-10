# Diagnóstico: Separación de `gp_areas` y `gp_sedes`

**Fecha:** 2026-12-10
**Módulo:** `4-gestor_proyectos` (Configuración: Organización, Permisos del Equipo)
**Alcance:** Nivel BD compartida (`gp_sedes`, `gp_areas`, `gp_sede_miembros`) + Frontend (`OrganizacionTab.tsx`, `PermisosTab.tsx`)

## 1. Problema detectado
Actualmente `public.gp_sedes` almacena bajo una sola tabla tanto **sedes físicas** (`sede_principal`, `sucursal`, DRE/GRE, UGEL) como **áreas funcionales** (`area`), diferenciadas únicamente por `tipo_codigo`. A su vez, `public.gp_sede_miembros` solo posee la columna `sede_id`.

Con proyección a **miles de usuarios y 200+ sedes por empresa**:
- No es viable clonar las áreas del organigrama bajo cada sucursal/UGEL (generaría explosión de filas y sobrecarga de RLS).
- Tampoco es suficiente agregar `area_id` apuntando a `gp_sedes(id)`, porque una FK a la tabla mezclada no impide asignar por error una sede física como área, y obliga a filtrar por `tipo_codigo` en cada reporte, mapa y conteo.

## 2. Validación técnica (`supabase-postgres-best-practices`)
- **`schema-foreign-key-indexes`:** `gp_sede_miembros.area_id` debe apuntar por FK exclusiva a `public.gp_areas(id)` con índice dedicado para acelerar `JOIN` y `ON DELETE SET NULL`.
- **`data-n-plus-one`:** Una sola consulta batch por `empresa_id` para `gp_areas`, una para `gp_sedes` y una para `gp_sede_miembros` (sin consultas por sede ni clonación).
- **`security-rls-performance`:** Políticas RLS con `(select ...)` (InitPlan, evaluado una sola vez por consulta) sobre índices de `empresa_id` y PK.
- **`schema-constraints`:** Migración idempotente con bloques `DO $$ ... IF NOT EXISTS ... END $$;` (Postgres no soporta `ADD CONSTRAINT IF NOT EXISTS`).
