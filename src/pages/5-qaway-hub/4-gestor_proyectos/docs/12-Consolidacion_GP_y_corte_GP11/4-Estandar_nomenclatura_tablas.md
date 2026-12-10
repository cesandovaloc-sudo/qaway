# 4. Estándar de Nomenclatura de Tablas (T5)

**Fecha:** 2026-12-02  
**Alcance:** Nivel Web / BD compartida y aplicaciones del Hub (`13-Gestor_Proyectos`, CRM, etc.).

## Regla de Nomenclatura
1. **Catálogos propios de aplicación:** `<app>_<entidad>_c`
   - Ejemplos en GP (`gp_`): `gp_estados_proyecto_c`, `gp_prioridades_c`, `gp_tipos_archivo_c`, `gp_tipos_reunion_c`.
2. **Tablas de negocio exclusivas de aplicación:** `<app>_<entidad>`
   - Ejemplos en GP (`gp_`): `gp_proyectos`, `gp_nodos_edt`, `gp_sedes`, `gp_sede_miembros`, `gp_personas`, `gp_equipos`, `gp_config_gestion_proyectos`, `gp_proyecto_unidades_r`.
3. **Tablas compartidas de plataforma (nombre limpio, sin prefijo de app):**
   - Ejemplos protegidos (no renombrar): `leads`, `tenants`, `users`, `profiles`, `app_catalog`, `tenant_app_subscriptions`, `user_app_roles`, `identity_memberships`, `user_invites`.

## Regla de Aislamiento
- Ningún módulo de `13-Gestor_Proyectos` debe consultar tablas de dominio de otras apps (`products`, `sales`, `quotations`, `purchase_orders`).
- El portal público `5-gestor-de-proyectos` se mantiene aislado como lector público (Opción A); si se conecta a Supabase en el futuro, leerá exclusivamente de `gp_proyectos` / `gp_nodos_edt` públicos.
