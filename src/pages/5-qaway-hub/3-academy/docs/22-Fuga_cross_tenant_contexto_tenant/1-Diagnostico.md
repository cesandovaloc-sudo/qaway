# 1 · Diagnóstico — fuga cross-tenant por contexto de tenant

**Fecha:** 2026-12-18
**Alcance:** app específica `src/pages/5-qaway-hub/3-academy/`. Sin DDL ni cambios de esquema.

## 1. Síntoma

En el panel docente/admin de cursos, tras recargar la página, un tenant ve cursos que no le pertenecen (incluidos cursos globales de Qaway Lab con `tenant_id IS NULL`). Al cargar por primera vez el filtro correcto se aplicaba; el error aparecía por carrera de respuestas.

## 2. Evidencia verificada

### 2.1 Base de datos (Supabase Central `qrusdsqgygfolxfrafyd`)
- Política RLS `acad_courses_auth_read` permite a `authenticated` leer filas con `status='published' AND tenant_id IS NULL`.
- Existen cursos globales publicados (tenant_id NULL) de Qaway Lab.
- Usuario Joshua Sandoval: `is_platform_admin=false`, única membresía activa admin de Prueba 01 (`cca43242-3158-43ae-bfea-27d785d1c32f`).
- Por tanto, si una consulta se ejecuta sin scope de tenant, RLS devuelve los globales.

### 2.2 Código (3 puntos de origen del filtro)
1. `src/hooks/useData.ts`: sin cancelación ni opción `enabled`. Una respuesta tardía de una consulta vieja pisa la respuesta nueva.
2. `src/layouts/AdminLayout.tsx`: solo esperaba `useAuth().loading`, no `useTenant().loading`. Los hijos se montaban con `tenantId=null` y consultaban globales.
3. `src/pages/teacher/Courses.tsx`: `loadTeacherCourses` hacía `tenantId ? eq : is('tenant_id', null)`. Sin tenant resuelto, caía en globales.

## 3. Nombre del error

Cross-tenant data leakage por tenant-context resolution race (carrera de resolución de contexto de tenant). Fuente: OWASP Multi-Tenant Security Cheat Sheet (aislamiento por tenant, fail-closed por defecto).

## 4. Decisión de negocio (catálogo público/estudiante)

En el catálogo público/estudiante de un tenant solo se muestran los cursos de ese tenant. Los cursos globales (tenant_id NULL) son de Qaway Lab y no se mezclan con el catálogo de un tenant. Un tenant puede publicar sus cursos en su propia web sin consumir la web de Qaway. Esta decisión ya está reflejada en `getCourses` (eq tenant_id cuando hay tenant).

## 5. Nivel de impacto

- App específica: `src/pages/5-qaway-hub/3-academy/`.
- BD compartida: sin cambios. No se creó ni ejecutó migración.
- CSS: sin cambios.