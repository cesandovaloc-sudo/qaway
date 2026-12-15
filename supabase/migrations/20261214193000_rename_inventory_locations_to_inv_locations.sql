-- Inventario · M-14 · nomenclatura oficial
-- Renombra la tabla legacy sin copiar ni eliminar datos.
DO $$
BEGIN
  IF to_regclass('public.inventory_locations') IS NOT NULL
     AND to_regclass('public.inv_locations') IS NULL THEN
    ALTER TABLE public.inventory_locations RENAME TO inv_locations;
  ELSIF to_regclass('public.inventory_locations') IS NOT NULL
        AND to_regclass('public.inv_locations') IS NOT NULL THEN
    RAISE EXCEPTION 'Migración detenida: existen inventory_locations e inv_locations simultáneamente';
  END IF;
END $$;

ALTER INDEX IF EXISTS public.inventory_locations_parent_idx RENAME TO inv_locations_parent_idx;

COMMENT ON TABLE public.inv_locations IS
'INVENTARIO · Ubicaciones operativas de la empresa, principalmente almacenes y depósitos. Una fila pertenece a un tenant y puede organizarse jerárquicamente mediante parent_id. No representa sedes del Gestor de Proyectos.';
