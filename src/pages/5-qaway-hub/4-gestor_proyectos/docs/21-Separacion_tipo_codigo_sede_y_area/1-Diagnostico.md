# Diagnóstico · Separación estructural de Sedes (`Paso 1`) y Áreas (`Paso 2`) en `gp_sedes`

## Problema observado
Al guardar la estructura organizacional en **Paso 2**, las áreas del organigrama (`Grupo / Holding (raíz)`, `Directorio`, `Gerencia General`, `Gerencia Comercial`, `Gerencia de Operaciones`, `Obra`, etc.) aparecían listadas dentro de **Paso 1 (`Alcance de Sedes`)** como `Sucursal 1` y `Sub-sede`.

## Causa raíz
1. Tras `20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql`, tanto las **sedes físicas** como las **áreas organizacionales** se almacenan en `public.gp_sedes`, diferenciadas por `tipo_codigo` (FK a `gp_tipos_sede_c`).
2. `organizacionEscritura.ts` (`mapearTipoCodigoSede`) y `gestorOrganizacionService.ts` (`TIPO_CODIGO_POR_UNIDAD`) mapeaban áreas a `'oficina'` y a `'sede_operativa'` (`obra`), colisionando con las sucursales físicas de Paso 1 que también usaban `'sede_operativa'`.
3. `OrganizacionTab.tsx` (`cargarEstado`, consulta `sRes` de Paso 1) consultaba `gp_sedes` sin filtrar por `tipo_codigo`, trayendo también todas las áreas del Paso 2.

## Modelo objetivo
- **Paso 1 (Sedes físicas):** exclusivamente `tipo_codigo IN ('sede_principal', 'sucursal')`. Se retira el término ambiguo `'sede_operativa'`.
- **Paso 2 (Áreas del organigrama):** exclusivamente `tipo_codigo = 'area'` (manteniendo `metadata.origen_unit_type` para iconografía/nivel cuando aplique).
