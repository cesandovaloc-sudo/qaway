# 1. Diagnóstico — Storage acad_covers, acad_resources, products

**Fecha:** 2026-12-17
**Alcance:** Seguridad BD (transversal).

## Hallazgos

- `acad_covers_auth_insert/update`: solo `bucket_id = 'acad_covers'` → cualquier autenticado puede subir/borrar en cualquier ruta.
- `acad_resources_auth_select`: solo `bucket_id` → cualquier autenticado (incl. anon vía policy sin rol) puede leer cualquier archivo.
- `acad_resources_auth_insert`: valida membership (admin/editor) pero sin scoping por curso/tenant.
- `products_authenticated_insert`: solo `bucket_id` + `auth.role()='authenticated'` → cualquier autenticado puede subir.

## Patrones de ruta reales

- covers: `<tenant_id o 'global'>/<timestamp>-<rand>.webp` (CourseNew.tsx).
- resources: `<courseId>/<lessonId>/<timestamp>-<name>.<ext>` (resources.ts).
- products: sin uso detectado en src (bucket efectivamente sin uso).

## Por qué no se detectó antes

- Pruebas solo con usuarios legítimos; hueco se activa con cliente malicioso.
- Policies PERMISSIVE (OR); basta una permisiva.
