# Diagnóstico: Invitación y fuga de perfil entre tenants (`connectingperu.online@gmail.com`)

**Fecha:** 2026-12-10  
**Alcance:** Nivel Web / Hub compartido (`invite-user`, `admin-provision-user`, `HubAccessGuard`, `LoginPage`) y App específica (`4-gestor_proyectos` / `PermisosTab.tsx`).

## 1. Evidencia en Base de Datos

Al consultar `auth.users`, `public.users`, `tenant_memberships` y `tenants` para `connectingperu.online@gmail.com` (`user_id: 776189bb-5a4a-4714-8e71-41c0d32dfc4c`):

- **Cuenta original:** creada el `2026-11-23 23:18:52+00` en el tenant **"Prueba Chulls"** (`063933e5-2d14-4b0a-b2d7-ba1070eaae40`) con `role = 'admin'`, `status = 'active'`, `is_default = true`, y `public.users.full_name = 'Diego Sandoval'`.
- **Segunda vinculación:** el `2026-12-10 23:56:48+00` se creó una fila en `tenant_memberships` para **"Constructora Los Olivos"** (`cafdbee3-dcb3-46cc-8d1e-26bb75982189`) con `role = 'viewer'`, `status = 'invited'`, `is_default = false`, `metadata = {}`.

## 2. Causas Raíz Identificadas

1. **Redirección a Inventi (`/hub/inventario`) bajo "Prueba Chulls":**
   - `HubAccessGuard.jsx` únicamente considera membresías con `status = 'active'`. Al estar la nueva membresía en `status = 'invited'`, el único tenant activo del usuario seguía siendo **Prueba Chulls**.
   - Cuando el flujo de login resuelve destino sin `redirect` (o al perderlo), `LoginPage.jsx` (`resolvePostLoginTarget`) consulta las suscripciones de `me.tenant_id` (**Prueba Chulls**) y redirige a `/hub/inventario` (Inventi).

2. **Exposición del nombre "Diego Sandoval" en "Constructora Los Olivos":**
   - `public.users` es una tabla global por `user_id` donde figuraba `full_name = 'Diego Sandoval'`.
   - `invite-user/index.ts` y `admin-provision-user/index.ts` al detectar una cuenta existente creaban la membresía `invited` sin aislar el perfil por tenant (`metadata = {}`).
   - `gpPermisosService.ts` (`listarUsuariosEmpresa`) junto con la política RLS `users_tenant_read` leen directamente `public.users` (`full_name`, `last_name`, `phone`, `email`), mostrando en **Constructora Los Olivos** el nombre que el usuario tenía en **Prueba Chulls**.

## 3. Decisión Arquitectónica

Dado que el modelo operativo actual es **1 usuario = 1 empresa (tenant)**, permitir invitar correos que ya pertenecen a otro tenant introduce riesgos de fuga de datos entre empresas, redirecciones cruzadas a apps de otros tenants y complejidad innecesaria en UX.  
Se decide **bloquear la vinculación de usuarios pertenecientes a otro tenant** en las Edge Functions de alta/invitación y mostrar una alerta clara (sin revelar datos de la otra empresa) en `PermisosTab.tsx`.
