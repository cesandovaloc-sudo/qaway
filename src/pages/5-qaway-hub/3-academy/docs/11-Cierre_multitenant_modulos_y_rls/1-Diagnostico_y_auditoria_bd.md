# 1. Diagnóstico y Auditoría Real en Supabase (`qrusdsqgygfolxfrafyd`)

**Fecha:** 2026-12-16  
**Rama:** `main-web`  
**Alcance:** Delimitación multi-tenant (Global vs Empresa), roles/permisos, verificación de sospechas `S-01`..`S-12` de `10-Rendimiento_app_y_supabase/`, y rastreo de referencias al proyecto antiguo `jkstekoaiwdjpivkrsil`.

---

## 1. Proyecto Supabase activo vs proyecto antiguo (`jkstekoaiwdjpivkrsil`)

- **Runtime de Academy en `1-qawaylab-web` (`src/pages/5-qaway-hub/3-academy/src/lib/supabase.ts`):** usa el cliente único `getSupabaseClient()` de `14-blog/services/supabaseClient` apuntando a **Supabase Central (`qrusdsqgygfolxfrafyd`)**. **0** referencias a `jkstekoaiwdjpivkrsil` en `3-academy/src/`.
- **Archivos residuales detectados (no consumidos por la web principal, pero aún en disco):**
  - `src/pages/5-qaway-hub/3-academy/.env`
  - `src/pages/5-qaway-hub/3-academy/scripts/seed-test-users.js`
  - `src/pages/5-qaway-hub/3-academy/supabase/.temp/linked-project.json`
  - `src/pages/5-qaway-hub/3-academy/docs/0-Historico/...` (histórico)
  - Fuera de Academy: `4-gestor_proyectos/.env`, `4-gestor_proyectos/dist/assets/...` y `2-agentes/1-agente-supabase/_privado...`.

---

## 2. Mapa real de tablas (Transversales vs Específicas de Academy)

### A. Tablas transversales del Hub (`core_*` / `hub_*` — compartidas por todas las apps)
| Tabla | Propósito | Notas clave verificadas en BD |
|---|---|---|
| `core_tenants` | Organizaciones / empresas | Tenant E2E: `Academia E2E Qaway` (`QW-9YGT8`, `ac163520-ed4a-41ce-a7c8-6cf7fbb9fd0c`) |
| `core_users` | Cuentas globales de usuario | `17` filas (`1` global `is_platform_admin=true`, `16` con `tenant_id`). Roles: `admin \| editor \| viewer \| guest` |
| `core_tenant_memberships` | Membresía y rol de acceso por empresa | `16` filas activas (`7` en `Academia E2E Qaway`). `role`: `admin \| editor \| viewer \| guest`; `status`: `active \| invited \| suspended \| removed`. FK a `auth.users(id)` |
| `core_user_app_roles` | Rol por usuario, empresa y app | `17` filas en BD; existe como capa transversal, Academy aún no la consume directo |
| `hub_app_catalog_c` | Catálogo de apps del Hub | Registro `slug = 'academia'` |
| `hub_tenant_app_subscriptions` | Suscripciones B2B de empresas a apps | Vincula `core_tenants` con `academia` |
| `hub_subscription_plans_c` | Planes de suscripción para estudiantes | `2` planes reales (`Pase Total Academy`, `Ruta Frontend & UI/UX Pro`) |
| `hub_subscriptions` | Suscripciones activas/históricas de alumnos | Conectada en ficha del alumno (`Planes y suscripciones`) |

### B. Tablas propias de Academy (`acad_*`)
| Tabla | Propósito | Notas clave verificadas en BD |
|---|---|---|
| `acad_profiles` | Perfil extendido en Academy | `role`: `student \| teacher \| editor \| support \| admin` (sin `tenant_id`; `trg_acad_profiles_guard` bloquea cambios de rol por no-platform-admin) |
| `acad_role_permissions` | Matriz de permisos por rol | Global `(role, permission_key)` sin `tenant_id` (`20` filas); solo lectura/edición en UI |
| `acad_categories` | Categorías de cursos | Índice único por tenant: `acad_categories_tenant_slug_uidx` |
| `acad_courses` | Cursos (`tenant_id` nullable) | `instructor_id -> core_users(id)` |
| `acad_modules`, `acad_lessons` | Temario y lecciones | Heredan tenant vía `acad_courses` |
| `acad_enrollments` | Matrículas de estudiantes | `(student_id, course_id)` + `tenant_id` + `status` |
| `acad_progress` | Progreso por lección | `(student_id, lesson_id)` (no existe `acad_lesson_progress`) |
| `acad_tasks`, `acad_submissions` | Tareas y entregas | Tareas por lección |
| `acad_quizzes`, `acad_quiz_questions` | Evaluaciones | Preguntas por quiz |
| `acad_resources` | Recursos descargables | Bucket privado `acad_resources` |
| `acad_certificates` | Certificados emitidos | Código público verificable |
| `acad_payments` | Pagos individuales de cursos | Trigger `trg_acad_payments_guard` |
| `acad_activity_logs` | Auditoría de actividad | Fallback a `core_users.last_active_at`, `acad_courses`, `acad_enrollments`, `acad_progress` |

---

## 3. Verificación real de las 12 sospechas (`S-01`..`S-12`)

- **Descartadas en BD/Storage:** `S-04` (`trg_acad_profiles_guard` protege `acad_profiles.role`) y `S-06` (`avatars` ya restringido a `avatars/${auth.uid()}.*`).
- **Confirmadas P0 (Críticas RLS/Storage):** `S-02` (`acad_is_teacher_or_admin()` y `acad_*_write` sin `tenant_id`) y `S-07` (bucket `acad_resources` faltante + `resources_public_insert` con `{public}`).
- **Confirmadas P1 (Frontend/Caché):** `Dashboard.tsx` en Global consultaba `acad_profiles` en vez de `core_users` (mostrando `6` usuarios `100% Estudiantes`), `S-01` (`enrollments.ts`), `S-08` (`lessons.ts`, `resources.ts`), `S-11` (`courses.ts`).
- **Pendientes P2 (deuda menor / catálogo público):** `S-03` (depurar filas de prueba con `tenant_id IS NULL`), `S-09` (retirar archivo muerto `payments.ts` si no se usará), `S-10` (política/vista mínima de nombre de instructor para catálogo `anon`), `S-12` (columnas opcionales de `acad_lessons` en V2).
