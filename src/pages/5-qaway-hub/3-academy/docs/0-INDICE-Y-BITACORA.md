# 0. Índice y Bitácora — Qaway Academy (`3-academy`)

**Ubicación oficial:** `src/pages/5-qaway-hub/3-academy/`  
**Marco de referencia:** `docs/13-Estandar_creacion_apps_hub/` y `src/pages/5-qaway-hub/4-gestor_proyectos/`

---

## Carpetas correlativas

1. `0-Historico/` — Documentación previa migrada desde `_docs/` (eliminada `_docs/` para cumplir la regla de una sola carpeta `docs/`).
2. `1-Estandarizacion_css_y_ubicacion/` — Auditoría de ubicación, migración documental y adopción de tokens CSS scoped de Gestor de Proyectos (`--font-sans`, paleta Slate/Blue, escala universal y `.academy-app-root`).
3. `2-Rediseno_Panel_y_Certificaciones/` — Rediseño de `Inicio` (`Panel.tsx`), sincronización de perfil/avatar con Gestor de Proyectos (`AuthContext.tsx` + `UserMenu.tsx`), rediseño + fix de ruta en `Certificaciones` (`Certificates.tsx`), rediseño de `Recursos` (`Resources.tsx`) y `CourseHub.tsx`, vista experimental `LessonV2.tsx`, y registro de **deuda técnica temporal** (progreso y certificados de prueba en Supabase + elementos hardcodeados en `Inicio`, `Rutas` y `Certificaciones`).
4. `3-Auditoria_rendimiento_video_y_reglas/` — **Auditoría ejecutada (fases 0–3 cerradas, typecheck en verde).** Revisión estructural completa de Academy, no solo del reproductor: reglas del Hub, ciclo de vida React/YouTube, contratos Supabase, capa de datos y seguridad. Documentos:
   - `1-Diagnostico.md` — causa raíz del spinner, verificada en Chrome: YouTube sí reemplaza el `<div>` de React, pero `destroy()` lo restaura; V1 funciona porque mantiene el contenedor montado y destruye el player en el cleanup. V2 reintroduce el fallo al esperar `getCourseProgress` antes de `setLoading(false)` y al desmontar el reproductor con los early returns de vista previa y quiz. Incluye el desajuste del RPC de progreso, consultas sin caché ni paralelismo, hallazgos de seguridad (`check_user_course_access`), índices ausentes y violaciones de reglas del Hub.
   - `2-Plan_de_accion.md` — plan por fases (0 línea base · 1 reproductor y progreso P0 · 2 datos y caché P1/P2 · 3 reglas del Hub y seguridad P3 · 4 validación), con criterios de aceptación, riesgos y decisiones.
   - `3-Fase0-linea-base-y-shell.md` — shell standalone (`App.tsx`, `AcademyProviders`, `AcademyRoutes`), `useAuthGuard` como unión discriminada y entrada del Hub corregida.
   - `4-Fase1-ciclo-de-vida-video-v2.md` — `youtubeApi.ts` con loader único, `progressV2.ts` con el RPC real, `useVideoProgressV2.ts` con contenedor estable y flush por pausa/oculto/desmontaje, `LessonV2` con error visible y **Reintentar**. V1 intacto.
   - `5-Fase2-datos-y-cache.md` — `queryCache.ts` con dedupe/TTL/invalidación, consultas en paralelo (`Panel`, `Certificates`, `LessonV2`), `getCourseStudentResources`, acceso sin DDL y borradores SQL en `sql/`.
   - `6-Fase3-reglas-hub-seguridad.md` — eliminación de los 2 `<iframe>`, comercio sin URL/anon key hardcodeadas ni `fetch` directo, cliente Supabase con fallo explícito, `mask-image-left` definido, `certUrl` retirado de LinkedIn y deuda de `localStorage`/verificación pública documentada.
   - `7-Cierre-deuda-tecnica.md` — **deuda cerrada:** migraciones aplicadas en Supabase Central (índices, endurecimiento de `check_user_course_access`, RPC `acad_resolve_course_access`, tablas de notas/rutas con RLS y verificación pública de certificados), notas y rutas migradas desde `localStorage`, `transcript` con el cliente unificado, `showEnrollments` eliminado y `certUrl` restaurado. El carrito central de QawayLab se confirma como integración existente (`qaway-cart-v1`).
   - `8-Auditoria-cumplimiento-seguridad.md` — **auditoría de seguridad de tablas (2026-12-08):** cruce de Academy contra las reglas R-01…R-12. Corrige auto-ascenso de rol, bypass de inscripción, `USING (true)` en material, escritura directa de progreso/pagos y falta de idempotencia/`updated_at` con la migración `acad_security_hardening_phase3`. Incluye tres pruebas negativas ejecutadas y la deuda consciente que queda.
   - **Estado:** fases 0–3 cerradas, deuda técnica cerrada y seguridad de tablas endurecida. `npm run typecheck` verde en cada cierre. No se ejecutó `npm run build`. `docs/` de la app sigue ignorado por git (la adenda global sí se registra en `docs/13`). V1 (`Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts`) permanece intacto.
