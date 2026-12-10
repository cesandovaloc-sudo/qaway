# 8 — Auditoría de cumplimiento de seguridad (2026-12-08)

**Estado:** **[EJECUTADO Y VALIDADO]** en Supabase Central `qrusdsqgygfolxfrafyd`.
**Estándar aplicable:** `docs/13-Estandar_creacion_apps_hub/4-Adenda-2026-12-08-seguridad-de-tablas.md`.
**Migración:** `supabase/migrations/20261208120000_acad_security_hardening_phase3.sql` · copia en `sql/05-endurecimiento-fase3.sql`.
**Validación:** `npm run typecheck` dentro de `3-academy` (verde). No se ejecutó `npm run build`.

---

## 1. Por qué esta auditoría

El cierre anterior (`7-Cierre-deuda-tecnica.md`) verificó que el RLS estuviera **habilitado**, que `anon` no ejecutara funciones y que la verificación pública de certificados funcionara. Todo eso era cierto, pero no evaluó **el predicado de las políticas ni los datos que el cliente podía escribir**. Esta auditoría cruza Academy contra las reglas R-01…R-12 de la adenda global.

## 2. Hallazgos y estado

| # | Hallazgo | Regla | Antes | Después |
|---|---|---|---|---|
| 1 | `acad_profiles` permitía al usuario cambiar su propio `role` | R-05 | Auto-ascenso a admin | Trigger `acad_profiles_guard` |
| 2 | `acad_enroll_after_payment` aceptaba `p_provider_id` como prueba de pago | R-06/R-07 | Inscripción gratis | Exige pago `completed/approved` |
| 3 | `acad_resources/quizzes/quiz_questions/tasks` con `SELECT USING (true)` | R-02 | Material de pago legible por cualquier autenticado | Helper `acad_can_access_course_material` |
| 4 | `acad_progress` era `ALL` con `WITH CHECK student_id = auth.uid()` | R-03 | Progreso falso directo | Lectura propia; escritura por RPC/admin |
| 5 | `acad_payments` aceptaba `amount/status/provider_id` del cliente | R-04 | Pago falso `completed` | Trigger sobrescribe precio/estado/moneda |
| 6 | `acad_payments` sin `order_id/proof_url/notes/approved_by` | Contrato | `createPayment` siempre fallaba | Columnas agregadas |
| 7 | Sin idempotencia de pagos | R-08 | Webhook duplicable | `UNIQUE(provider, provider_id)` |
| 8 | Sin `CHECK` numéricos | R-09 | Montos/notas negativas posibles | 13 checks en `acad_*` + `orders.total` |
| 9 | 11 tablas sin `updated_at` | R-10 | 9/20 | 20/20 + trigger |

## 3. Pruebas negativas ejecutadas

Transacción con `rollback` y claims JWT simulados:

| Ataque | Resultado |
|---|---|
| `acad_enroll_after_payment(curso_pago, 'manual', 'fake-provider')` | **BLOQUEADO 42501** |
| `INSERT acad_payments` con `amount = 1`, `status = 'completed'` | **79.99 / pending** |
| `UPDATE acad_profiles SET role = 'admin'` del propio alumno | **BLOQUEADO 42501** |

Verificación de catálogo: 39 políticas, 14 triggers `acad_*` no internos, 20/20 tablas con `updated_at`, 13 `CHECK` en `acad_*`, índice de idempotencia y 5 columnas de pago presentes.

## 4. Correcciones de código

| Archivo | Cambio |
|---|---|
| `src/lib/services/permissions.ts` | La tabla usa `permission_key`/`enabled`, no `action`/`allowed`. Se corrigió el mapeo y el `onConflict` del upsert (`role,permission_key`). La UI conserva su interfaz. |
| `src/lib/services/payments.ts` | El `upsert` de inscripción ahora usa `onConflict: 'student_id,course_id'`; sin eso, aprobar un pago fallaba por `UNIQUE` en vez de actualizar. |
| `src/pages/admin/Payments.tsx` | Rechazo usa `status = 'rejected'` (el enum no admite `failed`). |

## 5. Deuda pendiente (consciente)

1. `src/validations/` sigue sin existir en Academy; la BD ya valida tipos/rangos/estados, pero falta la capa de esquema del borde (R-11).
2. `is_deleted` / `activo` no se agregaron: exigiría cambiar todas las consultas; agregarlas sin filtrar sería cumplimiento falso.
3. `acad_quiz_attempts` permite al alumno escribir su `score`; la rama quiz está dormida. Al activarla, el puntaje se calcula en RPC.
4. `acad_grade_quiz_attempt` sigue sin existir (estaba listada por error en `docs/16/2`).
5. `orders.total` del checkout central lo calcula el cliente; la confirmación del proveedor debe ser la fuente de verdad.

## 6. Regla para el próximo agente

Antes de tocar Academy: leer esta página y la adenda global. No volver a declarar “RLS validado” mirando solo `relrowsecurity`. Ejecutar las tres pruebas negativas de la sección 3 después de cualquier cambio en `acad_profiles`, `acad_payments` o `acad_enroll_after_payment`.
