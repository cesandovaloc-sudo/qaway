# 2. Plan de Acción — `campaigns` → `crm_campaigns`

**Fecha:** 2026-12-02  
**Estado:** Planificado, pendiente de aprobación ("aplica") para ejecutar.

## Objetivo

Namespacar la tabla de campañas del CRM como `crm_campaigns` para evitar
colisiones con otros módulos del hub y dejar explícito su ownership.

## Pasos (orden estricto)

### Paso 1 — Migración SQL nueva (sin ejecutar aún)

Crear `supabase/migrations/YYYYMMDDHHMMSS_rename_campaigns_to_crm_campaigns.sql`
con:

1. `alter table public.campaigns rename to crm_campaigns;`
2. Renombrar índice: `alter index idx_campaigns_tenant rename to idx_crm_campaigns_tenant;`
3. Renombrar política RLS:
   `alter policy campaigns_all_policy on public.crm_campaigns rename to crm_campaigns_all_policy;`
4. (Opcional, recomendado) Agregar comentario de tabla:
   `comment on table public.crm_campaigns is 'Campañas del CRM (namespaced).';`

La migración debe ser idempotente-friendly (usar `if exists` donde aplique) y
no borrar datos.

### Paso 2 — Actualizar consumidor frontend

En `src/pages/5-qaway-hub/1-qawayLab-CRM/adapters/crmAdapter.js`:

- L184: `supabase.from('campaigns')` → `supabase.from('crm_campaigns')`

Ningún otro archivo referencia la tabla.

### Paso 3 — Validación

- `npm run typecheck` (sin build).
- `grep -rn "from('campaigns')"` en `src/` debe quedar vacío.
- Verificar en BD (manual, por el dueño) que `crm_campaigns` existe y `campaigns`
  ya no existe, y que los datos se preservaron.

### Paso 4 — Registro de cierre

Marcar este plan como **[EJECUTADO Y VALIDADO]** en
`3-Cambios_y_validacion.md` con fecha y resultado, y mover la migración SQL
final a `supabase/migrations/` (ya en Paso 1).

## Riesgos y mitigaciones

- **Datos en producción:** el `rename` preserva filas; no es destructivo.
  Mitigación: ejecutar primero en entorno de prueba si existe.
- **RLS/policies:** renombrar la política evita dejar nombres huérfanos.
- **Cache del cliente:** el frontend no cachea el nombre de tabla; solo el
  adapter cambia.

## No incluido (fuera de alcance)

- No se toca `leads`, `tenants`, `users`.
- No se modifican otras apps del hub.
- No se ejecuta `build` ni se regenera `dist`.