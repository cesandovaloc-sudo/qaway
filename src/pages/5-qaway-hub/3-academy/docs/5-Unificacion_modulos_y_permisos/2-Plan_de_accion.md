# 2. Plan de Acción — Unificación de Módulos, Permisos Reales y Handoff

**Fecha:** 2026-12-08  
**Prerrequisito leído:** `1-Diagnostico.md` y `docs/3-Auditoria_rendimiento_video_y_reglas/8-Auditoria-cumplimiento-seguridad.md`.  
**Estado:** Listo para ejecución por el siguiente agente (requiere `"aplica"` si se ejecuta como cambio estructural).

---

## 0. Contexto de partida (trabajo ya aplicado en esta sesión)

Antes de iniciar la unificación funcional, ten en cuenta lo que **ya está implementado y validado con `typecheck` en verde**:

- **Configuración (`src/pages/student/Settings.tsx`) + `src/components/common/AcademySelect.tsx`:**
  - Layout con título fijo, panel secundario izquierdo fijo (`Mi perfil`, `Notificaciones`, `Preferencias`, `Seguridad`, `Integraciones`) y scroll únicamente en la columna derecha.
  - Campos bloqueados en gris por defecto con botón **Editar** (`Pencil`) → **Cancelar** / **Guardar cambios**.
  - Foto de perfil conectada a `y-librerías/services/imageOptimization.js` + bucket `avatars` (`avatars/${uid}.webp`), sincronizando `auth.updateUser`, `public.users` y `acad_profiles` mediante `refreshProfile()` en `AuthContext.tsx`.
  - Teléfono con `src/config/paises.js` y cambio de contraseña con `src/components/auth/UpdatePasswordCard.jsx`.
- **Controles de Admin de Plataforma (`src/components/common/PlatformAdminTopControls.tsx`):**
  - Waffle `Apps` conectado a `1-crm/src/shared/components/AppSwitcherDropdown.jsx`.
  - Selector de marca `Qaway Lab (Global)` conectado a `tenants` y sincronizado con `sessionStorage['qaway.scopedTenant']`.
- **Shell unificado inicial (`src/shared/shell/AcademyShell.tsx` + `useUnifiedAcademyShell.tsx`):**
  - `StudentLayout`, `TeacherLayout` y `AdminLayout` comparten el mismo shell con secciones colapsables (`APRENDIZAJE`, `DOCENCIA`, `ADMINISTRACIÓN`) y `Configuración` en la base del sidebar.
- **Documentación de features (`docs/4-Incorporar_features/`):**
  - `1-Diagnostico.md` y `2-Plan_de_accion.md` para `PresentacionesLive`, Creador unificado con `@tiptap/react` y asistente IA offline (0 tokens en consumo).

---

## 1. Reglas e invariantes obligatorias (no negociables)

1. **No tocar V1 del reproductor:** `Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts` deben permanecer intactos.
2. **No debilitar seguridad de BD:** respetar `acad_profiles_guard`, `acad_can_access_course_material` y las 3 pruebas negativas descritas en `8-Auditoria-cumplimiento-seguridad.md`.
3. **Cero `<iframe>`, CSS Scoped bajo `.academy-app-root`, rutas con `lazy()` y lecturas cacheadas con `consultaCacheada`.**
4. **No perder funcionalidades ni romper enlaces:** toda ruta antigua (`/admin/*`, `/docente/*`) debe seguir funcionando o redirigir de forma transparente a su equivalente unificado.
5. **Validación:** ejecutar siempre `npm run typecheck` (raíz) y `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`. Prohibido `npm run build` salvo orden explícita.

---

## 2. Fases de ejecución

### Fase 0 — Fix de breadcrumb en `AcademyShell.tsx`
- **Archivo:** `src/shared/shell/AcademyShell.tsx` (`isItemActive`).
- **Problema:** las rutas raíz `/academy/app/panel`, `/academy/app/docente` y `/academy/app/admin` no deben hacer match por prefijo (`startsWith(item.to + '/')`), solo match exacto, para evitar que `/academy/app/admin/docentes` muestre `Dashboard` en el breadcrumb.
- **Criterio de aceptación:** en `/academy/app/admin/docentes`, `/academy/app/admin/permisos` y `/academy/app/docente/contenido` el breadcrumb y footer muestran el título exacto del módulo activo.

