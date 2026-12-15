-- Controlled first cut: inventory movements has no external store dependency.
ALTER TABLE public.inventory_movements RENAME TO inv_movements;
COMMENT ON TABLE public.inv_movements IS 'Inventario: movimientos inmutables de stock, aislados por tenant.';