5. `4-Incorporar_features/` — **Planificación documentada (sin cambios de código aún).** Consolidación de `1-PresentacionesLive.txt` y `2-Feature.txt` frente al estado real del repositorio:
   - `1-Diagnostico.md` — inventario real de lo ya implementado (`CourseEdit`, `CourseManage`, `QuizEditor`, `ResourcePreview` sin `<iframe>`, `LessonV2`, `@tiptap/react`, `docx`, `recharts`, `jspdf`) vs. brechas para presentaciones (Canva → PDF/PPTX), clases en vivo (Google Meet + grabación OBS/YouTube), editor unificado y asistente IA offline de producción (0 tokens para el alumno).
   - `2-Plan_de_accion.md` — roadmap en 4 fases (`PresentacionesLive` → Creador unificado → Asistente IA de producción → Exportables bajo demanda), manteniendo V1 intacto y cumpliendo las reglas del Hub.
6. `5-Unificacion_modulos_y_permisos/` — **Fases 0–4 ejecutadas (typecheck en verde).**
   - `1-Diagnostico.md` — inventario real ruta por ruta y tabla por tabla (`student/`, `teacher/`, `admin/`), detección de edición de cursos partida (`CourseEdit` vs `CourseManage`), desconexión actual de `acad_role_permissions` (`getPermissionsForRole` sin consumidores en UI), comparativa estructural con `gpPermisosService.ts` de Gestor de Proyectos y bug de breadcrumb en `AcademyShell.tsx`.
   - `2-Plan_de_accion.md` — handoff completo con el estado ya aplicado y plan en 4 fases.
   - `3-Cambios_y_validacion.md` — **cierre de ejecución:** Fase 0 (breadcrumb), Fase 1 (hook `useAcademyPermissions` con caché y fail-closed), Fase 2 (pestañas en `CourseEdit`), Fase 3 (sección Administración en `Settings`), Fase 4 (sidebar gobernado por permisos). Invariantes respetados (V1 intacto, RLS no debilitado, rutas compatibles). Validación: `npm run typecheck` y `tsc -p 3-academy/tsconfig.json` en verde; no se ejecutó `npm run build`.
7. `6-Modo_multi_tenant_empresa/` — **Diagnóstico y Plan de Acción para modo multi-tenant (empresa) y puesta a punto operativa.**
   - `1-Diagnostico.md` — verificación real de `20261206111000_unify_academy_acad_schema.sql` (`acad_courses` y `acad_enrollments` ya tienen `tenant_id`, falta en `acad_payments`/`acad_certificates`, falta filtro `tenant_id IS NULL` en catálogo `anon`, y `3-academy/src/` tiene 0 referencias a `tenant_id`), más brechas de Zod (R-11) y limpieza de datos temporales.
    - `2-Plan_de_accion.md` — plan en 3 fases (Fase 1 SQL/RLS multi-tenant + sync `user_app_roles` → Fase 2 `TenantContext` + conexión de `PlatformAdminTopControls` y servicios con `queryCache` → Fase 3 validaciones Zod R-11 + limpieza de datos de prueba).
     - `3-Cambios_y_validacion.md` — **Fase 1 aplicada y validada:** columnas tenant, helpers seguros, RLS global/empresa, derivación tenant en pagos/matrículas, `TenantContext`, evento de cambio, catálogo público aislado, schemas Zod y limpieza de datos temporales. Typecheck raíz y Academy en verde.
     - `4-Barrido_rutas_y_brechas.md` — barrido de rutas públicas, estudiante, docente y administración.
     - `5-Arquitectura_global_vs_academy_verificada.md` — **verificación 2026-12-13:** cruce exacto entre tablas globales del Hub (`tenants`, `tenant_memberships`, `user_app_roles`, `tenant_app_subscriptions`, `invite-user`) y tablas `acad_*`, más brechas reales en `Teachers.tsx`, `Students.tsx`, `Courses.tsx` y asignación manual de alumnos.
8. `7-Ruta_estudiante_end_to_end/` — **Auditoría iniciada de la ruta completa del estudiante**, desde login/catálogo hasta progreso, finalización, certificado y verificación pública.
   - `1-Diagnostico.md` — mapa documentado de rutas, layouts, botones/CTAs, servicios, RPCs, recursos, progreso y certificados; registra las deudas que deben probarse y cerrarse.
   - `2-Plan_de_accion.md` — plan de ejecución por fases: entrada/tenant, inscripción/pagos, lecciones/progreso, recursos/configuración, certificación y validación negativa multi-tenant.
   - `3-Cambios_y_validacion.md` — **Fase 1 aplicada:** `StudentLayout` espera sesión y tenant antes de montar el área autenticada; `Panel` y `MyCourses` reaccionan al tenant activo. Typechecks y `git diff --check` en verde.
   - `4-Cambios_y_validacion_fase_2.md` — **Fase 2 aplicada:** agregaciones del catálogo con scope global/tenant y eliminación de `student_id` del metadata del carrito comercial.
   - `5-Checklist_pre_test_operativo.md` — checklist página por página y por dominio funcional para dejar configuración, CTAs, lecciones, progreso, checkout, certificados y aislamiento multi-tenant listos antes del test E2E.
    - **Decisión de producto:** el reproductor final será V2 (`LessonV2.tsx`). V1 (`Lesson.tsx`) queda como deuda temporal y será eliminado junto con su ruta cuando V2 termine la validación; no se crearán nuevas dependencias sobre V1.
