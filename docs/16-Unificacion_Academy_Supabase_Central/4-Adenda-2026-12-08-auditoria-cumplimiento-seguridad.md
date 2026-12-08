# ADENDA 2026-12-08 — Auditoría de cumplimiento de seguridad y corrección aplicada

> **Estado:** **[EJECUTADO Y VALIDADO]** en Supabase Central `qrusdsqgygfolxfrafyd`.
> **Migración:** `supabase/migrations/20261208120000_acad_security_hardening_phase3.sql`.
> **Estándar:** `docs/13-Estandar_creacion_apps_hub/4-Adenda-2026-12-08-seguridad-de-tablas.md`.
> **Revisión obligatoria:** todo agente que retome Academy debe leer esta adenda antes de tocar RLS, funciones o políticas de pago.

## 1. Qué falló en la unificación anterior

La unificación de `1-Cambios_y_validacion.md` verificó que el RLS estuviera **encendido** y que `anon` no pudiera ejecutar funciones. Eso era cierto, pero no suficiente. La auditoría del 2026-12-08 encontró seis brechas reales:

| # | Hallazgo | Regla incumplida | Riesgo |
|---|---|---|---|
| 1 | `acad_profiles` permitía `UPDATE` propio incluyendo `role` | `13/Adenda` R-05 | Un alumno se asciende a `admin` con un `UPDATE`; `acad_is_admin()` lo acepta y anula el RLS restante. **Crítico.** |
| 2 | `acad_enroll_after_payment` aceptaba `p_provider_id IS NOT NULL` como prueba de pago | R-06 / R-07 | Inscripción gratis en cualquier curso de pago llamando la RPC con un string. **Crítico.** |
| 3 | `acad_resources`, `acad_quizzes`, `acad_quiz_questions`, `acad_tasks` tenían `SELECT USING (true)` | R-02 | Cualquier autenticado leía recursos y quizzes de cursos no comprados. **Alto.** |
| 4 | `acad_progress` era `ALL` con `WITH CHECK student_id = auth.uid()` | R-03 | El alumno marcaba `completed = true` sin ver el video. **Alto.** |
| 5 | `acad_payments` permitía insertar `amount`, `status` y `provider_id` propios | R-04 | Pagos falsos con `status = 'completed'`. **Alto.** |
| 6 | `acad_payments` no tenía `order_id`, `proof_url`, `notes`, `approved_by` | Contrato | `createPayment` fallaba siempre (0 filas en la tabla). **Medio.** |

## 2. Correcciones aplicadas

### 2.1 Rol inmutable
```sql
-- trigger acad_profiles_guard (BEFORE INSERT OR UPDATE)
if new.role is distinct from old.role
   and coalesce(auth.role(), '') <> 'service_role'
   and not public.acad_is_admin() then
  raise exception 'acad_profiles: no puedes cambiar tu propio rol'
    using errcode = '42501';
end if;
```
En `INSERT`, un no-admin que intente un rol distinto a `student` es degradado a `student`.

### 2.2 Inscripción con pago real
`acad_enroll_after_payment` pasa a `plpgsql` y exige:
- curso gratuito (`is_free` o `price = 0`), o
- fila en `acad_payments` con `student_id = auth.uid()`, `course_id = p_course_id` y `status in ('completed','approved')`.

`p_provider` y `p_provider_id` se conservan por compatibilidad de firma, pero **no autorizan nada**. Mantiene `ON CONFLICT (student_id, course_id) DO UPDATE` para idempotencia.

### 2.3 Material por matrícula, no por “autenticado”
Nuevo helper `acad_can_access_course_material(course_id)` (`SECURITY DEFINER`, `search_path` fijo, `REVOKE` a `PUBLIC/anon`). Devuelve `true` si:
- curso publicado y gratuito, o
- el usuario es instructor del curso, o
- es docente/admin, o
- tiene inscripción `active/completed`, o
- tiene suscripción vigente vía `check_user_course_access`.

Se reescribieron las políticas `SELECT` de `acad_resources`, `acad_quizzes`, `acad_quiz_questions` y `acad_tasks`. `acad_role_permissions` pasa a `enabled = true OR admin`.

