# Cambios realizados y validación

## Cambios aplicados

1. **Promoción de `NavbarV2` a `Navbar` principal:**
   - [Navbar.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/components/layout/Navbar.jsx): Se consolidó el diseño, estados (`light`, `dark`, `transparent`, `brand`) y lógica de sesión de `NavbarV2` en el `Navbar` principal, con fallbacks en variables CSS (`--qw2-primary`, `--qw2-primary-hover`, `--qw2-border-light`) para compatibilidad con páginas que montan `<Layout />` fuera de `.qw-v2`.
   - Se filtran `NAV_LINKS` y sus subitems con `isRouteEnabled(link.key)` e `isPublicPathAllowed(path)` (removiendo query/hash previo a la validación), conservando la transformación `Acceder` → `Mi panel` cuando existe sesión activa.
   - Se eliminaron `'/v2/proyectos'` y `'/v2/hub'` de `isTransparentHero`.
   - [NavbarV2.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/14-web-v2/shared/NavbarV2.jsx): Convertido en re-export limpio (`export { default, NavbarProvider, useSetNavbarVariant } from '@/components/layout/Navbar'`) sin duplicación de lógica.

2. **Eliminación de rutas `/v2` en `routes.js`, `ProyectosPage.jsx` y `AppRouter.jsx`:**
   - [routes.js](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/14-web-v2/config/routes.js): `V2_ROUTES.inventario` → `'/landings/inventario'`, `V2_ROUTES.desarrolloWeb` → `'/landings/desarrollo-web'`, `V2_ROUTES.gestorProyectos` → `'/landings/gestor-proyectos'`. Se exportó `NAV_LINKS` (manteniendo `V2_NAV_LINKS` como alias compatible) y se corrigió la clave `sistemasDigitales` para coincidir con `routeVisibility`.
   - [ProyectosPage.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/11-Proyectos/ProyectosPage.jsx): Actualizadas las rutas de `categories` de `'/v2/landings/desarrollo-web'` y `'/v2/sistemas-digitales'` a `V2_ROUTES.desarrolloWeb` y `V2_ROUTES.sistemasDigitales`.
   - [AppRouter.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/router/AppRouter.jsx):
     - `/landings/desarrollo-web` monta `<DesarrolloWebV2Page />` protegido con `renderPublicPathRoute('landings', ...)`.
     - `/landings/inventario` mantiene `<MondayInventarioLandingPage />` sin duplicar ruta, protegido con `renderPublicPathRoute('landings', ...)`. Se retiró el import lazy sin uso `InventarioLandingV2Page`.
     - `/landings/gestor-proyectos` monta `<GestorProyectosLandingV2Page />` protegido con `renderPublicPathRoute('landings', ...)`.
     - Eliminadas todas las rutas `/v2` y `/v2/*` y los helpers `V2BlogArticleRedirect`, `V2BlogCategoryRedirect` y `V2AcademyAppRedirect`.

3. **Depuración de `siteVisibility.js` y protección en `AppRouter.jsx`:**
   - [siteVisibility.js](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/config/siteVisibility.js): Se mantienen apagadas `estudio: false`, `recursos: false`, `pruebas: false`.
   - Retiradas de `publicPathAllowList`: `'/inicio-v3'`, `'/recursos'`, `'/recursos/primeros-flujos-ia'`, `'/portal/:slug'`, `'/formularios/test-preparacion-digital'`.
   - Aseguradas en `publicPathAllowList`: `'/academy'`, `'/academy/app/cursos'`, `'/update-password'`, `'/landings/gestor-proyectos'`.
   - [AppRouter.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/router/AppRouter.jsx): `/academy` y `/academy/app/cursos` envueltos con `renderRoute('academy', ...)`; `academy/bootcamp` se mantiene bajo `renderRoute('pruebas', ...)`.

## Validación ejecutada

- `npx tsc --noEmit` (raíz): **OK (exit code 0, sin errores)**.
- `.\node_modules\.bin\tsc.cmd --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`: **OK (exit code 0, sin errores)**.
- `git grep -n "/v2" src/router/AppRouter.jsx src/pages/14-web-v2/config/routes.js src/pages/11-Proyectos/ProyectosPage.jsx src/components/layout/Navbar.jsx`: **OK** — cero rutas `/v2` restantes (únicamente la ruta estática `/landings/jessica-ramirez/v2`).

## Deuda inmediata — Enrutamiento de tarjetas del Hub hacia Landings

- En [HubPage.jsx](file:///c:/LEO/EMPRESAS/QAWAY%20LAB/1-QawayLab-Digital/1-qawaylab-web/src/pages/5-qaway-hub/HubPage.jsx), las tarjetas de `/hub` apuntan temporalmente de forma directa a `route.path` (`/hub/...`, `/academy/app/panel`) mediante `const targetPath = route.path`.
- Se conservan las propiedades `landingPath` en los objetos de `routes` y la lógica previa comentada con `// TODO(deuda-inmediata): activar landingPath cuando las landings comerciales estén listas` hasta que se terminen y aprueben las landings comerciales de cada app (`Inventario`, `Gestor de Proyectos`, `Academy`, etc.).
