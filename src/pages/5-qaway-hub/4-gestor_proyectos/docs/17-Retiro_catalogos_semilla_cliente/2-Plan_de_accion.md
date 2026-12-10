# Plan de acción — tres fases

Aprobado por el usuario el 2026-12-08 («aplica 3 fases»).

## Fase 1 — Retirar catálogos semilla

- Vaciar y renombrar el catálogo EDT (`CATALOGO_EDT_REFERENCIA = []`); los nodos vienen de `gp_nodos_edt`.
- Eliminar `mineduUnidades.ts`, las dos copias de `sedesCatalogSeeds.ts` y las dos copias
  duplicadas de `regionalCoordinationModel.ts`.
- `MASTER_INITIAL_ITEMS` / `TERRITORIAL_INITIAL_ITEMS` parten vacíos.
- Regiones y coordinadores se derivan de las sedes cargadas (`buildRegionGroups`).
- Efecto esperado: un tenant sin datos ve las vistas vacías hasta configurar sus sedes.

## Fase 2 — Tabla no `gp_`

- Retirar la pestaña «Reporte de Avance UGEL» y todo `territory-reporter/`.
- Dejar de consultar `territory_ugel_monitoring`.
- Reportes pasa a construirse con los nodos reales de `gp_nodos_edt` (`items` → `milestones`).
- La tabla no se borra desde la app: su retiro requiere SQL autorizado (ver `3-Cambios_y_validacion.md`).

## Fase 3 — Restos de cliente

- Eliminar `TENANT_MINEDU_PRINCIPAL` y `esTenantMineduPrincipal`; clave local siempre por tenant.
- Eliminar la migración del storage legado (`qaway-tasks-v1`) del servicio de tareas.
- Eliminar `GESTOR_OPTIONS`, `GESTOR_COLORS` y `getPersonInstitutionalRole` de las seis vistas;
  el responsable se elige entre los gestores reales del proyecto.
- Registrar el cambio en `docs/17-...` y en la bitácora.

## Fuera de alcance (requiere migración de datos)

Renombrar `tipo_codigo`/`unitType` (`'dre'`, `'ugel'`) y los nombres de sede persistidos en
`gp_sedes`. Sin migración, cambiarlos rompe la clasificación de las 269 sedes existentes.
