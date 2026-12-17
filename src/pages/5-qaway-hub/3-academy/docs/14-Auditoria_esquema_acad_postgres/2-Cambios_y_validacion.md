# 2. Cambios Aplicados y Validación — Auditoría Integral Esquema `acad_*`

**Fecha:** 2026-12-16  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Skill aplicada:** `supabase-postgres-best-practices`  
**Estado SQL:** **[EJECUTADO Y VALIDADO — 2026-12-16]**

---

## 1. Cambios ejecutados en Supabase y registrados en migración

- Migración registrada en: `supabase/migrations/20261216190000_acad_schema_hardening_and_comments.sql`.
- Acciones aplicadas:
  1. Fijado `search_path = public, pg_temp` en `handle_updated_at()` y `acad_update_lesson_progress(uuid, integer, integer, boolean)`.
  2. Revocado `EXECUTE` a `PUBLIC` y `anon` en `acad_admin_enroll_student`, `acad_can_read_course`, `acad_effective_role`, `acad_user_in_tenant`, `acad_payments_guard` y `acad_profiles_guard`.
  3. Reemplazada restricción global `acad_courses_slug_key` por índice único por tenant `acad_courses_tenant_slug_uidx` (`COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), slug`).
  4. Eliminados los 2 índices duplicados `idx_acad_enrollments_student_course` e `idx_acad_lesson_notes_student`.
  5. Creados los 8 triggers `BEFORE UPDATE` (`handle_updated_at()`) faltantes en `acad_categories`, `acad_courses`, `acad_lessons`, `acad_modules`, `acad_profiles`, `acad_progress`, `acad_quizzes` y `acad_role_permissions`.
  6. Agregado `COMMENT ON TABLE` descriptivo en las **20/20** tablas `acad_*`.

---

## 2. Validación literal posterior en Postgres

Consulta de verificación ejecutada tras `COMMIT`:
- `total_acad_tables`: `20`
- `tables_with_comment`: `20`
- `tables_with_rls`: `20`
- `tables_with_updated_trigger`: `20`
- `has_courses_tenant_slug_uidx`: `1`
- `remaining_dup_indexes`: `0`
- `anon_exec_on_sensitive_funcs`: `0`