9. `8-Rediseno_paneles_docencia_y_gestion/` — **Fases 1–7 completadas y validadas en typecheck (`Docencia` completa + `Resumen` y `Gestión de Cursos` Admin).** Rediseño progresivo usando como base los módulos aprobados de `APRENDIZAJE` y las referencias de `0-IMÁGENES DISEÑO/`.
   - `1-Diagnostico.md` — inventario vertical completo + mapeo de las 8 imágenes de `0-IMÁGENES DISEÑO/` contra código y tablas reales.
   - `2-Plan_de_accion.md` — plan por fases (Fases 1–5 en `teacher/`, Fases 6–7 en `admin/`) con reglas CSS, `useTenant()` y criterios de validación.
   - `3-Cambios_y_validacion.md` — cierre de Fases 1–7 (`teacher/` y `admin/`) con `typecheck` y `git diff --check` en verde.
10. `9-Validacion_E2E_Playwright_y_Tenant/` — **Plan E2E listo (esperando `"aplica"` y datos de acceso para ejecutar en navegador real).**
11. `10-Rendimiento_app_y_supabase/` a `16-Arquitectura_staff_members_y_permisos/` — carpetas correlativas documentadas en la bitácora inferior (secciones 11 a 16).
12. `17-Tareas_adjuntos_docente/` — **Mejora puntual ejecutada, sin cambios de diseño.** Adjuntos y edición de tareas en el panel docente bajo `qaway-app-bootstrap` (modo visual A) + `qaway-validation-gate` + `security-audit` guiado.
    - `1-Diagnostico.md` — editor solo creaba/eliminaba, `acad_tasks` sin columnas de adjunto, bucket `acad_resources` ya con políticas de prefijo `<course_id>`, línea base `41.448 ms / 705 buffers` y URL pública verificada.
    - `2-Plan_de_accion.md` — plan mínimo aprobado: 2 columnas, ruta interna + URL firmada en lote, sin bucket/política nueva ni rediseño.
    - `3-Cambios_y_validacion.md` — migrate `[EJECUTADO Y VALIDADO — 2026-12-18]`, `13.212 ms / 705 buffers`, 6 pruebas negativas (rechazos RLS `42501` en Storage y tabla), typecheck exit 0 y deuda declarada.
   - `1-Plan_pruebas_E2E.md` — protocolo completo con `playwright-cli` en dos bloques: Modo Tenant/Admin (creación de tenant, curso, docente, asignación) → Modo Usuario/Estudiante (`LessonV2`, progreso, tareas, quiz, certificado, verificación pública y responsive móvil).
13. `18-Primer_acceso_tenant_admin/` — **Verificación sin cambios de código.** El enlace de primer acceso generado por `NewTenantModal` usa `/academy/app/admin` y conserva ese `redirect` a través del login y del cambio de contraseña obligatorio; `AuthContext` resuelve `admin` y `AdminLayout` lo admite. La observación secundaria sobre entradas genéricas que apuntaban a `/academy/app/panel` quedó corregida en la carpeta 20.
14. `20-Redireccion_por_cargo/` — **Fix ejecutado en modo visual A (sin rediseño).** Entrada neutral `/academy/app` con índice `role-aware` y enlaces genéricos redirigidos a esa entrada; deep links y el primer acceso admin quedan intactos.
    - `1-Diagnostico_y_cambios.md` — reproducción del bug (docente → `Vista: Estudiante`), decisión por cargo, tabla de archivos cambiados, invariantes y validación estática.
    - `2-Validacion_E2E.md` — cuatro recorridos reales: docente, admin tenant, alumno y sin sesión; 0 errores de consola.

## Bitácora — 2026-12-13: shell unificado de plataforma y corrección de runtime

### Objetivo

Unificar Academy bajo un único shell visible para administradores de plataforma y
montar correctamente los controles globales —waffle de aplicaciones y selector
de tenant— sin duplicar la lógica de autenticación ni exponer módulos de pagos
propios de Academy.

### Cambios realizados

- `AdminLayout`, `TeacherLayout` y `StudentLayout` reciben el estado canónico
  `isPlatformAdmin` desde `AuthContext`.
- `buildUnifiedAcademyShell` acepta el override centralizado y lo utiliza para
  mostrar el rol `Admin plataforma`, la sección de administración y
  `PlatformAdminTopControls`.
- Se eliminó el cálculo aislado del administrador basado únicamente en el email
  dentro del shell, evitando que la UI difiera del estado real de sesión.
