# Fase 4 — Cierre de deuda técnica

**Fecha:** 2026-12-08
**Alcance:** migraciones SQL aprobadas en Supabase Central, notas de lección, rutas guardadas, verificación pública de certificados, transcripción y limpieza del layout.
**Validación:** `npm run typecheck` dentro de `3-academy` — **verde (0 errores)**. No se ejecutó `npm run build`.
**Commit base:** `3e13b06b` (`main-web`). Este cierre se registra en un commit posterior.

---

## 1. Migraciones aplicadas en Supabase Central

Proyecto: `qrusdsqgygfolxfrafyd`. Todas se aplicaron vía migración revisada, nunca desde el cliente.

| Migración | Contenido |
|---|---|
| `acad_indexes_phase2` | Índices de `acad_resources(course_id)`, `acad_resources(lesson_id)`, `acad_lessons(module_id, status, sort_order)`, `acad_modules(course_id, sort_order)`, `acad_enrollments(student_id, course_id)` y `acad_certificates(student_id, issued_at desc)`. |
| `acad_harden_check_user_course_access` | `search_path = public, pg_temp`; solo el propio usuario, un admin o `service_role` pueden consultar; cierra el sondeo anónimo. Revocado de `PUBLIC`/`anon`. |
| `acad_resolve_course_access` | RPC única basada en `auth.uid()` que devuelve `has_access` y `access_type` (`free` \| `enrollment` \| `subscription` \| `none`). Acepta inscripciones `active` y `completed`. Ejecutable solo por `authenticated`. |
| `acad_notes_and_saved_paths` | Tablas `acad_lesson_notes` y `acad_saved_paths` con RLS `student_id = auth.uid()`, FK a `public.users` y `acad_lessons`, trigger `handle_updated_at` e índices. Sin acceso anónimo. |
| `acad_public_certificate_verification` | RPC `acad_verify_certificate(p_code text)` ejecutable por `anon` y `authenticated`. Devuelve solo nombre, curso, duración, instructor, fecha y código; nunca email ni IDs internos. |

### Verificación realizada

| Comprobación | Resultado |
|---|---|
| `proconfig` de las 3 funciones | `search_path=public, pg_temp` |
| `acad_verify_certificate('QWY-D4D609D6')` | `valid=true`, curso y estudiante correctos |
| `check_user_course_access` sin JWT (uid NULL) | `false` (ya no filtra acceso de terceros) |
| Políticas RLS de notas/rutas | 1 política `ALL` por tabla, solo `authenticated` |
| Índices creados | 8/8 presentes |

## 2. Cambios de código

| Archivo | Cambio |
|---|---|
| `src/lib/services/enrollments.ts` | `resolveUserCourseAccess` usa primero `acad_resolve_course_access`; conserva el respaldo con `Promise.allSettled` si la RPC no está disponible. |
| `src/lib/services/lessonNotes.ts` | Nuevo servicio `getLessonNote` / `saveLessonNote` sobre `acad_lesson_notes` (upsert por `student_id, lesson_id`). |
| `src/lib/services/savedPaths.ts` | Nuevo servicio `getSavedPaths` / `addSavedPath` / `removeSavedPath` sobre `acad_saved_paths`. |
| `src/lib/services/index.ts` | Exporta los dos servicios nuevos. |
| `src/pages/student/LessonV2.tsx` | Las notas dejan `localStorage` y se leen/guardan en la BD. Sin cambios de diseño; solo se ajustó el texto a “guardados en tu cuenta”. |
| `src/pages/student/LearningPaths.tsx` | Las rutas guardadas dejan `localStorage` y usan la BD con actualización optimista y reversión si falla. |
| `src/lib/services/certificates.ts` | `verifyCertificate(code)` usa la RPC pública; se tipa `PublicCertificateVerification`. |
| `src/pages/public/VerifyCertificate.tsx` | Nueva página pública `/academy/app/verificar/:code` con formulario, estado válido/inválido y diseño consistente. |
| `src/AcademyRoutes.tsx` | Rutas públicas `verificar` y `verificar/:code` en modo hub y standalone. |
| `src/lib/routes.ts` | Helper `academyRoutes.verifyCertificate(code)`. |
| `src/pages/student/Certificates.tsx` | LinkedIn vuelve a enviar `certUrl`; compartir y copiar usan la URL pública de verificación. |
| `src/lib/services/transcript.ts` | `autoFetchTranscript` usa `supabase.functions.invoke` (GET con `videoId`), sin `VITE_SUPABASE_URL` ni `fetch` directo. |
| `src/layouts/StudentLayout.tsx` | Eliminada la rama muerta `showEnrollments` y su consulta asociada. |

## 3. Carrito: no es deuda

QawayLab ya tiene un carrito central en `/carrito`, `/carrito/checkout` y `/carrito/compras` (`8-inventario`, hook `useCart.ts`). Academy escribe la misma clave `qaway-cart-v1` y el mismo shape commerce v1 (`product_id`, `title`, `unit_price`, `quantity`, `product_type: 'course'`, `metadata`), y navega a `/carrito/checkout`. Por tanto, **Academy consume el carrito existente**; no se creó otro carrito ni se duplicó estado.

## 4. `localStorage` restante

