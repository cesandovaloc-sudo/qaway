# 1. Diagnóstico Profundo — Arquitectura Actual de Módulos, Roles y Tablas en Qaway Academy

**Fecha:** 2026-12-08  
**Módulo auditado:** `src/pages/5-qaway-hub/3-academy/`  
**Referencia comparativa:** `src/pages/5-qaway-hub/4-gestor_proyectos/`  
**Estado:** Solo diagnóstico documental. No se ha modificado código de producción ni esquemas SQL.

---

## 1. Problema observado

Al unificar los layouts de `StudentLayout`, `TeacherLayout` y `AdminLayout` bajo un mismo sidebar (`useUnifiedAcademyShell.tsx`), un usuario con rol **Admin de plataforma** visualiza **17 entradas de menú** distribuidas en 3 bloques (`APRENDIZAJE`, `DOCENCIA`, `ADMINISTRACIÓN`).

El problema no es solo visual: el código de Academy nació dividido en **3 portales paralelos por carpeta** (`pages/student/`, `pages/teacher/`, `pages/admin/`), generando duplicación funcional, pantallas partidas a la mitad y una matriz de permisos (`acad_role_permissions`) que existe en base de datos pero no gobierna la UI.

---

## 2. Inventario real de rutas, páginas, tablas y solapamientos

Verificado archivo por archivo en `src/AcademyRoutes.tsx` y `src/pages/`:

### A. Portal Alumno (`src/pages/student/` — `/academy/app/panel/*`)
| Ruta | Componente (líneas) | Tablas / RPCs principales | Función real |
| :--- | :--- | :--- | :--- |
| `/panel` | `Panel.tsx` (983) | `acad_enrollments`, `acad_courses`, `acad_progress` | Resumen de aprendizaje, meta, rutas y novedades |
| `/panel/cursos` | `MyCourses.tsx` (501) | `acad_enrollments`, `acad_courses`, `acad_progress` | Lista de cursos inscritos del usuario |
| `/panel/cursos/:slug` | `CourseHub.tsx` (598) | `acad_courses`, `acad_modules`, `acad_lessons`, `acad_resources`, `acad_progress` | Vista general del curso matriculado |
| `/panel/cursos/:slug/leccion/:id` | `Lesson.tsx` (794) | `acad_courses`, `acad_lessons`, `acad_progress`, `acad_quizzes` | Reproductor V1 (intacto) |
| `/panel/cursos/:slug/leccion-v2/:id` | `LessonV2.tsx` (1070) | `acad_courses`, `acad_lessons`, `acad_progress`, `acad_notes`, `acad_resources` | Reproductor V2 |
| `/panel/explorar` | `ExploreCourses.tsx` (575) | `acad_courses`, `acad_categories` | Catálogo interno para alumnos |
| `/panel/rutas` | `LearningPaths.tsx` (678) | `acad_learning_paths` / tablas de rutas | Rutas de aprendizaje |
| `/panel/certificados` | `Certificates.tsx` (919) | `acad_certificates`, `acad_enrollments`, `acad_progress` | Emisión, descarga y verificación |
| `/panel/recursos` | `Resources.tsx` (587) | `acad_resources`, `acad_enrollments` | Biblioteca de recursos de cursos inscritos |
| `/panel/configuracion` | `Settings.tsx` (1316) | `auth.users`, `public.users`, `acad_profiles`, Storage `avatars` | Perfil, foto WebP, info académica, notificaciones, preferencias, seguridad e integraciones |
| `/panel/compras` | `Purchases.tsx` (119) | `acad_payments` | Historial de compras del alumno |