- Se eliminó la ruta rota de compras (`/academy/app/panel/compras`), su entrada
  del menú de perfil y su helper de rutas. Academy no consulta ni muestra pagos;
  las compras se delegan al carrito comercial compartido.
- Se mejoró `AcademyProviders` para conservar y mostrar el error y el stack en
  modo desarrollo. Esto permitió identificar el fallo real reportado por UI.
- Se corrigió el error de runtime `ReferenceError: isPlatformAdmin is not
  defined`: el valor se estaba leyendo en `StudentLayout`, pero se utilizaba
  dentro de `StudentLayoutContent`, que tiene su propio ámbito de hooks.

### Commits relacionados

- `2be81808` — unificación inicial del shell y controles de tenant.
- `d5e6bfbe` — delegación de pagos al carrito compartido.
- `38d3ca36` — bootstrap y alineación de esquema.
- `a8fb8017` — propagación de controles unificados para administradores.
- `fe28aa1d` — eliminación de la ruta rota de compras.
- `3bd61cb0` — corrección final del estado administrativo en el shell estudiante
  y diagnóstico visible del error en desarrollo.

### Validación

- `npm run typecheck` ✅
- `git diff --check` ✅
- La ruta sin sesión redirige correctamente a `/login?redirect=/academy/app/panel`.
- Se preservó el cambio ajeno existente en
  `4-gestor_proyectos/src/modules/cronograma/CronogramaView.tsx`; no fue
  revertido ni incluido en los commits de Academy.
- Los artefactos generados accidentalmente en `dist/` fueron limpiados sin
  modificar código fuente ajeno.

### Estado y pendiente operativo

El error de referencia quedó corregido. La verificación visual de waffle,
selector de tenant, etiqueta `Admin plataforma`, navegación docente/admin y
aislamiento entre tenants requiere una sesión autenticada de administrador de
plataforma en el navegador. No se declara esa validación E2E como completada
hasta ejecutarla con dicha sesión.

## Bitácora — 2026-12-13: validación autenticada y saneamiento de typecheck

### Evidencia de navegador

Con una sesión autenticada real compartida con las demás aplicaciones del Hub se
probó `http://localhost:4100/academy/app/panel`. La captura de accesibilidad
confirmó visualmente:

- `ACADEMY · Admin plataforma` en el shell lateral.
- Botón `Apps` (Waffle) en el header.
- Botón `Qaway Lab (Global)` en el header.
- Perfil `Carlos Sandoval — Admin plataforma`.
- Secciones de aprendizaje, docente y administración visibles.

También se navegó a `/academy/app/docente` y `/academy/app/admin`; ambas URLs
mostraron el mismo shell administrativo y consola sin errores. La navegación a
`/academy/app/panel/configuracion` no produjo error de consola, pero la captura
quedó sin árbol accesible visible; no se acredita como validación funcional
completa.

### Correcciones aplicadas

- `AuthContext` conserva el estado administrativo resuelto desde `users`.
- `UserMenu` usa el mismo `isPlatformAdmin` canónico y muestra `Admin plataforma`.
- `TeacherLayoutContent` recibe `isPlatformAdmin` dentro de su propio ámbito.
- `admin/Dashboard` dejó de desestructurar un cuarto resultado inexistente y de
  mostrar ingresos basados en una consulta retirada.
- Se retiró el archivo huérfano `pages/student/Purchases.tsx`; las compras son
  responsabilidad del carrito central.

### Validaciones técnicas

- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- No se ejecutó `npm run build`.

### Estado E2E y multi-tenant

La evidencia confirma el shell, pero no acredita aún el cierre funcional de las
secciones 6 y 7. Permanecen sin prueba de navegador con dos empresas:

- cambio Tenant A → Tenant B y aislamiento negativo;
- progreso real de `LessonV2` y flush al pausar, ocultar y desmontar;
- finalización idempotente, certificados y verificación pública cruzada;
- creación y permisos de docentes con `acad_role_permissions`;
- inscripción y retorno completo del carrito `qaway-cart-v1`.

Estos puntos permanecen abiertos y no se declaran completados por typecheck ni
por la sola presencia de rutas. V1 se conserva hasta validar funcionalmente V2.

## Cierre multi-tenant — 2026-12-13

La implementación y la evidencia detallada de estudiantes, docentes y cursos
están en `6-Modo_multi_tenant_empresa/6-Cambios_y_validacion_tenant_estudiantes_docentes.md`.
El RPC de asignación manual está `[EJECUTADO Y VALIDADO]` el 2026-12-13 en
Supabase Central con resultado `Success. No rows returned`.
La evidencia funcional y los límites de la sesión autenticada están detallados
la evidencia funcional y los límites de la sesión autenticada están detallados
en el documento de cambios y validación tenant; no se declaran cerradas las
pruebas Tenant A/B ni la ruta estudiante E2E sin datos de prueba observables.

