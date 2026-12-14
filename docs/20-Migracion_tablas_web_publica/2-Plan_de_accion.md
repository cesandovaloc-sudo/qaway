# 2. Plan de Acción — Migración y hardening `web_*`

## Acciones a ejecutar en Supabase (`public`)

1. **Renombrado de tablas existentes**:
   - `ALTER TABLE public.posts RENAME TO web_blog_articulos;`
   - `ALTER TABLE public.blog_comments RENAME TO web_blog_comentarios;`
   - `ALTER TABLE public.newsletter_subscribers RENAME TO web_suscriptores;`
   - `ALTER TABLE public.resource_downloads RENAME TO web_descargas_recursos;`

2. **Columnas estándar e índices**:
   - Agregar `updated_at timestamptz NOT NULL DEFAULT now()` en `web_blog_comentarios`, `web_suscriptores` y `web_descargas_recursos`.
   - Crear/asegurar función y trigger `BEFORE UPDATE` para `updated_at` en las 4 tablas `web_*`.
   - Crear índices de rendimiento:
     - `web_blog_articulos (status, published_at DESC)`
     - `web_blog_comentarios (article_id, approved, created_at DESC)`
     - `UNIQUE` en `web_suscriptores (lower(email))`
     - `web_descargas_recursos (resource_id, created_at DESC)`

3. **Políticas RLS y seguridad (`qaway-app-bootstrap` / `security-audit`)**:
   - **`web_blog_articulos`**: eliminar políticas legacy (`Allow all operations for anon editor`, `posts_anon_*`, `posts_staff_all`, `posts_public_read`). Crear:
     - `web_blog_articulos_public_select`: `SELECT` para `anon, authenticated` con `USING (status = 'publicado')`.
     - `web_blog_articulos_auth_select`, `web_blog_articulos_auth_insert`, `web_blog_articulos_auth_update`, `web_blog_articulos_auth_delete`: políticas separadas `TO authenticated` con `(select auth.role()) = 'authenticated'`.
   - **`web_blog_comentarios`**:
     - Trigger `BEFORE INSERT` que fuerce `NEW.approved := false` cuando `auth.role() <> 'authenticated'`.
     - `SELECT` público solo cuando `approved = true`; gestión completa (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) `TO authenticated`.
     - `INSERT` controlado para `anon` validando campos no vacíos y `approved = false`.
   - **`web_suscriptores` y `web_descargas_recursos`**:
     - `SELECT`, `UPDATE`, `DELETE` exclusivos `TO authenticated`.
     - `INSERT` para `anon, authenticated` validando `email` no vacío (sin `WITH CHECK (true)`).

4. **Validación y cierre**:
   - Ejecutar `EXPLAIN (ANALYZE, BUFFERS)` en consultas clave bajo rol `authenticated` / `anon`.
   - Ejecutar pruebas negativas (intento de `DELETE`/`UPDATE` como `anon` en `web_blog_articulos`, intento de insertar comentario con `approved = true` como `anon`).
   - Registrar script final en `supabase/migrations/` y evidencia en `3-Cambios_y_validacion.md`.