### B. Portal Docente (`src/pages/teacher/` — `/academy/app/docente/*`)
| Ruta | Componente (líneas) | Tablas principales | Función real |
| :--- | :--- | :--- | :--- |
| `/docente` | `Dashboard.tsx` (327) | `acad_courses` (filtrados por `instructor_id`), `acad_enrollments`, `acad_submissions` | KPIs del docente |
| `/docente/cursos` | `Courses.tsx` (301) | `acad_courses` (`eq('instructor_id', user.id)`), `acad_enrollments` | Cursos propios del docente |
| `/docente/cursos/nuevo` | `admin/CourseNew.tsx` (206) | `acad_courses` | Crear curso (reutiliza página de `admin/`) |
| `/docente/cursos/:slug` | `CourseManage.tsx` (688) | `acad_courses`, `acad_modules`, `acad_lessons`, `acad_resources`, `acad_quizzes` | **Editor curricular** (módulos, lecciones, recursos, transcripción, `QuizEditor`) |
| `/docente/contenido` | `Content.tsx` (471) | `acad_courses`, `acad_resources`, `acad_quizzes`, `acad_quiz_questions` | Auditoría de completitud de lecciones (video, recurso, quiz, transcripción) |
| `/docente/alumnos` | `Students.tsx` (700) | `acad_courses`, `acad_enrollments`, `acad_lessons`, `acad_progress`, `acad_quizzes`, `acad_quiz_attempts` | Seguimiento académico de alumnos inscritos en cursos del docente |
| `/docente/tareas` | `TaskReview.tsx` (378) | `acad_submissions` | Revisión y calificación de tareas entregadas |

### C. Portal Administración (`src/pages/admin/` — `/academy/app/admin/*`)
| Ruta | Componente (líneas) | Tablas principales | Función real |
| :--- | :--- | :--- | :--- |
| `/admin` | `Dashboard.tsx` (151) | `acad_profiles`, `acad_courses`, `acad_payments` | Conteos globales de alumnos, docentes, cursos publicados e ingresos |
| `/admin/cursos` | `Courses.tsx` (133) | `acad_courses` (todos), `acad_profiles` (`instructor_id`) | Lista global de cursos; enlaza únicamente a `CourseEdit` |
| `/admin/cursos/nuevo` | `CourseNew.tsx` (206) | `acad_courses` | Crear curso |
| `/admin/cursos/:slug/editar` | `CourseEdit.tsx` (401) | `acad_courses`, `acad_categories`, `acad_resources` | **Editor de metadatos** (título, slug, precio, estado, categoría, nivel, portada) |
| `/admin/alumnos` | `Students.tsx` (170) | `acad_profiles` (todos los roles) | Directorio total de usuarios y cambio de `acad_profiles.role` |
| `/admin/docentes` | `Teachers.tsx` (298) | `acad_profiles` (`in('role', ['teacher', 'editor'])`), `acad_courses`, `acad_enrollments` | Subconjunto filtrado de usuarios con métricas de cursos |
| `/admin/pagos` | `Payments.tsx` (292) | `acad_payments`, `acad_enrollments` | Aprobación/rechazo de pagos manuales y listado |
| `/admin/permisos` | `Permissions.tsx` (152) | `acad_role_permissions` | Matriz editable de `8` llaves × `5` roles |
| `/admin/categorias` | `Categories.tsx` (229) | `acad_categories` | Catálogo de categorías |

---

## 3. Hallazgos críticos del análisis de código y tablas

### Hallazgo 1 — Edición de cursos partida en dos pantallas incompatibles
- `admin/CourseEdit.tsx` edita **metadatos y publicación** (`price`, `status`, `featured`, `category`, `level`), pero **no permite gestionar módulos, lecciones, evaluaciones ni recursos**.
- `teacher/CourseManage.tsx` edita **estructura curricular** (módulos, lecciones, recursos, transcripción, `QuizEditor`), pero **no edita precio, categoría, portada ni estado de publicación**, y en `teacher/Courses.tsx:48` filtra estrictamente por `.eq('instructor_id', user?.id)`.
- Un Admin no tiene una pantalla única para crear y armar un curso completo de principio a fin sin saltar entre `/admin/cursos/:slug/editar` y `/docente/cursos/:slug`.

### Hallazgo 2 — Duplicación de directorios de usuarios (`admin/Students.tsx` vs `admin/Teachers.tsx` vs `teacher/Students.tsx`)
- `admin/Students.tsx` en realidad carga **todos los usuarios de `acad_profiles`** (alumnos, docentes, editores, soporte y admin) y permite cambiar su rol.
- `admin/Teachers.tsx` consulta la misma tabla `acad_profiles` filtrada a `['teacher', 'editor']`.
- `teacher/Students.tsx` cumple un propósito distinto: **seguimiento de avance y notas** por curso (`acad_enrollments`, `acad_progress`, `acad_quiz_attempts`).

### Hallazgo 3 — `acad_role_permissions` existe en BD pero NO gobierna la aplicación
- Tabla en Supabase Central: `acad_role_permissions (role, permission_key, enabled)`.
- Servicio en código: `src/lib/services/permissions.ts` exporta:
  - `getRolePermissions()`
  - `getPermissionsForRole(role)`
  - `hasPermission(role, action)`
  - `updatePermission(role, action, allowed)`
