# 1. Diagnóstico — Migración y seguridad de tablas públicas (`web_*`)

**Fecha:** 2026-12-14  
**Proyecto Supabase:** `qrusdsqgygfolxfrafyd` (Qaway Lab Project)  
**Rama:** `main-web`

## 1. Alcance e inventario real en `public`

El frontend (`src/`, excluyendo `5-qaway-hub/`, `2-MesaSelecta/` y `coravet*`) ya fue actualizado para apuntar al prefijo `web_*`. Al inspeccionar el esquema `public` en Supabase se comprobó que **solo existen 4 de las 10 tablas** referenciadas:

| Tabla actual en `public` | Tabla destino | Estado en BD | RLS activo |
|---|---|---|---|
| `posts` | `web_blog_articulos` | Existe | Sí |
| `blog_comments` | `web_blog_comentarios` | Existe | Sí |
| `newsletter_subscribers` | `web_suscriptores` | Existe | Sí |
| `resource_downloads` | `web_descargas_recursos` | Existe | Sí |
| `leads` | `web_prospectos` | **No existe** | — |
| `briefs` | `web_briefs` | **No existe** | — |
| `projects` | `web_proyectos` | **No existe** | — |
| `resources` | `web_recursos` | **No existe** | — |
| `blog_articles` | `web_blog_articulos` | **No existe** | — |
| `blog_pageviews` | `web_blog_visitas` | **No existe** | — |

> Nota sobre tablas de blog: `7-blog` pertenece a las páginas públicas de la web (fuera de `5-qaway-hub/`), por lo que sus tablas usan el prefijo `web_*` junto con `web_suscriptores` y `web_descargas_recursos`.

## 2. Brechas de seguridad y esquema detectadas

1. **`posts` (`web_blog_articulos`)**:
   - Políticas legacy abiertas a `public`/`anon`: `Allow all operations for anon editor` (`ALL`, `true`), `posts_anon_delete_legacy`, `posts_anon_update_legacy`, `posts_anon_write_legacy`. Permiten CRUD completo sin autenticación.
   - `posts_staff_all` usa `auth.role() = 'authenticated'` en `ALL` en lugar de políticas separadas por operación `TO authenticated`.
2. **`blog_comments` (`web_blog_comentarios`)**:
   - Carece de `updated_at` y trigger `BEFORE UPDATE`.
   - Política `Permitir comentar públicamente` (`INSERT` con `WITH CHECK (true)` para `{public}`): permite que `anon` envíe `approved = true`.
3. **`newsletter_subscribers` (`web_suscriptores`)**:
   - Carece de `updated_at` y trigger `BEFORE UPDATE`.
   - Carece de índice `UNIQUE` sobre `lower(email)`.
   - Política `Permitir suscripción pública` (`INSERT` con `WITH CHECK (true)` para `{public}`).
4. **`resource_downloads` (`web_descargas_recursos`)**:
   - Carece de `updated_at` y trigger `BEFORE UPDATE`.
   - Política `Permitir registro de descargas público` (`INSERT` con `WITH CHECK (true)` para `{public}`).
