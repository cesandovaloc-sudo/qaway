# 3. Cambios y Validación — Migración `web_*`

**Estado:** **[EJECUTADO Y VALIDADO]** (2026-12-14)  
**Migración:** `supabase/migrations/20261214092100_web_tables_rename_and_rls.sql`  
**Proyecto Supabase:** `qrusdsqgygfolxfrafyd`

## 1. Cambios aplicados

1. **Renombrado**:
   - `posts` → `web_blog_articulos`
   - `blog_comments` → `web_blog_comentarios`
   - `newsletter_subscribers` → `web_suscriptores`
   - `resource_downloads` → `web_descargas_recursos`
2. **Esquema e índices**:
   - `updated_at timestamptz NOT NULL DEFAULT now()` + trigger `BEFORE UPDATE` (`public.set_web_updated_at()`) en las 4 tablas.
   - Trigger `public.enforce_web_blog_comentario_defaults()` en `web_blog_comentarios` para forzar `approved = false` cuando el rol no es `authenticated`.
   - Índices: `idx_web_blog_articulos_status_published`, `idx_web_blog_comentarios_article_approved`, `uq_web_suscriptores_email`, `idx_web_descargas_recursos_resource`.
3. **Hardening RLS**:
   - Eliminadas las políticas legacy abiertas a `anon`/`public` en `web_blog_articulos` (`Allow all operations for anon editor`, `posts_anon_delete_legacy`, `posts_anon_update_legacy`, `posts_anon_write_legacy`).
   - Políticas separadas por operación (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) en las 4 tablas `web_*`, sin `USING (true)` ni `WITH CHECK (true)` en operativas.

## 2. Evidencia de validación en Supabase

- `pg_tables`: `web_blog_articulos`, `web_blog_comentarios`, `web_descargas_recursos`, `web_suscriptores` todas con `rowsecurity = true`.
- `EXPLAIN (ANALYZE, BUFFERS)` como `anon` en `web_blog_articulos WHERE status = 'publicado' ORDER BY published_at DESC LIMIT 10`:
  - `Execution Time: 0.146 ms`
  - `rows=3`, `Rows Removed by Filter: 1` (el filtro RLS `status = 'publicado'` excluye borradores correctamente).