## 10. 2026-12-14 — Validación E2E multi-tenant con Playwright CLI (`9-Validacion_E2E_Playwright_y_Tenant/`)
- **Estado:** Ejecutada y documentada (Bloques A, B, C y D) en `9-Validacion_E2E_Playwright_y_Tenant/2-Resultados_y_evidencias.md` con **21 capturas reales** en `evidencias/`.
- **Migraciones acreditadas (`[EJECUTADO Y VALIDADO]`):**
  - `supabase/migrations/20261214111600_sync_tenant_memberships_handle_new_user.sql` (`handle_new_user` sincroniza `tenant_memberships` + backfill).
  - `supabase/migrations/20261214113200_acad_quizzes_tasks_tenant_rls.sql` (`acad_is_teacher_or_admin()` + escritura multi-tenant en `acad_quizzes`, `acad_quiz_questions`, `acad_tasks`).
- **Fixes aplicados en código:** `0-panel` (opción `academia` en alta directa de tenant), `AuthContext.tsx`, `useUnifiedAcademyShell.tsx`, `UserMenu.tsx`, `Settings.tsx`, `certificates.ts`, `Teachers.tsx`, `Students.tsx`, `quizzes.ts`, `tasks.ts`, `TaskEditor.tsx`, `TaskSubmitter.tsx`, `CourseManage.tsx` y `LessonV2.tsx`.
- **Pendientes registrados:** crear bucket Storage `acad_resources` en Supabase Central y validar emisión de certificado + `/academy/verificar/:code` tras completar video al 100%.

## 11. 2026-12-15 — Rendimiento de Academy app y sospechas Supabase (`10-Rendimiento_app_y_supabase/`)
- **Estado:** Informe entregado para el agente de Supabase; sospechas `S-01`..`S-12` verificadas en vivo en `11-Cierre_multitenant_modulos_y_rls/`.
- **Archivo:** `1-Informe_alcances_y_sospechas.md` — alcance de la ronda (bloqueo de Meta Pixel en `/academy/app`, banner a WebP en 6 páginas), mediciones reales sin sesión, causas estructurales pendientes de "aplica" y 12 sospechas fundamentadas en código para verificar en Supabase (RLS, tenant, Storage, datos legados).

## 12. 2026-12-16 — Cierre multi-tenant, módulos Admin/Alumno y migraciones P0 (`11-Cierre_multitenant_modulos_y_rls/`)
- **Estado:** Implementado y validado (`npx tsc --noEmit` exit 0); migraciones SQL acreditadas en Supabase Central (`qrusdsqgygfolxfrafyd`).
- **Archivos:**
  - `1-Diagnostico_y_auditoria_bd.md` — mapa de tablas transversales (`core_*`/`hub_*`) vs Academy (`acad_*`), verificación `S-01`..`S-12` y rastreo de referencias residuales a `jkstekoaiwdjpivkrsil`.
  - `2-Cambios_y_validacion.md` — resumen de cambios UI/servicios y registro `[EJECUTADO Y VALIDADO]` de las 3 migraciones SQL (RLS `hub_subscriptions`, índice por tenant `acad_categories_tenant_slug_uidx`, y aislamiento P0 `S-02` + bucket privado `acad_resources` `S-07`).
  - `3-Propuesta_SQL_blindaje_acad.md` — `[EJECUTADO Y VALIDADO — 2026-12-16]` (`Success. No rows returned`): `REVOKE ALL FROM anon` en las 20 `acad_*`, `tenant_id` en `acad_activity_logs` y `acad_role_permissions`, 14 índices FK, corrección de `acad_is_admin()`/`acad_can_access_course_material()` y `(select auth.uid())` en las 14 tablas pendientes.
  - **Limpieza controlada:** eliminados los 3 residuales de `jkstekoaiwdjpivkrsil` (`.env`, `seed-test-users.js`, `linked-project.json`) y 5 huérfanos (`Checkout.tsx`, `Payments.tsx`, `payments.ts`, `LessonPreview.tsx`, `Lesson.tsx`), validado con `npx tsc --noEmit` (0 errores).

## 13. 2026-12-16 — Corrección de roles vs perfiles y mejoras UI (`13-Correccion_roles_y_perfiles/`)
- **Estado:** Implementado y validado (`node_modules\.bin\tsc.cmd --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` exit 0); migración SQL acreditada en Supabase Central (`qrusdsqgygfolxfrafyd`).
- **Migración acreditada (`[EJECUTADO Y VALIDADO — 2026-12-16]`):**
  - `supabase/migrations/20261216183000_acad_roles_and_membership_guard.sql` — trigger anti-escalamiento `trg_core_tenant_memberships_role_guard` (`42501`), actualización de `acad_profiles_guard()` + políticas `acad_profiles_insert`/`acad_profiles_update` para `is_tenant_admin()`, corrección de `Admin Tenant E2E` (`role = 'admin'`) y normalización de los 6 registros de `acad_profiles`.
