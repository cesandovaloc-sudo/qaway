# Delegación de organización, nombres de rol y rol inicial

**Fecha:** 2026-12-12
**Módulo:** `4-gestor_proyectos`
**Carpeta:** `src/pages/5-qaway-hub/4-gestor_proyectos/docs/23-Variaciones_areas_por_sucursal_UGEL/`
**Estado:** front implementado y `typecheck` OK. Políticas de delegación ejecutadas y validadas. Trigger de llaves mínimas pendiente. **No probado en la app.**

## 1. Problema

1. **Sin forma de autorizar.** La pestaña **Organización y Sedes** solo se abría para
   `admin`, plataforma o quien tuviera `administrarPermisos`. La base solo dejaba
   escribir `gp_areas` a `owner`/`admin`. Para autorizar a otra persona había que
   hacerla admin de toda la empresa.
2. **Nombres de rol en inglés.** La pantalla de permisos mostraba `Admin`,
   `Admin de empresa` y, en algunos puntos, la clave cruda de la base (`viewer`,
   `guest`).
3. **Rol inicial ambiguo.** Un usuario nuevo nacía con el rol `editor` por defecto,
   y el panel de roles abría con `admin` seleccionado, así que todas las
   capacidades aparecían marcadas.

## 2. Solución: llave `gp.administrar_organizacion`

Sigue el patrón que el módulo ya usa para delegar (`gp.administrar_edt`, etc.):
el admin da la llave a un usuario y ese usuario recibe solo esa tarea.

| Capa | Cambio |
|---|---|
| `services/gpPermisosService.ts` | Llave en `LLAVES_V1`; capacidad `administrarOrganizacion` en la matriz. `admin` y plataforma la tienen siempre. |
| `modules/configuracion/PermisosTab.tsx` | Aparece sola en «Llaves dedicadas (v1)» porque la lista se dibuja desde `LLAVES_V1`. Entrada en el esquema con el grupo nuevo **Organización**. |
| `modules/configuracion/ConfiguracionView.tsx` | La pestaña Organización se abre con `esAdmin || capGp.administrarOrganizacion`. |
| Base (`20261212110000`) | Tres políticas **aditivas** con `gp_empresa_has_permission(empresa_id,'gp.administrar_organizacion')`: `gp_areas`, `gp_sedes` y `gp_config_gestion_proyectos`. |

Las políticas existentes no se tocan: RLS combina por OR. Si se retira la llave,
se borran las tres políticas y no queda rastro.

### Alcance real de la llave

Incluye editar sedes y los dos checks de organización, no solo las áreas. Es el
alcance de la pantalla. **No** incluye: asignar roles, eliminar la empresa ni
permisos de EDT.

## 3. Nombres de rol en español

- `ETIQUETA_ROL` y `etiquetaRol()` en `gpPermisosService.ts`: `admin` →
  **Administrador**, `editor` → **Editor**, `operativo` → **Operativo**,
  `visor`/`viewer` → **Visor**, `guest` → **Invitado**.
- Se usa en `PermisosTab` (selector de rol, cápsula de estado, tabla de roles) y
  en `PerfilTab` (fila «Rol»). La base sigue guardando la clave corta; solo cambia
  lo que ve el usuario.

## 4. Rol inicial de un usuario nuevo

- El formulario de alta abre en **Visor (solo lectura)** (`viewer`), en alta
  individual y en alta por lote.
- La fila nueva del lote también nace en `viewer`.
- Aviso visible: «Nace sin llaves. Se asignan después en la lista de usuarios.»
- El panel de esquema de roles abre en **Visor**, así que no aparece todo marcado.

Un usuario nuevo no trae todas las llaves: el jsonb `permissions` queda vacío y
los checkboxes salen desmarcados.

## 4.1 El rol trae sus llaves mínimas (12-12-2026)

Decisión del responsable: el admin elige un rol y no marca permiso por permiso
(no escala con 100 usuarios). Cada rol trae lo mínimo para cumplir lo que
promete:

| Rol | Llaves que trae al asignarlo |
|---|---|
| Administrador | Todas por rol (`CAPACIDADES_TOTALES`). No usa llaves. |
| Editor | `gp.editar_proyecto` + `gp.administrar_edt` |
| Operativo | Ninguna (crea y edita sus tareas) |
| Visor | Ninguna |

- Front: al cambiar el rol en el panel del usuario, `PermisosTab` reemplaza las
  llaves del borrador por `llavesMinimasDe(rol)`. Las llaves quedan visibles y el
  admin puede quitar o agregar excepciones antes de guardar.
- Base: el trigger `trg_uar_gp_permisos_minimos` (migración `20261212120000`)
  suma las llaves mínimas al insertar la fila de `user_app_roles` de la app
  `gestor-proyectos`. Cubre las altas de los 100 usuarios sin pasar por la UI.
- Solo actúa en `INSERT`: si el admin quita una llave después, no vuelve.
- El esquema de permisos ya refleja la regla: «Editar proyecto» y «Administrar
  estructura EDT» incluyen al rol Editor.

Los usuarios que ya existían no cambian solos: el trigger solo actúa al crear.
El admin los ajusta desde el panel, o se ejecuta un relleno aparte si se decide.

## 5. Verificación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- `npm run typecheck` → EXIT 0.
- Prueba del servicio `gpPermisosService.test.ts`: incluye la capacidad nueva.

### SQL

1. `supabase/migrations/20261212110000_gp_organizacion_llave_delegacion.sql`
   **[EJECUTADO Y VALIDADO 2026-12-12]** — la verificación devolvió las 3 filas con
   `verifica_llave = true`:

   ```
   gp_areas                        gp_areas_manage_organizacion                        ALL  true
   gp_config_gestion_proyectos     gp_config_gestion_proyectos_manage_organizacion      ALL  true
   gp_sedes                        gp_sedes_manage_organizacion                        ALL  true
   ```

   La delegación está viva en la base. No re-ejecutar.

2. `supabase/migrations/20261212120000_gp_permisos_minimos_por_rol.sql`
   **⬜ pendiente de ejecutar.** Debe devolver una fila con
   `trg_uar_gp_permisos_minimos` y la función `gp_permisos_minimos_por_rol`.

## 6. Pendiente de verificación manual

1. Permisos → elegir un usuario → marcar **Administrar organización y sedes** →
   guardar.
2. Entrar con ese usuario: debe ver **Organización y Sedes** y poder crear o
   renombrar un área. No debe ver **Permisos**.
3. Crear un usuario nuevo: debe aparecer como **Visor** y sin llaves marcadas.
4. Revisar que ningún rol se muestre con su clave en inglés.
