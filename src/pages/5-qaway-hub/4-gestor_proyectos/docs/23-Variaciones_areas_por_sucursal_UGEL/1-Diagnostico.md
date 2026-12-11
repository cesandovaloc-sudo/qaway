# Diagnóstico: Variaciones de Áreas y Organigramas por Sucursal / UGEL

**Fecha:** 2026-12-11  
**Módulo:** `4-gestor_proyectos` (Configuración: Organización, Permisos del Equipo)  
**Alcance:** App específica (`4-gestor_proyectos` — `OrganizacionTab.tsx`, `PermisosTab.tsx`) y BD (`public.gp_areas`).  
**Caso de referencia:** Organigrama real de **UGEL Huancayo** (Dirección de UGEL, OCI, Asesoría Jurídica, Gestión Pedagógica, Gestión Institucional, Gestión Adm. Infra. y Equipamiento, Recursos Humanos).

## 1. Situación Actual en Base de Datos

Según la migración `supabase/migrations/20261210190000_gp_areas_y_area_id_sede_miembros.sql`
(ver bloque `22-Separacion_gp_areas_y_sedes/`):

- `public.gp_areas` cuenta con `(id, empresa_id, parent_id, nombre, codigo, orden, metadata)`.
- En el **Paso 1**, los nombres (`nombre` / `alias`) y la jerarquía (`parent_id`) **no están hardcodeados**: el usuario puede renombrar, agregar y reorganizar libremente a nivel de `empresa_id`.
- **Limitación actual:** `gp_areas` **no tiene columna `sede_id`**.
  - Al activar **"Heredar la estructura de áreas de la Sede Principal (Paso 1)"** (`replicar_estructura_sedes: true` en `gp_config_gestion_proyectos.metadata`), todas las sucursales/UGEL proyectan virtualmente (`sedeId::areaId`) la misma lista de áreas base de `empresa_id`.
  - Esto funciona cuando todas las sucursales comparten el mismo organigrama que la matriz, pero impide que una sucursal/UGEL tenga áreas propias o variaciones respecto a la Sede Principal.

## 2. Requerimiento Funcional Pendiente

1. Permitir personalizar la estructura de áreas de **una sucursal/UGEL puntual** (ej. UGEL Huancayo) sin alterar las áreas de la Matriz / Sede Principal.
2. Permitir aplicar cambios o variaciones **a todas las sucursales** sin alterar la Matriz / Sede Principal.
