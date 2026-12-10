# 2. Plan de Acción y Propuesta SQL — `public.gp_seguimiento_sedes`

## Objetivo
Reemplazar `public.territory_ugel_monitoring` por una tabla general multi-tenant (`public.gp_seguimiento_sedes`) que reutilice **`gp_proyectos`**, **`gp_nodos_edt`**, **`gp_sedes`** y **`gp_personas`**, sirviendo a cualquier reporte de avance por sede/unidad y paquete de trabajo/hito (no exclusivo de MINEDU).

---

## Separación de Alcance
1. **Nivel BD (`supabase/migrations/` — borrador sin ejecutar):**
   - Crear `public.gp_seguimiento_sedes` con FKs a `tenants(id)`, `gp_proyectos(id)`, `gp_nodos_edt(id)`, `gp_sedes(id)` y `gp_personas(id)`.
   - Reemplazar columnas rígidas (`phase1_*`, `phase2_*`, `drive_*`, `directions`) por estructuras genéricas tipadas en JSONB (`etapas` y `areas_revision`) + métricas estándar (`estado`, `avance_pct`, `observacion`).
   - Aplicar RLS estándar `gp_*` (`gp_is_platform_admin()` + `gp_empresa_has_role(...)` + validación de pertenencia de `sede_id` y `proyecto_id` a `empresa_id`).
   - En fase de cutover posterior: migrar registros existentes y ejecutar `DROP TABLE public.territory_ugel_monitoring`.
2. **Nivel App (`13-Gestor_Proyectos`):**
   - Sustituir `territoryMonitoringService.ts` por `gpSeguimientoSedesService.ts` leyendo `gp_seguimiento_sedes` + `gp_sedes` + `gp_nodos_edt`.
   - Mantener compatibilidad visual de `TerritoryReporterV2View.tsx` y `ReporteAvanceUgelModal.tsx` parametrizando las columnas de `etapas` y `areas_revision` desde la configuración del proyecto/tenant.

---

## Borrador SQL Propuesto (NO EJECUTADO)

```sql
-- Propuesta borrador: tabla general multi-tenant de seguimiento por sede y nodo EDT
CREATE TABLE IF NOT EXISTS public.gp_seguimiento_sedes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  proyecto_id uuid NOT NULL REFERENCES public.gp_proyectos(id) ON DELETE CASCADE,
  nodo_edt_id uuid NOT NULL REFERENCES public.gp_nodos_edt(id) ON DELETE CASCADE,
  sede_id uuid NOT NULL REFERENCES public.gp_sedes(id) ON DELETE RESTRICT,
  responsable_id uuid REFERENCES public.gp_personas(id) ON DELETE SET NULL,
  estado text NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'en_proceso', 'completado', 'observado')),
  avance_pct numeric(5,2) NOT NULL DEFAULT 0
    CHECK (avance_pct >= 0 AND avance_pct <= 100),
  -- Etapas/entregables configurables por proyecto (ej. fase_1, drive, fase_2, revision_cliente)
  etapas jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Semáforo por área/dirección orgánica del tenant (clave => estado)
  areas_revision jsonb NOT NULL DEFAULT '{}'::jsonb,
  observacion text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_gp_seguimiento_sedes_activo
  ON public.gp_seguimiento_sedes (empresa_id, proyecto_id, nodo_edt_id, sede_id)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_gp_seguimiento_sedes_consulta
  ON public.gp_seguimiento_sedes (empresa_id, proyecto_id, nodo_edt_id)
  WHERE is_deleted = false;

CREATE INDEX IF NOT EXISTS idx_gp_seguimiento_sedes_sede
  ON public.gp_seguimiento_sedes (sede_id)
  WHERE is_deleted = false;

-- RLS estándar gp_*
ALTER TABLE public.gp_seguimiento_sedes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "gp_seguimiento_sedes_select_empresa" ON public.gp_seguimiento_sedes;
CREATE POLICY "gp_seguimiento_sedes_select_empresa"
  ON public.gp_seguimiento_sedes FOR SELECT TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_empresa_has_role(
      empresa_id,
      ARRAY['admin'::text, 'editor'::text, 'operativo'::text, 'viewer'::text]
    )
  );

DROP POLICY IF EXISTS "gp_seguimiento_sedes_insert_empresa" ON public.gp_seguimiento_sedes;
CREATE POLICY "gp_seguimiento_sedes_insert_empresa"
  ON public.gp_seguimiento_sedes FOR INSERT TO authenticated
  WITH CHECK (
    public.gp_is_platform_admin()
    OR (
      public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text, 'operativo'::text])
      AND EXISTS (
        SELECT 1 FROM public.gp_sedes s
        WHERE s.id = sede_id
          AND s.empresa_id = gp_seguimiento_sedes.empresa_id
          AND s.is_deleted = false
      )
      AND EXISTS (
        SELECT 1 FROM public.gp_proyectos p
        WHERE p.id = proyecto_id
          AND p.empresa_id = gp_seguimiento_sedes.empresa_id
          AND p.is_deleted = false
      )
    )
  );

DROP POLICY IF EXISTS "gp_seguimiento_sedes_update_empresa" ON public.gp_seguimiento_sedes;
CREATE POLICY "gp_seguimiento_sedes_update_empresa"
  ON public.gp_seguimiento_sedes FOR UPDATE TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text, 'operativo'::text])
  )
  WITH CHECK (
    public.gp_is_platform_admin()
    OR (
      public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text, 'operativo'::text])
      AND EXISTS (
        SELECT 1 FROM public.gp_sedes s
        WHERE s.id = sede_id
          AND s.empresa_id = gp_seguimiento_sedes.empresa_id
          AND s.is_deleted = false
      )
      AND EXISTS (
        SELECT 1 FROM public.gp_proyectos p
        WHERE p.id = proyecto_id
          AND p.empresa_id = gp_seguimiento_sedes.empresa_id
          AND p.is_deleted = false
      )
    )
  );

DROP POLICY IF EXISTS "gp_seguimiento_sedes_delete_empresa" ON public.gp_seguimiento_sedes;
CREATE POLICY "gp_seguimiento_sedes_delete_empresa"
  ON public.gp_seguimiento_sedes FOR DELETE TO authenticated
  USING (
    public.gp_is_platform_admin()
    OR public.gp_empresa_has_role(empresa_id, ARRAY['admin'::text, 'editor'::text])
  );
```