- **Archivos:**
  - `1-Diagnostico_y_SQL.md` — diagnóstico de mezcla Staff vs Alumnos y contrato de tablas globales (`core_tenant_memberships`, `core_user_app_roles`) vs `acad_profiles`.
  - `2-Cambios_y_validacion.md` — detalle de cambios en `Users.tsx` (pestañas `Equipo / Staff` y `Alumnos`, sin `Cambiar rol` en Alumnos), `Permissions.tsx` (matriz exclusiva para Staff), `TeacherPerformance.tsx` (separación Docentes vs Alumnos + botón `+ Nuevo docente`) y `AuthContext.tsx` (`resolveRole`).
- **Mejoras UI paralelas en módulos (validadas con `tsc --noEmit`, exit 0):**
  - `teacher/CourseManage.tsx`: pestaña `Videos y Transcripciones`, agrupación por lección en `Recursos`, tabla/grid/lista en `Alumnos` y jerarquía visual en encabezados de lección.
  - `teacher/Courses.tsx`: 4 tarjetas KPI superiores (`Total cursos`, `Publicados`, `Borradores y revisión`, `Total alumnos`).
  - `admin/Categories.tsx`: rediseño a ancho completo con 4 KPI cards, pills de estado, vistas `table | grid | list`, `thead` siempre visible y modal `+ Nueva categoría` / edición.

## 14. 2026-12-16 — Auditoría integral de esquema `acad_*` (`14-Auditoria_esquema_acad_postgres/`)
- **Estado:** Ejecutado y validado en Supabase Central (`qrusdsqgygfolxfrafyd`) aplicando la skill `supabase-postgres-best-practices`.
- **Migración acreditada (`[EJECUTADO Y VALIDADO — 2026-12-16]`):**
  - `supabase/migrations/20261216190000_acad_schema_hardening_and_comments.sql` — `search_path = public, pg_temp` en `handle_updated_at()` y `acad_update_lesson_progress`, `REVOKE EXECUTE` a `PUBLIC`/`anon` en funciones sensibles `acad_*`, índice único por tenant `acad_courses_tenant_slug_uidx`, eliminación de 2 índices duplicados, creación de los 8 triggers `BEFORE UPDATE` (`handle_updated_at()`) faltantes y `COMMENT ON TABLE` en las 20/20 tablas `acad_*`.
- **Archivos:**
  - `1-Diagnostico_y_SQL.md` — auditoría completa de las 20 tablas `acad_*`, funciones, índices y triggers.
  - `2-Cambios_y_validacion.md` — verificación literal posterior en Postgres (`total_acad_tables: 20`, `tables_with_comment: 20`, `tables_with_rls: 20`, `tables_with_updated_trigger: 20`, `has_courses_tenant_slug_uidx: 1`, `remaining_dup_indexes: 0`, `anon_exec_on_sensitive_funcs: 0`).

## 15. 2026-12-17 — Separación funcional de `cargo` y término empresa (`15-Separacion_cargo_y_termino_empresa/`)
- **Estado:** Migración SQL ejecutada y validada en Supabase Central (`qrusdsqgygfolxfrafyd`) + refactor de `Users.tsx` y unificación de término `Empresa`.
- **Migración acreditada (`[EJECUTADO Y VALIDADO — 2026-12-17]`):**
  - `supabase/migrations/20261217090000_acad_profiles_cargo_separation.sql` — agrega `cargo text NOT NULL DEFAULT 'student'` + `acad_profiles_cargo_check` (`student` | `teacher` | `staff`), backfill desde `role`, actualización de `acad_profiles_guard()` contra auto-escalamiento de `cargo` y `COMMENT ON COLUMN public.acad_profiles.cargo`.
- **Archivos:**
  - `1-Cambios_y_validacion.md` — detalle de la migración y resultados literales de verificación en Postgres (`admin/staff: 2`, `student/student: 2`, `teacher/teacher: 2`).

## 16. 2026-12-17 — Arquitectura `acad_staff_members` y permisos por empresa (`16-Arquitectura_staff_members_y_permisos/`)
- **Estado:** Migración SQL ejecutada y validada en Supabase Central (`qrusdsqgygfolxfrafyd`) + integración completa en código (`tsc --noEmit` exit code `0`).
- **Migración acreditada (`[EJECUTADO Y VALIDADO — 2026-12-17]`):**
  - `supabase/migrations/20261217100000_acad_staff_members_and_permissions.sql` — tabla `public.acad_staff_members`, RLS, triggers, corrección de `s.admin@qawaylab.com` (`admin/staff`) y backfill inicial (`staff/active: 5`, `teacher/active: 11`, antes de limpiar la fila huérfana; estado final en la migración siguiente: `teacher/active: 10`).
  - `supabase/migrations/20261217110000_acad_security_and_redundancy_fixes.sql` (`[EJECUTADO Y VALIDADO — 2026-12-17]`) — corrige `acad_profiles_guard` / `core_tenant_memberships_role_guard` (`session_user`), RLS de `acad_role_permissions`, FK a `core_users`, limpieza de fila huérfana (`teacher/active: 10`), migración de vistas legacy a `core_*` y limpieza de columnas redundantes en `acad_profiles` (`id, role, bio, created_at, updated_at`).
