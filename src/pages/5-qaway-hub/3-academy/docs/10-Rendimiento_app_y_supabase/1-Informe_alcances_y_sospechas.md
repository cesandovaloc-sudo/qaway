# Informe de alcances — Rendimiento de Academy app y sospechas sobre Supabase

**Fecha:** 2026-12-15
**Rama:** `main-web`
**Alcance:** carga de `/academy/app/*` (Academy dentro del Hub) y revisión de la capa de datos de Academy contra Supabase Central.
**Destinatario:** agente que está revisando Supabase. Este documento le entrega hechos verificados en código, mediciones hechas y sospechas **fundamentadas pero no confirmadas** contra la base de datos.

> **Límite importante:** no ejecuté SQL, no inspeccioné políticas RLS ni datos reales en Supabase. Todo lo que aparece en la sección 4 es una sospecha en código que debe verificarse en Supabase; no es un diagnóstico confirmado. No se ejecutó `npm run build` ni se regeneró `dist/`.

---

## 1. Qué se corrigió en esta ronda (cambios sin commit)

| Archivo | Cambio | Motivo |
|---|---|---|
| `index.html` (script de Meta Pixel en `<head>`) | Al inicio del IIFE: `if (window.location.pathname.indexOf('/academy/app') === 0) return;` | La app interna no debe cargar ni el script de Meta Pixel (~263 KB y ~447 ms medidos). `/academy` web y el resto del sitio siguen igual. |
| `src/lib/analytics/metaPixel.js` | Nueva función `isAcademyApp()` y guarda `if (isAcademyApp()) return` en `emit()` | Evita que `pageview()` y `trackStandard()` del tracker global emitan eventos en `/academy/app`. |
| `public/assets/pages/4-academy/banner-mis-cursos.webp` (nuevo, 21 732 B, 1376×768, sharp q78) | Reemplaza a `banner-mis-cursos.jpg` (476 KB), que fue borrado | Era la única imagen pesada de la app. Se sirve en 6 pantallas. |
| 6 páginas de Academy, referencia `.jpg` → `.webp` | `pages/teacher/Courses.tsx`, `pages/student/Resources.tsx`, `pages/student/Panel.tsx`, `pages/student/MyCourses.tsx`, `pages/student/LearningPaths.tsx`, `pages/public/Courses.tsx` | Mismo banner, ruta nueva. |

Validación de esta ronda: `npm run typecheck` en verde (exit 0) y búsqueda de `banner-mis-cursos.jpg` en `src/` = 0 coincidencias.

**No son míos (otros agentes en el árbol):** `AcademyRoutes.tsx`, `lib/routes.ts`, `pages/admin/TeacherDetail.tsx`, `pages/admin/TeacherPerformance.tsx`, `shared/shell/useUnifiedAcademyShell.tsx`, `pages/admin/Users.tsx` (sin trackear).

---

## 2. Medición que respalda el diagnóstico

Medición previa de esta sesión con `vite preview` + Puppeteer, **sin sesión**, en `/academy` y `/academy/app/cursos`:

| Dato medido | Valor |
|---|---|
| `/academy` (web pública) | 82 peticiones, 1,65 MB, ~2011 ms a `networkidle2` |
| Meta Pixel | ~263 KB y ~447 ms |
| Google Fonts (2 CSS, ya no bloqueante) | ~350 ms |
| `preview-academy.png` | 707 KB (web pública, no entra a la app) |
| `banner-mis-cursos.jpg` | 476 KB → ahora WebP 21,7 KB |
| `dist/index.html` (build anterior) | precarga ~30 archivos (~1,03 MB) |
| `/academy/app/cursos` | más de 30 chunks JS por el barril `lib/services/index.ts` |

Límites de la medición: no se midió la app **con sesión autenticada** (panel, mis cursos, docente, admin). Esa parte se revisó solo en código. Los números son del build existente en `dist/` (no regenerado), así que los cambios de esta ronda aún no están reflejados en producción.

---

## 3. Causas estructurales pendientes de aprobación ("aplica")

Según las reglas de rendimiento de `AGENTS.md`, esto requiere aprobación antes de editar:

