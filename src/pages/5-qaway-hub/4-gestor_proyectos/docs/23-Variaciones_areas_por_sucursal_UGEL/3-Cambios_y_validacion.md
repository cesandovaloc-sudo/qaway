# Cambios y Validación: Áreas Propias por Sede

**Fecha:** 2026-12-11
**Módulo:** `4-gestor_proyectos`
**Estado:** implementado y validado con `typecheck`. **No probado en la app.**

## 1. SQL ejecutado

- `supabase/migrations/20261211130000_gp_areas_sede_id.sql`
  **[EJECUTADO Y VALIDADO 2026-12-11]** — `Success. No rows returned`.
- Agrega `gp_areas.sede_id`, índices únicos por ámbito y el trigger
  `trg_gp_areas_parent_ambito` (el padre no puede cruzar empresa ni sede).

## 2. Código

### `src/services/organizacionEscritura.ts`
- Nueva función `clonarAreasBaseASede({ tenantId, sedeId })`:
  - Lee las áreas base de la matriz (`empresa_id = tenantId`, `sede_id IS NULL`).
  - Las copia como filas propias de la sede (`sede_id = sedeId`), con ids nuevos
    y `parent_id` remapeado. Inserta por niveles: padres antes que hijos.
  - Es idempotente: si la sede ya tiene áreas propias, no inserta nada y
    devuelve `yaExistian: true`.
  - Ante un fallo, revierte las filas insertadas y verifica cada borrado.
  - No toca las áreas de la matriz ni de otras sedes.

### `src/services/organizacionJerarquiaLectura.ts`
- `gp_areas` ahora se lee con `sede_id`.
- `UnidadJerarquia` expone `sedeId?: string | null`
  (`null` = área de la matriz).

### `src/modules/configuracion/OrganizacionTab.tsx`
- La lista de **Áreas registradas** de la matriz excluye las áreas propias de
  sedes: solo muestra `sedeId === null`.
- Cada sede muestra un botón **Personalizar áreas** (o **N áreas propias**).
- El botón pide confirmación en línea y llama a `clonarAreasBaseASede`.
- El contador de áreas propias se recarga al entrar y después de copiar.

### `src/modules/configuracion/PermisosTab.tsx`
- Lee `gp_areas.sede_id`.
- La sede principal y la herencia virtual usan solo áreas base
  (`sede_id IS NULL`).
- Si una sede tiene filas propias, el selector de **Área / Unidad** lista esas
  filas en lugar de la herencia virtual.
- Si no tiene filas propias, se mantiene la herencia cuando
  `replicar_estructura_sedes = true`.

## 3. Comportamiento esperado

- La Matriz conserva sus áreas originales.
- Una sede personalizada tiene su propio organigrama de áreas.
- Las demás sedes siguen heredando la estructura base.
- Copiar dos veces a la misma sede no duplica filas.

## 4. Validación ejecutada

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- `npm run typecheck` → EXIT 0.
- No se abrió la app ni se probó el flujo en pantalla.

## 5. Pendiente de verificación manual

1. Entrar a **Organización y Sedes** y pulsar **Personalizar áreas** en una
   sucursal.
2. Confirmar que la Matriz no cambia y que la sucursal muestra sus áreas.
3. En **Permisos**, verificar que el selector de área de esa sede lista las
   áreas copiadas.
4. Verificar que una sede sin personalización sigue heredando la estructura base.

## 6. Regla única de herencia (11-12-2026)

Había dos mecanismos que parecían hacer lo mismo. Quedó así:

- El check **«Heredar la estructura de áreas de la Sede Principal (Paso 1)»** es el
  interruptor global. Guarda `replicar_estructura_sedes` en
  `gp_config_gestion_proyectos.metadata`.
- **Marcado:** cada sede sin áreas propias muestra en Permisos las áreas de la
  matriz. Es herencia virtual: no crea filas en `gp_areas`.
- **Apagado:** la sede no hereda nada. Hay que copiarle áreas.
- **Personalizar áreas** crea la copia editable de **una** sede. La matriz no cambia.
- La **Sede Principal** no muestra el botón: ella es la matriz.
- El botón se llama **Copiar áreas de la matriz** cuando el check está apagado y
  **Personalizar áreas** cuando está marcado. La confirmación explica el estado.

### Corrección de comportamiento

En `PermisosTab.tsx`, la herencia tenía la condición
`replicar && !tieneHijos.has(u.id)`: una sucursal **con anexos** dejaba de heredar
las áreas de la matriz. Se quitó esa condición. Ahora toda sede sin áreas propias
hereda, tenga o no anexos.

## 7. Corrección previa (A2)

La consulta principal de `gp_sedes` en `OrganizacionTab.tsx` no incluía el tipo
`anexo`: los anexos se guardaban pero no aparecían al recargar. Se agregó
`anexo` a esa consulta (commit `fdb867a3`).

## 8. Los dos checks son independientes (11-12-2026)

Antes, marcar un check apagaba el otro. Ese acople se eliminó.

- **«Heredar la estructura de áreas de la Sede Principal (Paso 1)»** = herencia.
  Guarda `replicar_estructura_sedes`. No borra ni la adscripción ni las áreas
  propias de las sedes.
- **«Las sucursales pertenecen a áreas de la Sede Principal»** = adscripción.
  Guarda `vinculo_sede_area` y `area_sucursales_id`. Indica a qué área del Paso 1
  pertenece cada sucursal; no le da áreas a la sede. Ya no apaga la herencia.

### Estados por sede en «Sucursales registradas»

| Cápsula | Color | Cuándo |
|---|---|---|
| `Hereda las N áreas del Paso 1` | verde | Hereda y no tiene áreas propias. `N` es el número de áreas del Paso 1. |
| `N áreas propias` | azul | Tiene copia propia desde la matriz. |
| `Sin áreas asignadas` | ámbar | No hereda y no tiene áreas propias. |
| `Sin áreas en el Paso 1` | ámbar | Hereda, pero el Paso 1 no tiene áreas. |
| `Matriz · N áreas` | azul | Es la Sede Principal. |
| `Área: X` | azul | Está adscrita a un área del Paso 1. |

La cápsula de estado aparece en las dos listas: «Sucursales registradas» (lectura) y
la lista de edición del Paso 2, junto a «Registrada».

En **Permisos**, un aviso ámbar lista las sedes sin áreas asignadas.

### Textos del bloque «Organización de áreas en sucursales»

- El encabezado muestra `Sedes registradas: 4 (1 principal + 3 sucursales)`, para
  que el número no se confunda con las sucursales.
- El contador de adscripción (`N de M adscritas`) solo aparece cuando la
  adscripción está activa. Antes aparecía como `0/3` sin explicación.

### Archivos

- `OrganizacionTab.tsx`: checks sin exclusión mutua, selector de adscripción
  visible con la herencia activa, cápsulas de estado por sede.
- `PermisosTab.tsx`: lista `sedesSinAreas` y la muestra en el panel de integrantes.

### Validación

- `npx tsc --noEmit -p src/pages/5-qaway-hub/4-gestor_proyectos/tsconfig.json` → EXIT 0.
- `npm run typecheck` → EXIT 0.
- No se abrió la app ni se probó el flujo en pantalla.
