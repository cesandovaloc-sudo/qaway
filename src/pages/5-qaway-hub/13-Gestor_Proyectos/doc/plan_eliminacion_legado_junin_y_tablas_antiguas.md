# Plan de Erradicación de Semillas Locales (DRE Junín) y Retiro de Tablas Antiguas

**Fecha:** 2026-11-27  
**Alcance:** `13-Gestor_Proyectos2` (`src/modules/`, `src/shared/`, `src/services/` y tablas Supabase)  
**Regla rectora:** Ningún tenant, usuario ni administrador de plataforma debe visualizar datos semilla locales de DRE Junín, Pasco ni catálogos estáticos; todo dato operativo proviene de Supabase (`gp_*`) o muestra estado vacío (`[]`).

---

## 1. Estado Ejecutado

### Fase A · Semillas Locales (COMPLETADA)
- `src/shared/cronograma-core/edtPmbokModel.ts`: eliminadas las 14 filas territoriales de Junín (`pt-1.6-dre-junin` a `pt-1.6-perene`).
- `src/modules/reportes-modelo/territory-reporter/TerritoryReporterV2View.tsx`: eliminados `INITIAL_JUNIN_*`, `INITIAL_PASCO_*`, `sanitizePascoUgels` y cachés locales; inicia vacío (`[]`) y lee solo de Supabase.
- `src/modules/reportes-modelo/ModuloModeloView.tsx`: conectado 100% a `gp_nodos_edt` y `gp_sedes`.
- `CronogramaView.tsx`, `ResumenView.tsx`, `Reuniones2View.tsx`, `Tareas2View.tsx`, `Reportes2View.tsx`: limpiados de `ALL_SEDES_EDT_ITEMS` (excepto perspectiva territorial protegida de `SedesView`) y ramas hardcodeadas `pt-1.6-*`.

### Fase B · Cutover de Servicios a `gp_*` (COMPLETADA en servicios principales)
- `gestorCronogramaService.ts`: lectura, escritura y borrado lógico migrados 100% a **`public.gp_nodos_edt`** (0 consultas a `gestor_cronograma_items`).
- `gestorProjectService.ts`: lectura, escritura y borrado lógico migrados 100% a **`public.gp_proyectos`** (0 consultas a `gestor_proyectos`).
- `gestorOrganizacionService.ts` (`listGestorUnits`): lectura migrada 100% a **`public.gp_sedes`** (retirado el fallback a `gestor_unidades`).

### Fase C · Cutover `gp_sedes` / `gp_sede_miembros` y retiro de `gestor_unidades` (COMPLETADA — 2026-12-02)
- **Base de datos (Supabase `qrusdsqgygfolxfrafyd`):**
  - Migración aplicada y registrada: `supabase/migrations/20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql` (`20261202000000 => applied`).
  - `public.gestor_unidades` y `public.gestor_unidad_miembros` **eliminadas (`DROP TABLE`)**.
  - `public.gp_sedes` ampliada con `orden integer` (`idx_gp_sedes_empresa_padre_orden`), `sede_padre_id uuid` y 269 filas (255 previas + 14 organizacionales migradas preservando `id`, `empresa_id`, `sede_padre_id`, `orden` y `metadata.origen_unit_type`).
  - `public.gp_sede_miembros` creada con RLS estándar `gp_*` y 7 registros migrados; `user_invites.sede_id` y `handle_new_user()` actualizados.
  - FKs tipadas hacia `gp_sedes(id)` en `gp_config_gestion_proyectos.unidad_responsable_id`, `gp_nodos_edt.sede_unidad_id`, `gp_personas.unidad_id` y `gp_proyecto_unidades_r.unidad_id`.
- **Servicios, UI y Edge Functions:**
  - Servicios migrados a `gp_sedes` / `gp_sede_miembros`: `organizacionJerarquiaLectura.ts`, `organizacionEscritura.ts`, `perfilVisibleService.ts`, `gestorOrganizacionService.ts`, `gestorEquipoService.ts`.
  - UI actualizada: `OrganizacionTab.tsx` y `PermisosTab.tsx` (incluyendo `SelectEstilizado` jerárquico con scopes `principal` / `externas`).
  - Edge Functions desplegadas en Supabase: `invite-user` y `admin-provision-user`.
  - Pruebas unitarias alineadas y aprobadas: `organizacionSeguridad.test.ts` (27/27) y `organizacionEscritura.test.ts` (20/20); flujo UI validado sin errores de consola ni HTTP 400/500.

---

## 2. 📌 PENDIENTE PARA REVISIÓN EN SUPABASE

Tablas antiguas revisadas / pendientes:
1. **`public.gestor_cronograma_items`** → Ya desconectada de `gestorCronogramaService.ts` (reemplazada por `gp_nodos_edt`). Lista para revisión y `DROP`.
2. **`public.gestor_proyectos`** → Ya desconectada de `gestorProjectService.ts` (reemplazada por `gp_proyectos`). Lista para revisión y `DROP`.
3. **`public.gestor_unidades` y `public.gestor_unidad_miembros`** → ✅ **ELIMINADAS (`DROP TABLE`) en Fase C (2026-12-02)**.
4. **`public.territory_ugel_monitoring`** *(revisar)* → Sigue activa en `territoryMonitoringService.ts` para el tablero analítico de Reportes. Definir si se conserva o se migra a una tabla `gp_*` antes de eliminar.