1. **Academy app: cadenas y consultas repetidas en la entrada autenticada.**
   - `contexts/AuthContext.tsx` pide en paralelo `acad_profiles`, `core_users` y `core_tenant_memberships` (bien), pero `contexts/TenantContext.tsx` vuelve a pedir `core_users` y `core_tenant_memberships` (mitigado porque `coreAccessCache.ts` usa `consultaCacheada` con TTL 15 s; se puede reutilizar una sola resolución por flujo).
   - `pages/student/Panel.tsx` lanza dos `useData`: el bloque principal (inscripciones, progreso, certificados y cursos publicados para staff) y, aparte, otro `getCourses({ status: 'published' })` en la línea 249. `getCourses` tiene caché en memoria de 5 min, pero **no deduplica peticiones en vuelo**; para staff se pueden disparar dos consultas idénticas al montar.
   - `layouts/StudentLayout.tsx` pide `getEnrollments` y `getCoursesProgressBatch`; `Panel.tsx` pide `getEnrollments` (compartida por `queryCache` con TTL 60 s, misma clave de tenant) y `getStudentProgressOverview` (consulta distinta que trae lecciones y progreso de todos los cursos). Hay solapamiento de datos entre la vista y el layout.
2. **Barril `src/lib/services/index.ts`.** Reexporta 16 servicios; cualquier página que importe de `@/lib/services` arrastra todos los servicios y sus dependencias. Solución: importar directo del archivo del servicio (`@/lib/services/courses`, etc.).
3. **Google Fonts global.** Ya es no bloqueante (`media="print" onload`), se dejó sin cambios. Queda como decisión de producto si la app debe usar fuente local.

---

## 4. Sospechas sobre Supabase (fundamentadas en código, sin confirmar)

Para cada punto: qué dice el código, por qué es sospecha y qué conviene revisar en Supabase.

### S-01 · Aislamiento de `acad_enrollments` depende solo de RLS
- **Código:** `src/lib/services/enrollments.ts:10-28`. `getEnrollments` consulta por `student_id` **sin** filtro `tenant_id`; el filtro por tenant se hace en JavaScript después (`item.tenant_id === tenantId`).
- **Sospecha:** si un usuario pertenece a más de una empresa o tiene inscripciones legadas con otro `tenant_id`, las filas de otros tenants viajan al cliente y solo se ocultan después. La protección real es la política RLS.
- **Revisar:** política RLS de `SELECT` en `acad_enrollments` para el rol `authenticated` en el contexto de estudiante; confirmar que impide leer inscripciones de otro tenant. Conviene además mover el filtro a la consulta (`.eq('tenant_id', tenantId)`).

### S-02 · Escrituras por ID sin filtro de tenant
- **Código:** `src/lib/services/courses.ts`: `deleteCourse` (`update({ status: 'archived' }).eq('id', id)`), `updateModule`, `deleteModule`, `updateLesson`, `deleteLesson` filtran solo por `id`. `tasks.ts:137` borra tareas por `id`. `resources.ts:266,303` borra por ruta de Storage. (`certificates.ts:31` sí envía `tenant_id` al insertar.)
- **Sospecha:** `acad_modules` y `acad_lessons` no tienen `tenant_id` (su tenant se deriva del curso). Si una policy de escritura es amplia, un docente podría tocar módulos/lecciones de un curso de otra empresa conociendo el ID.
- **Revisar:** RLS de escritura en `acad_modules`, `acad_lessons`, `acad_tasks`, `acad_submissions`, `acad_resources`; confirmar que exige pertenencia del curso padre al tenant del usuario.

### S-03 · Filtro `tenant_id IS NULL` usado como "catálogo global"
- **Código:** 19 sitios en `src/pages/5-qaway-hub/3-academy/src`, por ejemplo `courses.ts:41,210`, `categories.ts:24,47`, `enrollments.ts:66`, `teacher/Courses.tsx:93`, `teacher/Students.tsx:120`, `teacher/Dashboard.tsx:156`, `teacher/TaskReview.tsx:89`, `teacher/Content.tsx:134`, `admin/TeacherDetail.tsx:377,502,512`, `admin/TeacherPerformance.tsx:117,121,149,279,284`, `admin/Users.tsx:103`.
- **Sospecha:** cuando el tenant no se resuelve (usuario sin membresía activa, admin de plataforma sin tenant seleccionado, o fallo de red), la app cae a datos globales (`tenant_id IS NULL`). Si quedan filas legadas con `tenant_id NULL` mezclando empresas, esas filas aparecen como "globales" y son visibles para todos.
- **Revisar:** cuántas filas hay con `tenant_id IS NULL` en `acad_courses`, `acad_enrollments`, `acad_certificates`, `acad_categories`, `acad_progress`; confirmar si deben migrarse a su tenant o mantenerse globales. Verificar si la policy de `SELECT` de `acad_courses` público solo permite `tenant_id IS NULL` y publicados.