- **Evidencia real:** una búsqueda en todo `3-academy/src/` confirma que `getPermissionsForRole` y `hasPermission` **no se importan ni se invocan en ningún componente, layout ni ruta**. Solo `admin/Permissions.tsx` consume `getRolePermissions` y `updatePermission`.
- En consecuencia, los permisos en Academy hoy están cableados de forma rígida por `ALLOWED_ROLES` en los layouts (`AdminLayout.tsx:7`, `TeacherLayout.tsx:23`) y no por capacidades granulares.

### Hallazgo 4 — Diferencia estructural de identidad frente a Gestor de Proyectos (`4-gestor_proyectos`)
| Aspecto | Gestor de Proyectos (`gpPermisosService.ts`) | Academy (`AuthContext.tsx` + `permissions.ts`) |
| :--- | :--- | :--- |
| **Fuente de rol** | `public.user_app_roles` (por `user_id + app_id + tenant_id`) | `acad_profiles.role` (global por usuario) + `public.users.is_platform_admin` |
| **Permisos granulares** | `user_app_roles.permissions` (`jsonb` por usuario) | `acad_role_permissions` (matriz global por rol: `admin`, `teacher`, `editor`, `support`, `student`) |
| **Seguridad en BD** | RLS por tenant + `uar_tenant_admin_manage` | Trigger `acad_profiles_guard` (impide auto-ascenso) + `acad_can_access_course_material` + RLS en 20 tablas `acad_*` |
| **Navegación** | 1 solo `Sidebar.tsx` (~7 ítems); gestión de usuarios/permisos vive dentro de `Configuración` | 3 layouts históricos (`StudentLayout`, `TeacherLayout`, `AdminLayout`) |

### Hallazgo 5 — Bug menor detectado en breadcrumb de `AcademyShell.tsx`
- En `src/shared/shell/AcademyShell.tsx:76-82`, `isItemActive` excluye únicamente `homeTo` (`/academy/app/panel`) de la coincidencia por prefijo `startsWith(item.to + '/')`.
- Como `Dashboard` tiene `to = '/academy/app/admin'` (que es distinto de `homeTo`), cualquier subruta como `/academy/app/admin/docentes` coincide primero con `/academy/app/admin`, mostrando `Qaway Academy > Dashboard` en el breadcrumb y footer en lugar de `Docentes`.

---

## 4. Cómo debe leerse hoy el sistema (modelo mental real)

Mientras no se consolide en una fase posterior, el funcionamiento real actual de Academy es:
1. **Identidad y rol efectivo (`AuthContext.tsx`):**
   - Si `public.users.is_platform_admin = true` o `isSuperAdmin(email)` → rol efectivo **`admin`** (aunque `acad_profiles.role` diga otra cosa).
   - En caso contrario → usa `acad_profiles.role` (`student`, `teacher`, `editor`, `support`, `admin`).
2. **Seguridad real en Supabase Central (`8-Auditoria-cumplimiento-seguridad.md`):**
   - El alumno no puede cambiar su propio rol (`acad_profiles_guard`), ni insertar pagos completados ni progreso falso.
   - Los cambios de rol en `admin/Students.tsx` y matriz en `admin/Permissions.tsx` están protegidos por RLS de administrador en Supabase.
3. **Separación actual de pantallas:**
   - **Consumo del alumno:** `/panel/*`
   - **Operación académica / contenido:** `/docente/*`
   - **Gobierno global / usuarios / pagos / permisos:** `/admin/*`

---

## 5. Criterio para una futura unificación sin romper la app

Cualquier consolidación futura debe partir de los datos reales anteriores y respetar:
1. **No eliminar rutas mientras existan enlaces internos** (usar vistas unificadas o redirecciones limpias).
2. **Conectar `getPermissionsForRole(role)` en un contexto de sesión único** (con caché vía `consultaCacheada`) antes de ocultar/mostrar acciones en UI.
3. **No fusionar `teacher/Students.tsx` (progreso académico) con `admin/Students.tsx` (gestión de cuentas/roles):** comparten nombre en archivo, pero consultan tablas y responden a casos de uso distintos.
4. **Consolidar primero `CourseEdit` + `CourseManage`** a nivel funcional antes de retirar cualquiera de los dos accesos.
