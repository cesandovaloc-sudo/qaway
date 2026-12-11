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

## Complemento (2026-12-11) — area_id en user_invites, Edge Functions y guardar

### Base de datos [EJECUTADO Y VALIDADO]
- Fecha de ejecucion: 2026-12-11 (por el usuario)
- Migracion: `supabase/migrations/20261211090000_gp_areas_complemento_area_id.sql`
- Resultado: ejecutada sin errores reportados
  - Agrega columna `area_id` a `public.user_invites` (FK a `gp_areas`, ON DELETE SET NULL) + indice.
  - Actualiza restriccion unica `gp_sede_miembros_sede_user_uniq` a `(sede_id, user_id, area_id)` con `NULLS NOT DISTINCT`.
  - Reescribe politicas RLS de `gp_sede_miembros` con patron InitPlan `(select ...)`.
  - Actualiza `handle_new_user()` para persistir `area_id` desde `user_invites` en `gp_sede_miembros`.

### Edge Functions
- `invite-user/index.ts` y `admin-provision-user/index.ts`: leen y validan `area_id` contra `gp_areas`, lo persisten en `user_invites` y en `gp_sede_miembros` (rutas `already_member` y `member_added`).

### Frontend
- `PermisosTab.tsx` (`guardar`): al cambiar de area resuelve `sede_id`/`area_id` (incluyendo compuesto `sede::area`) antes de insertar en `gp_sede_miembros`, evitando FK invalida.

### Validacion
- `npx tsc --noEmit -p 5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0

## Fase 2 — OrganizacionTab migra organigrama a `gp_areas` (2026-12-11)

### Cambios
- `organizacionJerarquiaLectura.ts`: nueva función `listarAreasParaJerarquia` (lee `gp_areas` con `parent_id`); `listarUnidadesParaJerarquia` sigue leyendo `gp_sedes` (sedes físicas). Nueva constante `TABLA_AREAS`.
- `organizacionEscritura.ts`: `TABLA_UNIDADES` → `TABLA_AREAS`; columna `sede_padre_id` → `parent_id`; eliminados campos de `gp_sedes` no existentes en `gp_areas` (`tipo_codigo`, `departamento`, `direccion`, `es_principal`, `activo`, `estado`, `is_deleted`); filtros `is_deleted` eliminados; llamadas internas a `listarUnidadesParaJerarquia` → `listarAreasParaJerarquia`.
- `OrganizacionTab.tsx`: `cargarEstado` usa `listarAreasParaJerarquia` para el organigrama; `handleReiniciarEstructura` borra de `gp_areas`; `handleGuardarAliasesLote` actualiza `gp_areas`. Sedes físicas (Paso 2) siguen en `gp_sedes`.
- Tests actualizados para mockear `gp_areas` (tablas `gp_sedes` siguen mockeadas para sedes físicas).

### Validación
- `npx tsc --noEmit -p 5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- Tests: `organizacionEscritura.test.ts` 47 passed; `organizacionSeguridad.test.ts` 45 passed; `organizacionJerarquia.test.ts` 16 passed + 1 fallo preexistente (PLANTILLA_SECTOR_PRIVADO length, no relacionado con este cambio).