### S-04 · `acad_profiles` con auto-upsert desde el navegador y `role` en el payload
- **Código:** `contexts/AuthContext.tsx:141-170`. Si no existe perfil, el cliente hace `upsert` en `acad_profiles` enviando `role: derivedRole` (derivado de `core_users`/`core_tenant_memberships` en el cliente).
- **Sospecha:** el rol final depende de lo que el navegador envía. Si RLS/trigger no ignoran `role` en un upsert propio, un usuario podría intentar escribir otro rol. El doc `8-Auditoria-cumplimiento-seguridad.md` dice que se endureció; hay que confirmarlo vivo.
- **Revisar:** policy `INSERT/UPDATE` de `acad_profiles` (solo `id = auth.uid()`), triggers que fijan `role`, y si el upsert de cliente puede modificar `role` o solo un RPC/trigger debe hacerlo.

### S-05 · Tres fuentes de verdad para perfil/avatar
- **Código:** `pages/student/Settings.tsx:352-369` actualiza `auth.users.user_metadata.avatar_url`, `core_users.avatar_url` y `acad_profiles.avatar_url` en paralelo. `AuthContext.tsx` lee `acad_profiles` y `core_users` y prioriza `core_users` en email/nombre/avatar; el rol de Hub (`admin/editor/support`) se mapea a rol Academy (`admin/teacher/support`) en el cliente.
- **Sospecha:** datos desincronizados o con reglas distintas entre `core_users`, `core_tenant_memberships`, `user_app_roles` y `acad_profiles`; por ejemplo, un cambio de rol en el Hub que no se refleje en `acad_profiles` hasta el siguiente login, o una foto que quede vieja en una de las tablas si una de las 3 escrituras falla.
- **Revisar:** si existe fuente única/trigger que sincronice `core_users` ↔ `acad_profiles`; política de escritura de `core_users` para un usuario no admin; y roles actuales en miembros de Academia.

### S-06 · Bucket `avatars`: ruta con prefijo repetido y posibles huérfanos
- **Código:** `pages/student/Settings.tsx:337-341` sube a bucket `avatars` con path `avatars/${userId}.webp`; la eliminación (`Settings.tsx:409`) borra `avatars/${user.id}.webp` (coincide). `HubPanelPage.jsx:2480` borra en el mismo bucket `avatars/${selfId}.webp`.
- **Sospecha:** rutas `avatars/avatars/<id>.webp` también podrían existir de versiones anteriores; además `remove()` no se comprueba por error (no se valida que borre). Y el bucket es compartido con el Hub y Gestor de Proyectos.
- **Revisar:** listado de objetos en el bucket `avatars` y comparar con usuarios reales; confirmar policies de Storage (subida solo a carpeta propia, lectura pública legítima) y objetos huérfanos.

### S-07 · Bucket `acad_resources` pendiente y recursos con `remove` silencioso
- **Código:** `lib/services/resources.ts:266,303` borra archivos de `acad_resources`. El índice del módulo (`0-INDICE-Y-BITACORA.md`, cierre 2026-12-14) registra como pendiente **crear el bucket `acad_resources`** en Supabase Central.
- **Sospecha:** si el bucket o sus policies no existen/están incompletas, la subida/lectura de recursos falla o el borrado no elimina nada (huérfanos en Storage).
- **Revisar:** existencia y policies de los buckets `acad_resources`, `acad_covers` y `resources`; si hay filas de `acad_resources` sin archivo o archivos sin fila.

### S-08 · Consultas de progreso/recursos sin filtro de tenant en la consulta
- **Código:**
  - `lib/services/lessons.ts:237-270` (`getStudentProgressOverview`): trae **todas** las lecciones publicadas (de todos los cursos y tenants) y **todo** `acad_progress` del estudiante (solo `.eq('student_id', studentId)`).
  - `lib/services/lessons.ts:191-235` (`getCoursesProgressBatch`): `acad_progress` solo por `student_id`, sin tenant.
  - `lib/services/resources.ts:29-60` (`getStudentResources`): clave de caché `resources:student:${studentId}` **sin tenant** y consultas de inscripciones/recursos sin filtro `tenant_id`.
- **Sospecha:** (a) si un estudiante tiene cursos en dos empresas, el panel/recursos puede mezclar progreso y recursos de ambas; (b) volumen: traer todas las lecciones publicadas de todos los tenants crece con la plataforma y depende de RLS para no filtrar datos ajenos.
- **Revisar:** RLS de `SELECT` en `acad_lessons`, `acad_progress`, `acad_resources` para `authenticated`; si un mismo usuario puede tener matrículas en dos tenants; e índices en `acad_progress(student_id)` y `acad_lessons(module_id, status)`.

