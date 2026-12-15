-- F2: compatibility views must not expose direct table privileges to anon.
-- Tenant RLS remains enforced by hub_customers/core_shared_access_links.
REVOKE ALL ON TABLE public.customers FROM anon;
REVOKE ALL ON TABLE public.shared_access_links FROM anon;
REVOKE ALL ON TABLE public.hub_customers FROM anon;
REVOKE ALL ON TABLE public.core_shared_access_links FROM anon;

COMMENT ON VIEW public.customers IS
  'Inventario compatibility view over hub_customers; tenant isolation is enforced on the base table.';
COMMENT ON VIEW public.shared_access_links IS
  'Inventario compatibility view over core_shared_access_links; tenant isolation is enforced on the base table.';