| Clave | Archivo | Estado |
|---|---|---|
| `qaway_volume` | `useVideoProgress.ts` | Preferencia de UI legítima. |
| `qaway-cart-v1` | `commerceBridge.ts` | Contrato del carrito central. Correcto. |

Las notas (`qaway_lesson_notes:*`) y las rutas (`qaway_academy_saved_paths`) ya no se escriben en `localStorage`.

## 5. Límites conocidos (no bloqueantes)

1. El código público del certificado usa los primeros 8 caracteres del UUID (`QWY-XXXXXXXX`). La probabilidad de colisión es baja, pero no nula; la RPC devuelve el certificado más reciente si coincidiera.
2. `LessonV2.tsx` no muestra un mensaje visual si falla el guardado de una nota; el error se registra en consola. El diseño se mantuvo sin cambios por requisito.
3. La rama de quiz de `LessonV2` sigue dormida porque `acad_lessons` no tiene columnas `type`/`description`.
4. `checkUserSubscriptionAccess` se conserva como respaldo; el camino principal ya es la RPC unificada.

## 6. Validación final

- `npm run typecheck` → verde.
- `npm run build` → no ejecutado (por indicación).
- `docs/` → permanece en disco e ignorado por git; no se fuerza su inclusión.

## 7. Fase de seguridad de tablas (2026-12-08)

El cierre anterior validó que el RLS estuviera **encendido**, pero no el predicado de las políticas ni los datos escribibles por el cliente. La auditoría posterior encontró seis brechas reales y se corrigieron con la migración `acad_security_hardening_phase3`.

### 7.1 Migración aplicada

`supabase/migrations/20261208120000_acad_security_hardening_phase3.sql` (aplicada en Supabase Central; copia en `sql/05-endurecimiento-fase3.sql`).

| Brecha | Corrección |
|---|---|
| Auto-ascenso de rol `acad_profiles.role` | Trigger `acad_profiles_guard`: rol inmutable salvo admin/`service_role`. |
| Bypass de inscripción con `p_provider_id` | `acad_enroll_after_payment` exige pago `completed/approved` o curso gratuito. |
| `USING (true)` en recursos/quizzes/preguntas/tareas | Helper `acad_can_access_course_material(course_id)`; lectura por matrícula, suscripción, instructor o docente/admin. |
| `acad_progress` con `ALL` escribible | Lectura propia + `admin_all`; escritura solo por RPC/admin. |
| `acad_payments` con `amount/status` del cliente | Trigger `acad_payments_guard` fuerza precio del curso, `PEN`, `pending` y `approved_by = null`. |
| Falta de idempotencia y de `updated_at` | `UNIQUE(provider, provider_id)`; `updated_at` + trigger en 20/20 tablas `acad_*`; 13 `CHECK` numéricos. |

### 7.2 Pruebas negativas ejecutadas

Transacción con `rollback` y claims JWT simulados:

| Ataque | Resultado |
|---|---|
| Inscripción a curso de pago sin pago, con `provider_id` falso | **BLOQUEADO 42501** |
| `INSERT acad_payments` con `amount = 1`, `status = 'completed'` | **79.99 / pending** |
| `UPDATE acad_profiles SET role = 'admin'` del propio alumno | **BLOQUEADO 42501** |

Catálogo verificado: 39 políticas, 14 triggers `acad_*` no internos, 20/20 tablas con `updated_at`, 13 `CHECK`, índice de idempotencia y 5 columnas de pago presentes.

### 7.3 Correcciones de código

| Archivo | Cambio |
|---|---|
| `src/lib/services/permissions.ts` | Mapeo `permission_key`/`enabled` → `action`/`allowed`; `onConflict: 'role,permission_key'`. |
| `src/lib/services/payments.ts` | `upsert` de inscripción con `onConflict: 'student_id,course_id'`. |
| `src/pages/admin/Payments.tsx` | Rechazo usa `status = 'rejected'` (el enum no admite `failed`). |

### 7.4 Deuda consciente que permanece

1. `src/validations/` (Zod) sigue sin existir en Academy; la BD valida tipos, rangos y estados, pero falta la capa de borde (R-11).
2. `is_deleted`/`activo` no existen en las 20 tablas `acad_*`; agregarlas sin filtrar consultas sería cumplimiento falso.
3. `acad_quiz_attempts.score` sigue siendo escribible por el alumno; la rama quiz está dormida y el puntaje deberá calcularse en RPC al activarla.
4. `acad_grade_quiz_attempt` no existe (estaba listada por error en `docs/16/2`).
5. `orders.total` del checkout central lo calcula el cliente; la confirmación del proveedor debe ser la fuente de verdad.

### 7.5 Documentación normativa

- Detalle de la app: `3-Auditoria_rendimiento_video_y_reglas/8-Auditoria-cumplimiento-seguridad.md`.
- Regla global R-01…R-12: `docs/13-Estandar_creacion_apps_hub/4-Adenda-2026-12-08-seguridad-de-tablas.md` (registrada en git como estándar para otros agentes).
- Aplicación a Academy: `docs/16-Unificacion_Academy_Supabase_Central/4-Adenda-2026-12-08-auditoria-cumplimiento-seguridad.md`.
- Aplicación a `customers`: `docs/15-Estandarizacion_tabla_clientes_hub/4-Adenda-2026-12-08-barrido-seguridad-tablas.md`.
