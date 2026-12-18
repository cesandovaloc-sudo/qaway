# 20. Redirección de accesos genéricos según el cargo del usuario

**Fecha:** 2026-12-18
**Marco:** `qaway-app-bootstrap`, modo visual **A — conservar estilo actual, mejoras puntuales**.
**Objetivo:** que un docente o un admin de tenant que entra por un enlace genérico de Academy llegue a su panel y no a la vista de estudiante.

---

## 1. Reproducción del bug

Con la cuenta de docente autenticada:

1. Abrir `http://localhost:4100/academy/app/cursos`.
2. Hacer hover sobre `Academy` en el navbar.
3. El submenú mostraba `Mi panel` con `/url: /academy/app/panel`.
4. Al hacer clic se abría una pestaña nueva en `/academy/app/panel`; el shell decía `ACADEMIA · Docente`, pero el control de vista y el contenido eran de **Estudiante**.

**Causa raíz:** los enlaces genéricos (`Acceder`, `Mi panel`, waffle del Hub, switchers y mensajes de credenciales) codificaban la ruta del panel de estudiante. El cargo real del usuario nunca intervene en la decisión: la ruta era estática.

## 2. Decisión técnica

Crear una **entrada neutral** en `/academy/app` que resuelve el destino según `profile.role` de `AuthContext`:

| Cargo (`profile.role`) | Destino |
| --- | --- |
| `admin`, `support` | `/academy/app/admin` |
| `teacher`, `editor` | `/academy/app/docente` |
| `student` (y fallback) | `/academy/app/panel` |
| sin sesión | `/academy/app/cursos` (catálogo público) |

La resolución vive en `RoleAwareHome` dentro de `AcademyRoutes.tsx` y respeta `mode` (`hub` usa rutas absolutas; `standalone` usa rutas relativas). Mientras `AuthContext` está en `loading`, se muestra `PageFallback` para evitar un parpadeo hacia el panel equivocado.

### Invariantes

- **No se alteran deep links explícitos.** Las rutas `/panel/cursos/:slug`, `/docente/...`, `/admin/...` siguen intactas; nadie es redirigido desde una URL que ya indicaba un destino.
- **El primer acceso de un tenant no cambia.** `NewTenantModal` sigue enviando `/login?redirect=/academy/app/admin`; el cambio de contraseña obligatorio conserva ese `redirect`.
- **Sin bucket, tabla, política RLS ni migración nueva.** El fix es de enrutamiento y enlaces únicamente.
- **Sin cambios visuales.** No se tocan tokens, tipografías ni componentes de diseño; solo el `href` de los enlaces y el componente de índice.

## 3. Cambios de código

### Router

- `src/pages/5-qaway-hub/3-academy/src/AcademyRoutes.tsx`
  - Nuevo `RoleAwareHome({ mode })` con la tabla de cargos indicada arriba.
  - `<Route index element={<RoleAwareHome mode={mode} />} />` sustituye al `<Navigate>` fijo a `cursos`.
  - `RedirectToHubAuth` usa `/academy/app` como `redirect` por defecto.

### Enlaces genéricos

| Archivo | Cambio |
| --- | --- |
| `src/components/layout/Navbar.jsx` | `Mi panel` (usuario logueado) → `/academy/app` |
| `src/data/navigation.js` | `Acceder` de Academy → `/login?redirect=/academy/app` |
| `src/pages/14-web-v2/config/routes.js` | `Acceder` de Academy (web v2) → `/login?redirect=/academy/app` |
| `src/pages/auth/LoginPage.jsx` | `APP_ROUTE_BY_SLUG.academia` → `/academy/app` |
| `src/pages/auth/UpdatePasswordPage.jsx` | agregado `academia: '/academy/app'` al mapa post-cambio de clave |
| `src/shared/hub/HubAdminContextControls.tsx` | waffle `Academy` → `/academy/app` |
| `src/pages/5-qaway-hub/HubPage.jsx` | tarjeta `Academy` → `/academy/app` |
| `src/pages/5-qaway-hub/1-crm/src/shared/components/AppSwitcherDropdown.jsx` | switcher `Qaway Academy` → `/academy/app` |
| `src/pages/5-qaway-hub/8-inventario/src/shared/shell/AppSwitcherDropdown.tsx` | switcher `Qaway Academy` → `/academy/app` |
| `3-academy/src/pages/admin/Users.tsx` | credenciales de personal (vista no global) → `/login?redirect=/academy/app`; la vista global de tenants conserva `/academy/app/admin` |
| `3-academy/src/pages/admin/Teachers.tsx` | credenciales de docentes → `/login?redirect=/academy/app` |
| `3-academy/src/pages/admin/TeacherPerformance.tsx` | credenciales de docentes y alumnos → `/login?redirect=/academy/app` |
| `3-academy/src/pages/admin/TeacherDetail.tsx` | credenciales de ficha → `/login?redirect=/academy/app` |
| `3-academy/src/pages/admin/Students.tsx` | credenciales de alumnos → `/login?redirect=/academy/app` |

### Cambios ajenos preservados

`AcademyRoutes.tsx` tenía trabajo concurrente (`TeacherPreviewProvider`, sustitución de `CourseEdit` por `CourseManage`). Se escenificaron solo los tres hunks propios con `git add -p` y los hunks ajenos quedaron en el árbol de trabajo, sin commit ni revert. Tampoco se tocaron `StudentsImportModal.tsx`, `admin/Courses.tsx`, `teacher/CourseManage.tsx`, `teacher/Courses.tsx`, `docs/19-...` ni la migración `20261218120000_core_tenants_protect_features_limits.sql`.

## 4. Validación estática

- `npm run typecheck` → exit `0`.
- `npm run lint` → **0 errores**; 2220 warnings preexistentes en módulos no relacionados con las líneas cambiadas.
- `git diff --cached --check` → sin salida (limpio).
- No se ejecutó `npm run build`, `push`, `reset`, `clean`, `restore` ni `revert`.

La validación funcional con navegador real se documenta en `2-Validacion_E2E.md`.