- **Código actualizado:** `permissions.ts` (merge global/tenant y `select-then-update/insert` sin `42P10`), `useAcademyPermissions.ts` (caché con `tenantId`), `AuthContext.tsx` + `types.ts`, `Users.tsx` y `TeacherPerformance.tsx`.

## 17. 2026-12-18 — Adjuntos y edición de tareas docentes (`17-Tareas_adjuntos_docente/`)
- **Estado:** Mejora puntual ejecutada bajo `qaway-app-bootstrap` (modo visual A, sin rediseño), con `qaway-validation-gate` y `security-audit` guiado. Typecheck exit `0`; `npm run build` no ejecutado.
- **Migración acreditada (`[EJECUTADO Y VALIDADO — 2026-12-18]`):**
  - `supabase/migrations/00024_acad_task_attachment_columns.sql` (remoto `20261218123000_acad_task_attachment_columns`) — columnas `attachment_path` y `attachment_name` en `public.acad_tasks` + `COMMENT ON COLUMN`. Sin bucket, política, trigger ni función nueva.
- **Cambios:** `tasks.ts` (ruta interna + URL firmada en lote, límite 20 MB, create/edit/remove/delete con rollback), `TaskEditor.tsx` (editar, subir/reemplazar/quitar archivo), `CourseManage.tsx` (pasa `courseId` en 2 montajes) y `TaskSubmitter.tsx` (enlace de lectura para el alumno).
- **Evidencia:** `EXPLAIN (ANALYZE, BUFFERS)` antes `41.448 ms / 705 buffers` y después `13.212 ms / 705 buffers`; 10 tareas sin alterar. Seis pruebas negativas con `ROLLBACK`: docente propio escribe, docente ajeno y alumno no, `anon` rechazado (`42501`), insert en Storage de curso ajeno rechazado (`42501`). `probe_rows = 0`, `probe_objects = 0`.
- **Deuda declarada:** E2E con sesión real pendiente, subida de archivos por alumno fuera de esta ronda, limpieza de huérfanos si la tarea se borra fuera de la app.
- **Commit de implementación:** `c08aa973` — `feat(academy): permite adjuntar y editar tareas desde el panel docente`.
- **Cierre documental:** `b4c35f87` — `docs(academy): registra el cierre de adjuntos de tareas docentes`.

## 18. 2026-12-18 — Verificación del primer acceso de un tenant con Academy (`18-Primer_acceso_tenant_admin/`)
- **Estado:** verificación completada, **sin cambios de código**. E2E autenticado ejecutado el 2026-12-18 contra `localhost:4100` con credenciales fuera del repo (`C:\Users\csand\.qaway-e2e\credentials.env`); URL final `/academy/app/admin` y shell `Administrador`.
- **Resultado:** el link entregado por `NewTenantModal` para `academia` es `/login?redirect=/academy/app/admin`; el `redirect` explícito gana en `LoginPage.jsx` y se conserva en `/update-password?redirect=/academy/app/admin`; `UpdatePasswordPage.jsx` devuelve a `/academy/app/admin`. `AuthContext.resolveRole` produce `admin` y `AdminLayout` admite `admin`/`support`.
- **Evidencia de datos:** en Supabase Central, los tenants `prueba-01`, `trenta`, `trento` y el admin de `academia-e2e-qaway` tienen `admin` en `core_users`, `core_tenant_memberships` y `core_user_app_roles` para la app `academia`.
- **Observación resuelta en la carpeta 20:** las entradas genéricas (`APP_ROUTE_BY_SLUG.academia`, waffle, navbar, enlaces públicos y credenciales fuera de la vista global) apuntaban a `/academy/app/panel`; se normalizaron a `/academy/app`, que resuelve por cargo. El `redirect` explícito del primer acceso se conservó.
- **Archivo:** `1-Diagnostico.md` — traza completa, evidencia SQL y deuda declarada.

## 19. 2026-12-18 — Cuotas por empresa e importación XLSX de estudiantes (`19-Cuotas_e_importacion_estudiantes/`)
- **Estado:** implementado en código. Typecheck de Academy exit `0`. Pendiente desplegar Edge Function y aplicar migración SQL; prueba funcional en navegador pendiente.
- **Cupo:** `core_tenants.features.limits.academy_students` (vacío = 100 por defecto, entero > 0 = límite, 0 = sin límite). Validado en `admin-provision-user` (`create` y nueva acción `import_students`) y mostrado en Academy y en el modal Gestionar Empresa del panel.
- **Importación:** solo `.xlsx`/`.xlsm`; plantilla de marca con hoja Portada + hoja Estudiantes (tabla de Excel, cabecera azul `#1557C0`, fila de encabezados 4, datos desde fila 5). Lotes de 40 filas; hasta 100 por invocación.
- **Seguridad:** borrador de migración `supabase/migrations/20261218120000_core_tenants_protect_features_limits.sql` (pendiente de aplicar) protege `features.limits` frente a admins de empresa.
- **Archivos:** `studentQuota.ts`, `studentsExcel.ts`, `StudentsImportModal.tsx`, `Students.tsx`, `admin-provision-user/index.ts`, `EmpresasModule.jsx`.

