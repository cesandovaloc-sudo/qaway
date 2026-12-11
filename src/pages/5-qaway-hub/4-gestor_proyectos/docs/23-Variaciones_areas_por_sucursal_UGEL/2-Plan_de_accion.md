# Plan de Acción: Soporte de Áreas Personalizadas por Sucursal / UGEL

**Fecha:** 2026-12-11  
**Módulo:** `4-gestor_proyectos`  
**Carpeta:** `src/pages/5-qaway-hub/4-gestor_proyectos/docs/23-Variaciones_areas_por_sucursal_UGEL/`  
**Estado:** Documentado, sin iniciar. No hay migración aplicada ni cambios de código.

## 1. Migración SQL (Propuesta en borrador — sin ejecutar)

Agregar `sede_id` nullable a `public.gp_areas`:

```sql
ALTER TABLE public.gp_areas
  ADD COLUMN IF NOT EXISTS sede_id uuid NULL REFERENCES public.gp_sedes(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_gp_areas_empresa_sede
  ON public.gp_areas (empresa_id, sede_id);
```

- **`sede_id IS NULL`:** áreas de la Matriz / Sede Principal (y plantilla base heredada por defecto).
- **`sede_id = <uuid>`:** áreas personalizadas de una sucursal o UGEL específica (sobrescriben la herencia virtual para esa sede).

Complementos a definir antes de ejecutar:

- Índice único de negocio por ámbito: `(empresa_id, sede_id, codigo)` (con `sede_id` nullable, usar índice único parcial para las filas de Matriz).
- Validar que `parent_id` no cruce ámbitos (un área de sucursal no debe colgar de un área de Matriz).
- RLS de `gp_areas` debe seguir el patrón InitPlan por `empresa_id` del bloque `22-Separacion_gp_areas_y_sedes/`.
- DDL pendiente de la palabra **"aplica"** del responsable (regla de la casa, §5 del índice).

## 2. Cambios en Frontend (`4-gestor_proyectos`)

1. **`OrganizacionTab.tsx`:**
   - En cada sucursal/UGEL, agregar acción **"Personalizar áreas"** que permita clonar las áreas base (`sede_id IS NULL`) hacia filas propias con `sede_id = <sucursal_id>`, o editar/agregar/renombrar áreas solo para esa sede.
   - Agregar opción **"Aplicar variación a todas las sucursales"** (actualiza/crea filas con `sede_id` de sucursales sin tocar las filas `sede_id IS NULL` de la Matriz).
2. **`PermisosTab.tsx`:**
   - Al construir `unidadesArea` para una sucursal: si existen filas en `gp_areas` con `sede_id = u.id`, usar esas filas personalizadas; si no existen y `replicar_estructura_sedes = true`, mantener la herencia virtual desde las áreas base (`sede_id IS NULL`).

## 3. Validación

- Probar con una sucursal personalizada (ej. UGEL Huancayo) y verificar que:
  - La Matriz mantiene intactas sus áreas originales.
  - Las demás UGEL sin personalización siguen heredando la estructura base.
  - La asignación en `gp_sede_miembros` (`sede_id`, `area_id`) apunta correctamente al `area_id` personalizado.

## 4. Relación con otros bloques

- `21-Separacion_tipo_codigo_sede_y_area/` y `22-Separacion_gp_areas_y_sedes/`: origen de `gp_areas` separada de `gp_sedes`. Este bloque es la extensión natural cuando una sede necesita su propio organigrama.
- `13-Migracion_territory_ugel_monitoring_a_gp/`: reportes de avance por UGEL que consumirían estas áreas personalizadas.
- Sin impacto en el Hub: todo el cambio vive en `public.gp_areas` y en `4-gestor_proyectos`.
