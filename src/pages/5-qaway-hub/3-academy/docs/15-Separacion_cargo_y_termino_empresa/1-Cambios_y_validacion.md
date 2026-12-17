# 1. Cambios y Validación — Separación de `cargo` y término Empresa

**Fecha:** 2026-12-17  
**Proyecto:** Supabase Central (`qrusdsqgygfolxfrafyd`)  
**Skill aplicada:** `supabase-postgres-best-practices`  
**Estado SQL:** **[EJECUTADO Y VALIDADO — 2026-12-17]**

---

## 1. Base de Datos (`supabase/migrations/20261217090000_acad_profiles_cargo_separation.sql`)

- Agregada la columna `cargo text NOT NULL DEFAULT 'student'` en `public.acad_profiles`.
- Agregado constraint `acad_profiles_cargo_check`: `CHECK ((cargo = ANY (ARRAY['student'::text, 'teacher'::text, 'staff'::text])))`.
- Backfill ejecutado desde `role`: `student` → `student`, `teacher` → `teacher`, `editor | support | admin` → `staff`.
- Actualizada la función `public.acad_profiles_guard()` para proteger también `cargo` contra auto-escalamiento en `INSERT` y `UPDATE` (`42501`).
- Agregado `COMMENT ON COLUMN public.acad_profiles.cargo`: `'Cargo funcional en Academy separado del rol de acceso/permisos: student (alumno), teacher (docente), staff (equipo operativo/administrativo).'`.

### Verificación literal en Postgres (`execute_sql`)
- `SELECT role, cargo, count(*) AS total FROM public.acad_profiles GROUP BY role, cargo ORDER BY role, cargo;`:
  - `admin / staff`: `2`
  - `student / student`: `2`
  - `teacher / teacher`: `2`
- `acad_profiles_cargo_check`: presente en `public.acad_profiles`.

---

## 2. Frontend y Terminología (`Empresa`)

- **`Users.tsx`**: eliminada pestaña `Alumnos`, `loadUsers()` filtra fuera `student` (`cargo`/`role`), eliminada la columna `CAMBIAR ROL` (dejando vista limpia estilo `Docentes`/`Alumnos` con solo `ACCIONES` de iconos), y unificados los textos al término **`Empresa` / `Empresas`**.
- **`Dashboard.tsx`, `PlatformAdminTopControls.tsx`, `NewTenantModal.jsx`**: unificado el término visible **`Empresa` / `Empresas`** reemplazando `Organización` / `Tenant` en UI.
