# 1. Diagnóstico — Invitaciones Multi-Tenant (`invited`) y Clave DNI por País

**Fecha:** 2026-12-03  
**Rama:** `main-web` (`c3611274`)  
**Alcance:**
- **Nivel Web / BD compartida:** `supabase/migrations/20261203000000_users_read_tenant_memberships.sql`, `supabase/functions/admin-provision-user/index.ts`, `supabase/functions/invite-user/index.ts`, `src/config/paises.js`.
- **Nivel App específica (`13-Gestor_Proyectos`):** `PermisosTab.tsx`, `SelectEstilizado.tsx`, `gpPermisosService.ts`, `NotificationPopover.tsx`.

## Hallazgos
1. `admin-provision-user` devolvía `already_exists` cuando el correo ya existía en otro tenant en lugar de vincularlo vía `tenant_memberships`.
2. Al vincular un usuario existente, se insertaba en `status = 'active'` sin requerir aceptación previa ni notificarle en la campanita de GP.
3. `users_tenant_read` y `listarUsuariosEmpresa()` filtraban solo por `users.tenant_id`, ocultando a miembros multi-tenant en su segunda empresa.
4. El formulario de `PermisosTab` tenía campos marcados como opcionales, `Por correo` antes que `Invitación directa`, textos en negrita dentro de `SelectEstilizado` y saltos de fila en `Varios usuarios`.
