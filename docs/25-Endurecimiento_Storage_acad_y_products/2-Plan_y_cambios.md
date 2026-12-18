# 2. Plan y cambios — Storage acad_covers, acad_resources, products

**Fecha:** 2026-12-17
**Estado:** [EJECUTADO Y VALIDADO — 2026-12-17]

## Cambios (migración `20261217190000_storage_other_policies_hardening.sql`)

- `acad_covers_auth_insert`: platform admin OR (tenant admin AND foldername[1]=tenant_id).
- `acad_covers_auth_update`: platform admin OR (tenant admin AND foldername[1]=tenant_id) OR owner.
- `acad_resources_auth_select`: platform admin OR (membership activa cuyo tenant posee el curso identificado por foldername[1]).
- `acad_resources_auth_insert`: platform admin OR (membership activa admin/editor cuyo tenant posee el curso identificado por foldername[1]).
- `products_authenticated_insert`: platform admin OR tenant admin.

## Validación

- Policies recreadas (confirmado por consulta a pg_policies).
- Migración ejecutada sin error.

## Pendiente

- Pruebas reales con usuario autenticado (RLS) pendientes por falta de credenciales.
