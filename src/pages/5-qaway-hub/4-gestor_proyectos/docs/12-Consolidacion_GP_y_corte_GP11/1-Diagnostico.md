# 1. Diagnóstico — Consolidación de Gestor de Proyectos y Corte de GP 11

**Fecha:** 2026-12-02  
**Rama:** `main-web` (base `151aeb95`)  
**Alcance:**
- **Nivel Web / BD compartida:** Enrutamiento en `src/router/AppRouter.jsx` y tablas compartidas/migraciones en `supabase/migrations/`.
- **Nivel App específica:** `src/pages/5-qaway-hub/13-Gestor_Proyectos` (app oficial) vs. `11-gestor-de-proyectos` (v1 marcada para eliminar) y `5-gestor-de-proyectos` (portal del cliente).

## Hallazgos verificados
1. **Convivencia de 3 copias:**
   - `11-gestor-de-proyectos` estaba montada en `AppRouter.jsx` bajo `/hub/proyectos/*`, `/hub/proyectos`, `hub/proyectos/*`, `hub/proyectos` (`GestorProyectoEliminarPage`).
   - `13-Gestor_Proyectos` es la app oficial en `/hub/gestor_proyectos/*`.
   - `5-gestor-de-proyectos` sirve el portal del cliente (`portal/:slug`, `proyectos/recorrido/:slug`, `hub/gestor-proyectos/:serviceType/:projectSlug`).
2. **Clon de inventario en GP 11 (`src/services/`):**
   - Contiene 21 archivos de servicios (20 heredados del clon de inventario/tienda + `projectsService.ts`).
   - **4 servicios 100% muertos (0 imports fuera de `services/`):** `categoryService.ts`, `movementService.ts`, `pricingRulesService.ts`, `productPriceService.ts`.
   - **16 servicios de inventario/auth** solo consumidos internamente por páginas/hooks de GP 11.
   - **1 servicio propio:** `projectsService.ts` (no tocar).
3. **Limpieza de GP 13:**
   - `13-Gestor_Proyectos/src` no tiene referencias a tablas `products`, `sales`, `quotations`, `purchase_orders`.
4. **Cutover `gp_sedes` y `gp_sede_miembros`:**
   - Ya aplicado y validado en Supabase (`20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql`).
