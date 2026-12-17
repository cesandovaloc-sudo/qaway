# Plan de acción: Visibilidad, eliminación de rutas `/v2` y promoción de `NavbarV2` a principal

## Objetivo
Consolidar la arquitectura de navegación y visibilidad pública de `1-qawaylab-web` eliminando el prefijo transitorio `/v2`, promoviendo `NavbarV2` como el `Navbar` único del sitio y depurando `src/config/siteVisibility.js` y `src/router/AppRouter.jsx`.

## Alcance
1. **Promoción de `NavbarV2` a `Navbar` principal (`src/components/layout/Navbar.jsx`):**
   - Consolidar el diseño y comportamiento de `NavbarV2.jsx` en `src/components/layout/Navbar.jsx`, manteniendo `src/pages/14-web-v2/shared/NavbarV2.jsx` como re-export limpio para evitar duplicación de código o ruptura de imports existentes.
   - Filtrar `NAV_LINKS` / `V2_NAV_LINKS` mediante `isRouteEnabled(link.key)` y `isPublicPathAllowed(path)` de `src/config/siteVisibility.js` (removiendo query/hash al validar rutas como `/login?redirect=/academy/app/panel`).
   - Eliminar `/v2/proyectos` y `/v2/hub` de `isTransparentHero`.
2. **Eliminación de rutas `/v2` en `routes.js` y `AppRouter.jsx`:**
   - Actualizar `V2_ROUTES.desarrolloWeb`, `V2_ROUTES.inventario` y `V2_ROUTES.gestorProyectos` a `/landings/desarrollo-web`, `/landings/inventario` y `/landings/gestor-proyectos`.
   - Actualizar enlaces internos en `src/pages/11-Proyectos/ProyectosPage.jsx` para consumir `V2_ROUTES` en lugar de rutas `/v2/*` hardcodeadas.
   - En `src/router/AppRouter.jsx`: montar `<DesarrolloWebV2Page />` en `/landings/desarrollo-web`, mantener `<MondayInventarioLandingPage />` en `/landings/inventario` (sin duplicar ruta) y montar `<GestorProyectosLandingV2Page />` en `/landings/gestor-proyectos`, todos protegidos con `renderPublicPathRoute('landings', ...)`.
   - Eliminar todas las rutas `/v2` y `/v2/*` junto con los helpers `V2BlogArticleRedirect`, `V2BlogCategoryRedirect` y `V2AcademyAppRedirect`.
3. **Depuración de `src/config/siteVisibility.js` y protección en `AppRouter.jsx`:**
   - Mantener `estudio: false`, `recursos: false` y `pruebas: false` (y `academy/bootcamp` bajo `renderRoute('pruebas', ...)`).
   - Retirar de `publicPathAllowList`: `/inicio-v3`, `/recursos`, `/recursos/primeros-flujos-ia`, `/portal/:slug`, `/formularios/test-preparacion-digital`.
   - Asegurar en `publicPathAllowList`: `/academy`, `/academy/app/cursos`, `/update-password`, `/landings/gestor-proyectos`.
   - Envolver `/academy` y `/academy/app/cursos` en `AppRouter.jsx` con `renderRoute('academy', ...)`.
4. **Validación:**
   - Ejecutar `npx tsc --noEmit` en la raíz y `.\node_modules\.bin\tsc.cmd --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json`.
   - Verificar mediante `git grep` que no queden rutas `/v2` en `AppRouter.jsx`, `routes.js`, `ProyectosPage.jsx` ni `Navbar.jsx`.
