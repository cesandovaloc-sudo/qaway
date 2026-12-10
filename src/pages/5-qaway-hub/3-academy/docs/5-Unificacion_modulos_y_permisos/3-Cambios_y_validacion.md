# 3. Cambios y Validación — Unificación de Módulos y Permisos (Academy)

**Fecha:** 2026-12-08  
**Módulo:** `src/pages/5-qaway-hub/3-academy/`  
**Rama:** `main-web`  
**Estado:** Fases 0 → 4 ejecutadas. `npm run typecheck` y `tsc -p 3-academy/tsconfig.json` en verde. No se ejecutó `npm run build`.

---

## 1. Resumen de cambios

### Fase 0 — Fix de breadcrumb en `AcademyShell.tsx`
- **Archivo:** `src/shared/shell/AcademyShell.tsx` (`isItemActive`).
- **Cambio:** las rutas raíz `/academy/app/panel`, `/academy/app/docente` y `/academy/app/admin` ahora solo coinciden de forma exacta; no capturan subrutas hermanas.
- **Efecto:** en `/academy/app/admin/docentes`, `/academy/app/admin/permisos` y `/docente/contenido` el breadcrumb/footer muestra el título exacto del módulo activo.

### Fase 1 — Capa real de permisos (`acad_role_permissions`)
- **Nuevo archivo:** `src/hooks/useAcademyPermissions.ts`.
- **Comportamiento:**
  - Admin de plataforma / super admin → todas las llaves (`view_courses`, `create_courses`, `edit_courses`, `publish_courses`, `archive_courses`, `manage_users`, `view_reports`, `manage_roles`) en `true`.
  - Otros roles → lectura de `acad_role_permissions` cacheada por rol con `consultaCacheada('acad_perms:${role}', ...)`.
  - Fail-closed: si falla la lectura en roles no admin, solo `view_courses`.
- **Integración:** `useAcademyPermissions` se consume en `StudentLayout`, `TeacherLayout` y `AdminLayout`, pasando `permissions` a `buildUnifiedAcademyShell`.

### Fase 2 — Consolidación de edición de cursos (`CourseEdit` + `CourseManage`)
- **Archivo:** `src/pages/admin/CourseEdit.tsx`.
- **Cambio:** se agregaron pestañas **General y Precios** (formulario existente) y **Currículo y Contenido** (renderiza `CourseManage` envuelto en `TeacherPreviewProvider`).
- **Efecto:** un Admin puede editar metadatos/precio/estado y armar módulos/lecciones/quizzes/recursos en una sola pantalla (`/admin/cursos/:slug/editar`), sin saltar a `/docente`.
- **Compatibilidad:** rutas antiguas (`/docente/cursos/:slug`) siguen funcionando; `CourseManage` se reutiliza sin duplicar lógica.

### Fase 3 — Directorio de personas y permisos en Configuración
- **Archivo:** `src/pages/student/Settings.tsx`.
- **Cambio:** para usuarios `admin`/`support` (o super admin) se agrega la sección **Administración** en el subnav de Configuración, que embebe `admin/Students.tsx` (Usuarios y Docentes) y `admin/Permissions.tsx` (Roles y Permisos) vía `React.lazy` + `Suspense`.
- **Compatibilidad:** `/admin/alumnos`, `/admin/docentes` y `/admin/permisos` siguen resolviendo; `teacher/Students.tsx` (seguimiento académico) no se mezcló con la gestión de cuentas.

### Fase 4 — Sidebar gobernado por permisos
- **Archivo:** `src/shared/shell/useUnifiedAcademyShell.tsx`.
- **Cambio:** `buildUnifiedAcademyShell` acepta `permissions` y expone `can(key)`. Los ítems de administración se filtran por `manage_users` (Usuarios/Docentes) y `manage_roles` (Permisos). Categorías se incluye en el bloque de administración.
- **Efecto:** el menú se adapta a las capacidades reales de `acad_role_permissions` en vez de depender únicamente de `ALLOWED_ROLES`.

---

## 2. Invariantes respetados

- `Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts` (V1 del reproductor) **no se tocaron**.
- Cero `<iframe>` nuevo; CSS scoped bajo `.academy-app-root` se mantiene.
- RLS/triggers de BD (`acad_profiles_guard`, `acad_can_access_course_material`) y seguridad de `Settings.tsx` / `PlatformAdminTopControls.tsx` **no se debilitaron**.
- Rutas existentes (`/admin/*`, `/docente/*`) siguen funcionando (compatibilidad mantenida).

---

## 3. Validación

- `npm run typecheck` (raíz) → **verde** (tsc raíz + tsc crm).
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` → **verde**.
- No se ejecutó `npm run build` (prohibido salvo autorización).

---

## 4. Deuda pendiente / seguimiento

- `teacher/Students.tsx` (seguimiento académico) y `teacher/TaskReview.tsx` siguen como rutas separadas; agrupación visual "Seguimiento y Tareas" queda como mejora futura sin romper rutas.
- La unificación completa de `teacher/Students` en el sidebar (Fase 4 completa) se mantiene compatible; no se eliminaron rutas.
- Validación manual en navegador (click-through) no se realizó; se recomienda verificar pestañas de CourseEdit y sección Administración en Settings.

---

## 5. Archivos modificados

- `src/shared/shell/AcademyShell.tsx`
- `src/hooks/useAcademyPermissions.ts` (nuevo)
- `src/shared/shell/useUnifiedAcademyShell.tsx`
- `src/layouts/StudentLayout.tsx`
- `src/layouts/TeacherLayout.tsx`
- `src/layouts/AdminLayout.tsx`
- `src/pages/admin/CourseEdit.tsx`
- `src/pages/student/Settings.tsx`
- `docs/5-Unificacion_modulos_y_permisos/3-Cambios_y_validacion.md` (este archivo)
- `docs/0-INDICE-Y-BITACORA.md` (actualizado)