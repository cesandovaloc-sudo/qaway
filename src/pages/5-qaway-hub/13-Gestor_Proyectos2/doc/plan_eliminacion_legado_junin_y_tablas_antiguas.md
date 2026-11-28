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

---

## 2. 📌 NOTA PENDIENTE PARA REVISIÓN Y ELIMINACIÓN EN SUPABASE (FASE C)

**Estado:** ⏸️ **NO ejecutar aún — pendiente de revisión del usuario.**

Tablas antiguas marcadas para **ELIMINAR de Supabase** una vez revisadas:
1. **`public.gestor_cronograma_items`** → Ya desconectada de `gestorCronogramaService.ts` (reemplazada por `gp_nodos_edt`). Lista para revisión y `DROP`.
2. **`public.gestor_proyectos`** → Ya desconectada de `gestorProjectService.ts` (reemplazada por `gp_proyectos`). Lista para revisión y `DROP`.
3. **`public.gestor_unidades`** *(revisar antes de borrar)* → Ya retirada de `listGestorUnits` (`gp_sedes`), pero **aún la referencian** `OrganizacionTab.tsx`, `organizacionEscritura.ts`, `organizacionJerarquiaLectura.ts` y `perfilVisibleService.ts` (gestión administrativa de jerarquía/miembros en Configuración y Mi Perfil). Revisar si esas vistas se migran a `gp_sedes` o si `gestor_unidades` se conserva solo hasta ese cutover antes de hacer `DROP`.
4. **`public.territory_ugel_monitoring`** *(revisar)* → Sigue activa en `territoryMonitoringService.ts` para el tablero analítico de Reportes. Definir si se conserva o se migra a una tabla `gp_*` antes de eliminar.
