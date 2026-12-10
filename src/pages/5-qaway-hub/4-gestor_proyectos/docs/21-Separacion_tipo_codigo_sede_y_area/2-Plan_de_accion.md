# Plan de Acción · Separación `sede_principal` / `sucursal` vs `area`

1. **Base de datos (ejecutar primero en Supabase SQL Editor):**
   - Aplicar `propuesta_separacion_sede_area.sql`:
     - Registrar `'sucursal'` y `'area'` en `public.gp_tipos_sede_c`.
     - Migrar en `public.gp_sedes` las áreas de organigrama (`tipo_codigo = 'oficina'` o filas de Paso 2 con `metadata ? 'plantilla'` / `metadata ? 'origen_gestor_unidad_id'`) a `tipo_codigo = 'area'`.
     - Migrar las sedes físicas existentes (`tipo_codigo = 'sede_operativa'` sin marca de plantilla) a `tipo_codigo = 'sucursal'`.
2. **Servicios (`organizacionEscritura.ts` y `gestorOrganizacionService.ts`):**
   - Unificar el mapeo de escritura de Paso 2 para que toda área organizacional se inserte con `tipo_codigo = 'area'`.
3. **UI (`OrganizacionTab.tsx`):**
   - Paso 1 consulta en SQL `.in('tipo_codigo', ['sede_principal', 'sucursal', 'sede_operativa'])` (compatible durante y después de la migración) y crea/elimina sucursales con `tipo_codigo = 'sucursal'`.
   - Paso 2 filtra las sedes físicas (`sede_principal`, `sede_operativa`, `sucursal`).
4. **Validación:**
   - `npm run typecheck` sin errores.
   - Una vez ejecutado el SQL en Supabase, registrar el archivo final en `supabase/migrations/` y marcar como **[EJECUTADO Y VALIDADO]** en `3-Cambios_y_validacion.md`.
