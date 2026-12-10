# 2. Plan de Acción — Consolidación de Gestor de Proyectos

**Orden de ejecución por entregas (con aprobación explícita):**

- **T1 (Nivel Web — `src/router/AppRouter.jsx`):** Cortar las rutas vivas de GP 11 (`/hub/proyectos/*`, `/hub/proyectos`, `hub/proyectos/*`, `hub/proyectos`, `LegacyGestorVerdeRedirect`, `/hub/gestor_proyecto_eliminar`) redirigiendo a `/hub/gestor_proyectos` y eliminar el import `GestorProyectoEliminarPage`.
- **T2 (Nivel App GP 11):** Auditar consumidores de los 21 servicios en `11-gestor-de-proyectos/src/services/` sin borrar archivos. *(Completado)*
- **T3 (Nivel App GP 11 — entrega posterior):** Eliminar únicamente los 4 servicios muertos detectados en T2 (`categoryService.ts`, `movementService.ts`, `pricingRulesService.ts`, `productPriceService.ts`). No tocar `projectsService.ts` ni lo usado por el portal.
- **T4 (Nivel App 5 — Portal):** Definir si `5-gestor-de-proyectos` se mantiene como lector de `gp_proyectos` o se porta a `13-Gestor_Proyectos`. No borrar sin plan.
- **T5 (Estándar documental):** Documentar la regla de nomenclatura de tablas (`<app>_<entidad>_c` catálogos, `<app>_<entidad>` negocio exclusivo, nombre limpio para compartidas).