### 2.4 Progreso de solo lectura para el alumno
Se elimina `acad_progress_own` (`ALL`) y se crea:
- `acad_progress_select`: propio o docente/admin.
- `acad_progress_admin_all`: solo admin.

La escritura queda exclusivamente en `acad_update_lesson_progress` (SECURITY DEFINER) y en admin.

### 2.5 Pagos con precio y estado de servidor
- Columnas agregadas: `order_id`, `proof_url`, `notes`, `approved_by`, `updated_at`.
- Trigger `acad_payments_guard` (`BEFORE INSERT`): fuerza `status = 'pending'`, `amount = price` del curso, `currency = 'PEN'`, `approved_by = null` y valida `student_id = auth.uid()`.
- Política `INSERT` reducida a `student_id = auth.uid() AND status = 'pending'`.
- `UNIQUE (provider, provider_id) WHERE provider_id IS NOT NULL`.
- `acad_payments_admin` sigue siendo la única vía de aprobación.

### 2.6 Integridad numérica
`CHECK` agregados: `acad_courses.price >= 0`, `acad_payments.amount >= 0`, `acad_payments.currency in ('PEN','USD')`, `acad_progress.{seconds_watched,total_watch_time,last_position} >= 0`, `acad_quizzes.passing_score between 0 and 100`, `acad_quiz_attempts.score between 0 and 100`, `acad_quiz_questions.correct_index >= 0`, `orders.total >= 0`.

### 2.7 `updated_at` completo
Se agregó `updated_at` + trigger `handle_updated_at` a las 11 tablas que faltaban: `acad_activity_logs`, `acad_certificates`, `acad_enrollments`, `acad_notifications`, `acad_payments`, `acad_quiz_attempts`, `acad_quiz_questions`, `acad_resources`, `acad_saved_paths`, `acad_submissions`, `acad_tasks`. Ahora 20/20 tablas `acad_*` tienen `updated_at`.

## 3. Pruebas negativas ejecutadas

Dentro de una transacción con `rollback` y claims JWT simulados:

| Prueba | Resultado |
|---|---|
| `acad_enroll_after_payment(curso_pago, 'manual', 'fake-provider')` | **BLOQUEADO 42501** |
| `INSERT acad_payments` con `amount = 1`, `status = 'completed'` | **79.99 / pending** (trigger sobrescribe) |
| `UPDATE acad_profiles SET role = 'admin'` del propio alumno | **BLOQUEADO 42501** |

Estado verificado en catálogo: 39 políticas, 14 triggers `acad_*` no internos, 20/20 tablas con `updated_at`, 13 `CHECK` en `acad_*`, índice de idempotencia y 5 columnas de pago presentes.

## 4. Correcciones de esta misma documentación

- `1-Cambios_y_validacion.md` decía **18 tablas**: hoy son **20** (`acad_lesson_notes`, `acad_saved_paths` se agregaron en el cierre del 2026-12-08).
- Decía que `acad_grade_quiz_attempt` estaba registrada: **no existe** en la BD. Queda como deuda funcional (la rama quiz está dormida porque `acad_lessons` no tiene `type`/`description`).
- `[EJECUTADO Y VALIDADO]` sobre RLS era literalmente cierto, pero inducía a error: ahora se acompaña de esta adenda.

## 5. Deuda pendiente (consciente, no bloqueante)

1. `is_deleted` / `activo` no existen en las 20 tablas `acad_*`. Agregarlas sin cambiar las consultas daría cumplimiento falso; requiere un barrido de queries.
2. `tenant_id` es nullable por decisión documentada en `2-Plan_de_accion.md` (cursos globales). Se mantiene.
3. `src/validations/` sigue sin existir en Academy. La BD ya valida tipos, rangos y estados, pero falta la capa Zod del borde.
4. `acad_quiz_attempts` sigue permitiendo al alumno escribir su propio `score`; la rama quiz está dormida. Al activarla, el puntaje debe calcularse en RPC, no en el cliente.
5. `orders.total` sigue siendo calculado por el cliente en el checkout central; el proveedor de pago debe ser la fuente de verdad al confirmar.