### S-09 · Tablas no-Academy consultadas por código de Academy (`products`, `orders`, `order_items`, `acad_payments`)
- **Código:** `lib/services/payments.ts:59-97` (`products` con `select('*')`), `123-174` (`orders`, `order_items`), `225-328` (`acad_payments`). Según la bitácora 2026-12-13, Academy ya no muestra compras y las delega al carrito central (`qaway-cart-v1`), pero el servicio sigue en el repo y se reexporta por el barril.
- **Sospecha:** puede ser código muerto que igual se empaqueta; además `select('*')` en `products`/`orders`/`acad_payments` expone más columnas de las necesarias y las policies de esas tablas pueden no estar alineadas con el modelo actual.
- **Revisar:** si `payments.ts` tiene consumidores reales; policies RLS de `products`, `orders`, `order_items`, `acad_payments`; y si `acad_payments` sigue vigente tras delegar al carrito.

### S-10 · Embeddings `instructor:instructor_id (...)` en el catálogo público
- **Código:** `lib/services/courses.ts` (`getFeaturedCourses`, `getNewCourses`, `getTopRatedCourses`, `getCourseBySlug`) y `enrollments.ts` embeben `instructor:instructor_id (id, full_name)`; el catálogo público (`/academy/cursos`) se consulta sin sesión (`tenant_id IS NULL`).
- **Sospecha:** el embed necesita FK válida y permiso de `SELECT` sobre la tabla referenciada (probablemente `acad_profiles` o `core_users`). Si la RLS de esa tabla no deja leer al rol `anon`, el instructor llega vacío; si la FK apunta a una tabla distinta de la que se cree, PostgREST falla la consulta completa.
- **Revisar:** FK real de `acad_courses.instructor_id`, policy `SELECT` para `anon`/`authenticated` y si los cursos publicados tienen `instructor_id` válido y con fila existente.

### S-11 · `getCourses` traga el error y devuelve caché vieja
- **Código:** `lib/services/courses.ts:53-56`: si hay error y existe `_cachedCourses`, devuelve la caché anterior sin avisar.
- **Sospecha:** puede ocultar fallos intermitentes de Supabase (RLS, timeout, PostgREST) y hacer parecer que la app "funciona con datos viejos".
- **Revisar:** logs de errores 4xx/5xx de PostgREST para `/rest/v1/acad_courses` en los últimos días.

### S-12 · Datos legados y columnas inexistentes ya documentadas
- **Código/documentación:** `docs/3-Auditoria_rendimiento_video_y_reglas/3-Fase0-linea-base-y-shell.md` registra que `acad_lessons` **no tiene** `type` ni `description` y que V2 los trata como opcionales. La ruta de quiz en V2 queda inactiva hasta que exista campo o se derive de `acad_quizzes`.
- **Revisar:** si se decide agregar columnas o derivar el quiz desde `acad_quizzes`; y si quedan filas de prueba (cursos/certificados/progreso de testing) tras la limpieza, porque varias consultas ya no las excluyen.

---

## 5. Qué NO se tocó / qué queda fuera de este informe

- No se modificó ninguna consulta a Supabase todavía; los puntos de la sección 3 esperan "aplica".
- No se tocaron estilos, diseño ni rutas.
- No se ejecutó `npm run build` ni se regeneró `dist/`.
- No se inspeccionó `supabase/migrations/` ni la base viva: eso le corresponde al agente de Supabase.
- Los cambios de otros agentes presentes en el árbol (`TeacherDetail.tsx`, `TeacherPerformance.tsx`, `Users.tsx`, `useUnifiedAcademyShell.tsx`, `AcademyRoutes.tsx`, `lib/routes.ts`) no fueron revisados ni revertidos.

## 6. Checklist sugerido para el agente de Supabase

1. Confirmar RLS de lectura/escritura en: `acad_profiles`, `acad_courses`, `acad_modules`, `acad_lessons`, `acad_enrollments`, `acad_progress`, `acad_certificates`, `acad_resources`, `acad_tasks`, `acad_submissions`, `acad_categories`, `acad_role_permissions`.
2. Confirmar RLS y policies de Storage en `avatars`, `acad_covers`, `acad_resources`, `resources`; listar huérfanos.
3. Contar filas con `tenant_id IS NULL` en tablas `acad_*` y confirmar si son globales legítimas o legado a migrar.
4. Verificar que el upsert de `acad_profiles` no permita cambiar `role` desde el cliente.
5. Verificar FK y policy del embed `instructor_id`.
6. Revisar el estado de `acad_payments`, `products`, `orders`, `order_items` y si `payments.ts` sigue en uso.
7. Revisar logs de PostgREST para errores de `acad_courses`, `acad_enrollments`, `acad_progress` y RPCs `acad_update_lesson_progress`, `acad_resolve_course_access`, `acad_enroll_after_payment`, `acad_admin_enroll_student`, `acad_verify_certificate`, `check_user_course_access`.