### Fase 1 — Activar capa real de permisos (`acad_role_permissions`)
- **Archivos:** `src/contexts/AuthContext.tsx` (o nuevo hook `src/hooks/useAcademyPermissions.ts`) consumiendo `getPermissionsForRole(role)` de `src/lib/services/permissions.ts`.
- **Comportamiento:**
  - Cachear con `consultaCacheada(\`acad_perms:\${role}\`, ...)` para no repetir lecturas por módulo.
  - Si `isSuperAdmin(email)` o `role === 'admin'`, todas las llaves (`view_courses`, `create_courses`, `edit_courses`, `publish_courses`, `archive_courses`, `manage_users`, `view_reports`, `manage_roles`) son `true`.
  - Fail-closed si falla la lectura en roles no admin (solo `view_courses`).
- **Criterio de aceptación:** las pantallas consumen `can('create_courses')`, `can('publish_courses')`, `can('manage_users')`, `can('manage_roles')` desde BD en vez de depender únicamente de listas estáticas.

### Fase 2 — Consolidar edición y gestión de Cursos (`CourseEdit` + `CourseManage`)
- **Archivos origen:** `src/pages/admin/Courses.tsx`, `src/pages/admin/CourseEdit.tsx`, `src/pages/admin/CourseNew.tsx`, `src/pages/teacher/Courses.tsx`, `src/pages/teacher/CourseManage.tsx`, `src/pages/teacher/Content.tsx`.
- **Objetivo:**
  1. Unificar la pantalla de detalle de edición de curso para que incluya pestañas: **General y Precios** (antes `CourseEdit`), **Currículo y Contenido** (antes `CourseManage` + `QuizEditor`) y **Estado de Lecciones** (antes `Content`).
  2. La visibilidad/habilitación de campos (ej. publicar/archivar, precio, ver todos los cursos vs solo `instructor_id = user.id`) se controla por permisos (`publish_courses`, `edit_courses`, rol `admin` vs `teacher`/`editor`).
  3. En el sidebar unificado, consolidar bajo un solo módulo **Cursos** con tabs internos según rol/permisos (*Mis Cursos*, *Explorar*, *Gestión de Cursos*).
- **Criterio de aceptación:** un Admin puede crear, editar precio/estado, armar módulos/lecciones/quizzes y publicar un curso sin saltar entre `/admin` y `/docente`.

### Fase 3 — Consolidar Directorio de Personas y Roles/Permisos en Configuración
- **Archivos origen:** `src/pages/admin/Students.tsx`, `src/pages/admin/Teachers.tsx`, `src/pages/admin/Permissions.tsx`, `src/pages/teacher/Students.tsx`, `src/pages/student/Settings.tsx`.
- **Separación correcta:**
  - **No mezclar** `teacher/Students.tsx` (seguimiento académico de avance y evaluaciones por curso) con administración de cuentas.
  - **Unificar** `admin/Students.tsx` (todos los `acad_profiles`) + `admin/Teachers.tsx` (filtro `teacher`/`editor` + métricas de cursos) en una sola vista **Usuarios y Docentes** (`manage_users`).
  - Integrar **Usuarios y Docentes** (`manage_users`) y **Roles y Permisos** (`manage_roles` / `Permissions.tsx`) como pestañas dentro de **Configuración** (`Settings.tsx`) para Admin/Soporte — replicando el patrón de `4-gestor_proyectos/src/modules/configuracion/ConfiguracionView.tsx` — manteniendo redirects o compatibilidad en `/admin/alumnos`, `/admin/docentes` y `/admin/permisos`.

### Fase 4 — Sidebar definitivo (~7–8 ítems reales) y cierre
- **Sidebar objetivo en `useUnifiedAcademyShell.tsx`:**
  1. `Inicio` (resumen de alumno + KPIs globales/docentes según `view_reports`)
  2. `Cursos` (tabs según permisos: *Mis Cursos*, *Explorar*, *Gestión*)
  3. `Rutas de Aprendizaje`
  4. `Certificaciones`
  5. `Recursos`
  6. `Seguimiento y Tareas` *(solo docente/editor/admin: agrupa `teacher/Students` + `TaskReview`)*
  7. `Pagos` *(solo admin/soporte)*
  8. `Configuración` abajo *(con pestañas base para todos + `Usuarios y Docentes` y `Roles y Permisos` según permisos)*
- **Cierre:** registrar `3-Cambios_y_validacion.md` en esta carpeta y actualizar `0-INDICE-Y-BITACORA.md`.
