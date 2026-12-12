# Auditoría: Reglas de Creación de Tablas del Módulo

**Fecha:** 2026-12-12
**Módulo:** `4-gestor_proyectos`
**Carpeta:** `src/pages/5-qaway-hub/4-gestor_proyectos/docs/23-Variaciones_areas_por_sucursal_UGEL/`
**Alcance:** las 49 tablas `gp_*` del módulo en Supabase.

## 1. Reglas contra las que se auditó

| Regla | Fuente |
|---|---|
| Glosario obligatorio en `COMMENT ON TABLE`, con columnas, en el mismo SQL que crea la tabla | `4.0` §6 |
| Trigger `trg_<tabla>_updated_at` en toda tabla con columna `updated_at` | `5.3` §2 |
| RLS activo, sin políticas abiertas, `DROP POLICY IF EXISTS` para idempotencia | BIBLIA §4 |
| FK a `public.tenants(id)` en toda tabla con `empresa_id` | BIBLIA §4 |
| Prefijo `gp_`, índices `idx_` / `uq_` | `10.1` |

## 2. Método

Se pidieron tres consultas de solo lectura al responsable y él devolvió el
resultado:

1. Estado por tabla: RLS, número de políticas, políticas abiertas, triggers
   `updated_at`, glosario y FK a `tenants`.
2. Detalle de las tablas nuevas: `gp_areas` y `gp_sede_miembros`.
3. Tablas con columna `updated_at` y cuántos triggers tienen.

La consulta 3 se agregó porque un `0` en triggers significa dos cosas distintas:
falta el trigger, o la tabla no tiene `updated_at` y no lo necesita.

## 3. Resultado

**Conforme:** RLS activo en las 49 tablas, cero políticas abiertas, cero
políticas con `using (true)`.

**Incumplimientos (3 tablas):**

| Tabla | Glosario | Trigger `updated_at` | FK a `tenants` |
|---|---|---|---|
| `gp_areas` | ❌ falta | ❌ falta | ❌ falta |
| `gp_sede_miembros` | ❌ falta | ❌ falta | ✅ tiene |
| `gp_tipos_avance_c` | ❌ falta | ✅ tiene | — es catálogo global |

**Causa raíz:** `supabase/migrations/20261122000000_gp_updated_at_triggers.sql`
crea los triggers con un bucle que recorre las tablas existentes en ese momento.
`gp_sede_miembros` (2026-12-02) y `gp_areas` (2026-12-10) se crearon después, así
que el bucle ya no las vio. El glosario y la FK se omitieron al redactar esas dos
migraciones.

**No son incumplimiento:** las 8 tablas `_r` y de log (`gp_nodo_dependencias_r`,
`gp_tarea_dependencias_r`, `gp_reunion_participantes_r`, `gp_linea_base_nodos`,
`gp_proyecto_unidades_r`, `gp_avances`, `gp_eventos_auditoria`,
`gp_corridas_migracion`) no tienen `updated_at`, por eso no llevan trigger. Los 12
catálogos `_c` no llevan `empresa_id` por diseño.

**Observación abierta:** `gp_areas` tiene 2 políticas de escritura con
`owner`/`admin`, mientras `gp_sede_miembros` deja escribir a `editor`. Si un
editor debe gestionar áreas, hoy la base lo bloquea. No se cambió: es una
decisión de permisos, no una regla de tablas.

## 4. Corrección aplicada

Migración: `supabase/migrations/20261212100000_gp_areas_y_sede_miembros_reglas_tablas.sql`

- FK `gp_areas_empresa_id_fkey`: `empresa_id` → `public.tenants(id)`,
  `on delete cascade`.
- Trigger `trg_gp_areas_updated_at` y `trg_gp_sede_miembros_updated_at`, con la
  función estándar `public.gp_set_updated_at()`.
- `COMMENT ON TABLE` en `gp_areas`, `gp_sede_miembros` y `gp_tipos_avance_c`.

Antes de la FK se comprobó que no hubiera áreas huérfanas: la consulta devolvió
0 filas.

## 5. Verificación

**[EJECUTADO Y VALIDADO 2026-12-12]** — el responsable ejecutó la migración
(`Success. No rows returned`) y devolvió esta consulta con `1`, `1`, `1`, `true`,
`true`, `true`. Los tres cambios están vivos en la base.

Consulta de verificación (todo debe salir `1` o `true`):

```sql
select
  (select count(*) from pg_constraint
     where conname = 'gp_areas_empresa_id_fkey')                        as fk_areas,
  (select count(*) from pg_trigger
     where tgname = 'trg_gp_areas_updated_at' and not tgisinternal)      as trg_areas,
  (select count(*) from pg_trigger
     where tgname = 'trg_gp_sede_miembros_updated_at' and not tgisinternal) as trg_miembros,
  (select obj_description('public.gp_areas'::regclass) is not null)      as glosario_areas,
  (select obj_description('public.gp_sede_miembros'::regclass) is not null) as glosario_miembros,
  (select obj_description('public.gp_tipos_avance_c'::regclass) is not null) as glosario_avance;
```

Resultado obtenido el 2026-12-12:

```
fk_areas = 1 · trg_areas = 1 · trg_miembros = 1
glosario_areas = true · glosario_miembros = true · glosario_avance = true
```

Con esto, las 49 tablas `gp_*` cumplen las reglas de creación auditadas.

## 6. Regla para las próximas tablas

Al crear una tabla `gp_*`, el mismo SQL debe incluir: `COMMENT ON TABLE` con
glosario, FK a `tenants` si tiene `empresa_id`, RLS con sus políticas y el
trigger `updated_at` si la tabla tiene `updated_at`. Volver a ejecutar el bucle de
`20261122000000` no basta: hay que crear el trigger nombrado en el SQL de la
tabla.
