# 18. Verificación — primer acceso de un tenant con Academy

**Fecha:** 2026-12-18  
**Alcance:** traza del enlace generado al crear un tenant con la app `academia`, hasta la vista final. Sin cambios de código ni de diseño (modo visual A).

## Pregunta

¿El primer acceso de un tenant dirige a la vista principal del administrador del tenant, o cae en docente/estudiante?

## Respuesta

**Sí dirige a la vista principal del administrador del tenant** (`/academy/app/admin`), siempre que se use el enlace que entrega el modal `NewTenantModal` al crear la suscripción. No cae en `/academy/app/docente` ni en `/academy/app/panel`.

## Traza verificada

1. `src/pages/5-qaway-hub/0-panel/components/NewTenantModal.jsx`
   - `HUB_APP_OPTIONS` usa `tenantAppRoute("academia")` para la opción `academia`.
   - `src/pages/5-qaway-hub/0-panel/src/config/routes.js:50` define `TENANT_APP_ROUTES.academia = '/academy/app/admin'`.
   - Tras crear la suscripción, `appRoute = resolvePrimaryAppRoute(ntApps)` (línea 208) y se guarda en `ntSuccess.appRoute` (línea 215).
   - El botón **Copiar link App** construye `${origin}/login?redirect=${appRoute}` (línea 321), es decir `/login?redirect=/academy/app/admin`.
   - El alta usa `admin-provision-user` con `role: "admin"` y `app_slugs: ntApps` (líneas 190–200).

2. `src/pages/auth/LoginPage.jsx`
   - `explicitTarget` acepta el `redirect` (línea 66) y gana sobre el mapeo automático por app (líneas 74–78); el `APP_ROUTE_BY_SLUG.academia = '/academy/app/panel'` **no se usa** en este flujo.
   - La sesión se instala antes de resolver el destino (líneas 193–203), por lo que `supabase.auth.getUser()` ve al usuario.
   - Como el alta marca `must_change_password: true`, el destino pasa a `/update-password?redirect=/academy/app/admin` (líneas 75–76).

3. `src/pages/auth/UpdatePasswordPage.jsx`
   - `resolvePostUpdateTarget` devuelve el `redirect` literal cuando empieza con `/` (líneas 17–19) y navega a él tras el cambio de clave (líneas 86–90). No hay fuerza posterior a `/hub/panel`.

4. `supabase/functions/admin-provision-user/index.ts`
   - Consume `core_user_invites` con `role = 'admin'` y `app_slugs = ['academia', ...]` (línea 156). El trigger `handle_new_user()` inscribe `users.role`, `tenant_memberships.role` y `core_user_app_roles.role` con ese mismo valor (migración `20261214111600_sync_tenant_memberships_handle_new_user.sql`, líneas 26–49).
   - Escribe `user_metadata.must_change_password = true` (línea 171), que es exactamente lo que lee `hasPendingPasswordChange` (`src/components/auth/UpdatePasswordCard.jsx:4–13`).

5. `src/pages/5-qaway-hub/3-academy/src/contexts/AuthContext.tsx`
   - Con `tenant_id` presente, `appRole='admin'` gana en `resolveRole` (líneas 45–49) y produce `profile.role = 'admin'`.

6. `src/pages/5-qaway-hub/3-academy/src/layouts/AdminLayout.tsx`
   - `ALLOWED_ROLES = ['admin', 'support']` (línea 10); el perfil `admin` pasa (línea 52).
   - Si queda pendiente el cambio de clave, él mismo fuerza `/update-password?redirect=/academy/app/admin` (líneas 18–23, 35–36), coherente con el login.
   - `useAuthGuard.ts` también mapea `admin → /academy/app/admin` (líneas 4–10), aunque en este flujo del Hub no interviene: la entrada es la ruta protegida por `AdminLayout`.

## Evidencia en Supabase Central (`qrusdsqgygfolxfrafyd`)

Consulta sobre tenants con suscripción activa de `academia`, cruzando `core_users`, `core_tenant_memberships` y `core_user_app_roles`:

| tenant | rol central | rol membresía | rol en app academia |
|---|---|---|---|
| `prueba-01` | `admin` | `admin` | `admin` |
| `trenta` | `admin` | `admin` | `admin` |
| `trento` | `admin` | `admin` | `admin` |
| `academia-e2e-qaway` (admin) | `admin` | `admin` | `admin` |

Los docentes y alumnos de `academia-e2e-qaway` tienen `editor` y `viewer` respectivamente, por lo que no se produce el cruce de roles.

## Observación secundaria (no corregida)

Existen entradas genéricas que apuntan a `/academy/app/panel` y que **sí** pueden mostrar la vista de estudiante a un administrador si se entra por ahí en vez de por el link de primer acceso:

- `src/pages/auth/LoginPage.jsx:61` — `APP_ROUTE_BY_SLUG.academia = '/academy/app/panel'` (se usa solo cuando no hay `?redirect=` explícito).
- `src/shared/hub/HubAdminContextControls.tsx:39`, `src/pages/5-qaway-hub/HubPage.jsx:76`, `src/components/layout/Navbar.jsx:146`, `src/data/navigation.js:21`, `src/pages/14-web-v2/config/routes.js:32`.
- `src/pages/5-qaway-hub/3-academy/src/pages/admin/Users.tsx:804` y `:1188` — enlace de credenciales fuera de la vista global de tenants.

No se modifican en esta ronda: el requerimiento era verificar el **primer acceso**, que ya es correcto, y el modo visual A pide no tocar rutas ni shell innecesariamente. Queda como propuesta de normalización futura (por ejemplo, mover esas entradas a `/academy/app` con un índice *role-aware*), con revisión de deep links antes de aplicarla.

## Validación E2E ejecutada (2026-12-18)

Credenciales tomadas de `C:\Users\csand\.qaway-e2e\credentials.env` (fuera del repo; **no se copian valores al repositorio**). Sesión `playwright-cli` contra `http://localhost:4100`:

1. `open 'http://localhost:4100/login?redirect=/academy/app/admin'`.
2. Snapshot → textbox de correo, textbox de contraseña y botón `Ingresar al Hub`. Se rechaza el aviso de cookies y se rellenan los campos con `ACADEMY_ADMIN_TENANT_EMAIL` / `ACADEMY_ADMIN_TENANT_PASS` de `academia-e2e-qaway`.
3. Submit → espera de navegación. **URL final: `http://localhost:4100/academy/app/admin`**.
4. Snapshot de la vista final: sidebar `qaway ACADEMY · Administrador`, sección `ADMINISTRACIÓN`, control `Vista: Administrador` y usuario `Admin Tenant E2E ... Administrador`. No aparece ni `/academy/app/docente` ni `/academy/app/panel`.
5. Consola: **0 errores**; 6 warnings preexistentes (2 `Multiple GoTrueClient instances`, 4 de `recharts` por contenedor sin dimensiones).

## Deuda declarada

- No se ejecutaron `build`, `push`, `reset`, `clean`, `restore` ni `revert`. No se tocaron los cambios ajenos de `CapturadorPreviewsPage.css` / `.jsx`.
- El E2E cubre únicamente el primer acceso del admin tenant; el plan completo de `9-Validacion_E2E_Playwright_y_Tenant/` sigue pendiente.