## 20. 2026-12-18 — Redirección de accesos genéricos según el cargo (`20-Redireccion_por_cargo/`)
- **Estado:** fix ejecutado y validado en navegador real; sin cambios de diseño (modo visual A). `npm run typecheck` exit `0`, lint con 0 errores y `git diff --cached --check` limpio. No se ejecutó `npm run build`.
- **Cambio central:** `RoleAwareHome` en `AcademyRoutes.tsx` resuelve `/academy/app` según `profile.role`: `admin`/`support` → `/admin`, `teacher`/`editor` → `/docente`, `student` → `/panel`, sin sesión → `/cursos`. `RedirectToHubAuth` usa `/academy/app` por defecto.
- **Enlaces normalizados:** navbar (`Mi panel`), `Acceder` de `navigation.js` y web v2, `LoginPage`, `UpdatePasswordPage`, waffle del Hub, tarjeta de `HubPage`, switchers de CRM e Inventario y 5 vistas de credenciales de `admin/`. La vista global de tenants conserva `/academy/app/admin`.
- **Invariantes:** deep links intactos; `NewTenantModal` sigue enviando `/login?redirect=/academy/app/admin`; sin DDL, RLS ni bucket nuevo; hunks concurrentes ajenos en `AcademyRoutes.tsx` dejados fuera del commit.
- **E2E:** docente desde `/academy/app/cursos` → `/academy/app/docente` (`Vista: Docente`); admin tenant → `/academy/app/admin`; alumno → `/academy/app/panel`; sin sesión → `/academy/app/cursos` y `Acceder` → `/login?redirect=/academy/app`. 0 errores de consola; warnings preexistentes de GoTrue y Recharts.
- **Credenciales:** leídas de `C:\Users\csand\.qaway-e2e\credentials.env`, fuera del repo; ningún valor copiado a código o documentación. Sesiones de navegador cerradas al terminar.

## 21. 2026-12-18 — Optimización de tareas, recursos y quizzes (`21-Optimizacion_tareas_recursos_quizzes/`)
- **Estado:** implementado en código. Typecheck de Academy exit `0`. Sin DDL, sin `npm run build`, sin E2E y sin commit en esta ronda.
- **Investigación:** patrones contrastados con euron-open-lms, Frappe LMS, Moodle, Canvas LMS, GoHyperLevel, LearnHouse y RAITHub (URLs y detalle en `2-Investigacion_referentes.md`).
- **Quizzes:** `QuizPlayer` aplica `max_attempts` con intentos reales, muestra resumen inicial e intentos, exige responder todo para enviar, marca la lección completada al aprobar (`acad_update_lesson_progress`) y refresca el progreso en `LessonV2`; `QuizEditor` permite editar preguntas y ajustes validados (título, porcentaje 0–100, intentos).
- **Tareas:** estados alineados al `CHECK` de `acad_submissions` (`pending`, `approved`, `needs_changes`, `rejected`) con normalización de valores legados; reenvío del alumno en `needs_changes`/`rejected`; `due_days` editable y visible; `grade` mostrado como texto.
- **Recursos:** alta de recurso `Enlace` por URL (`createLinkResource`), acción "Abrir enlace", vista previa limitada a PDF.
- **CSS:** reutilización de `.acad-section-*`, `.badge-*`, `.btn-*`, `.card`, `.card-soft`, `.input-field`, `.label-field`, `.acad-desc-textarea`, `.content-meta`, `.card-title`; sin reglas nuevas en `academy.css`.
- **Archivos:** `1-Diagnostico.md`, `2-Investigacion_referentes.md`, `3-Plan_tecnico.md`, `4-Cambios_y_validacion.md`. Se agregó `.gitignore` en `3-academy/docs/` con filtros de credenciales.

## 22. 2026-12-18 — Fuga cross-tenant por contexto de tenant (`22-Fuga_cross_tenant_contexto_tenant/`)
- **Estado:** fix estructural aplicado en código. Sin DDL ni migración. Typecheck y tests pendientes de ejecución en esta ronda.
- **Error nombrado:** cross-tenant data leakage por tenant-context resolution race (OWASP Multi-Tenant Security Cheat Sheet).
- **Causa:** RLS permite leer globales publicados a authenticated; `useData` sin cancelación ni `enabled`; `AdminLayout` no esperaba carga de tenant; `teacher/Courses` caía en globales sin tenant.
- **Fix estructural:** `useData` con cancelación por `requestId` y opción `enabled`; `AdminLayout` espera `useTenant().loading`; `teacher/Courses` fail-closed + gate `enabled`.
- **Decisión de negocio:** catálogo público/estudiante de un tenant muestra solo sus cursos; los globales de Qaway Lab no se mezclan.
- **Archivos:** `1-Diagnostico.md`, `2-Investigacion_referentes.md`, `3-Plan_tecnico.md`, `4-Cambios_y_validacion.md`.
