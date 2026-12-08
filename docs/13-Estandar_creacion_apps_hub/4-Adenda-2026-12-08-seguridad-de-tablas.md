# ADENDA OBLIGATORIA 2026-12-08 — Barrido de seguridad de tablas

> **Estado:** vigente desde el **2026-12-08**.
> **Aplica a:** toda app del Hub y todo módulo que escriba en Supabase.
> **Revisión obligatoria:** cualquier agente que cree, audite o cierre una app debe leer esta adenda antes de declarar `[EJECUTADO Y VALIDADO]`.
> **Origen:** auditoría de Academy en Supabase Central. Se encontraron seis brechas reales en tablas que ya tenían “RLS habilitado”. La lección: **RLS activo no significa RLS correcto.**

---

## 0. Regla base

El checklist de `13-Estandar_creacion_apps_hub/3-Cambios_y_validacion.md` decía “RLS `TO authenticated` y cero `anon`”. Eso es el **mínimo**, no el objetivo. Desde esta fecha, un barrido de tablas solo se considera cerrado si además se verifica **el predicado de cada política, los datos que el cliente puede escribir, los triggers que los corrigen y las pruebas negativas**.

---

## 1. Reglas nuevas (obligatorias)

### R-01 · Auditar el predicado, no el semáforo
`relrowsecurity = true` no es evidencia suficiente. Hay que leer cada `USING` y cada `WITH CHECK` y responder: ¿qué filas ve este rol?, ¿qué valores puede escribir?, ¿puede cambiar su propio rol/tenant/precio?

### R-02 · Prohibido `USING (true)` en tablas operativas
Ni `USING (true)` ni `WITH CHECK (true)` en tablas con datos de negocio. Para catálogos, el predicado mínimo es `activo = true` o rol autorizado. Para material de curso, el predicado es matrícula/suscripción/docente, no “cualquier autenticado”.

### R-03 · Una política por operación
`SELECT`, `INSERT`, `UPDATE` y `DELETE` separadas. Una política `ALL` solo se admite para administradores. Si una tabla mezcla lectura pública y escritura interna, se separan en políticas distintas.

### R-04 · El dinero y el estado los decide la BD
Ningún `INSERT` de pago/orden puede aceptar `amount`, `total`, `currency`, `status` o `price` del cliente. Un trigger `BEFORE INSERT` consulta la tabla de origen y **sobrescribe**:

```sql
new.status   := 'pending';
new.amount   := (select coalesce(price, 0) from cursos where id = new.course_id);
new.currency := 'PEN';
```

Además, `UNIQUE (provider, provider_id) WHERE provider_id IS NOT NULL` para idempotencia del proveedor.

### R-05 · Columnas de privilegio inmutables
Si la autorización se calcula leyendo una columna (`role`, `is_admin`, `plan`, `tenant_id`, `approved`), esa columna **no puede ser escrita por el propio usuario**. Se protege con trigger:

```sql
if new.role is distinct from old.role and not public.is_admin() then
  raise exception 'no puedes cambiar tu rol' using errcode = '42501';
end if;
```

Sin esto, un `UPDATE` propio sobre el perfil se convierte en escalada a administrador y anula todo el RLS restante.

### R-06 · `SECURITY DEFINER` con tres candados
`SET search_path = public, pg_temp`, `REVOKE ALL ... FROM PUBLIC, anon` y `GRANT EXECUTE ... TO authenticated`. Y un cuarto candado lógico: **el cuerpo no puede aceptar autorización desde parámetros**. Un `p_provider_id IS NOT NULL` no es prueba de pago.

### R-07 · RPC “después del pago” debe verificar el pago
Toda función de inscripción, activación o entrega debe comprobar una fila real:

```sql
exists (
  select 1 from pagos
  where student_id = auth.uid()
    and course_id = p_course_id
    and status in ('completed', 'approved')
)
```

Nunca `auth.uid() IS NOT NULL`, nunca un flag enviado por el cliente y nunca un ID de proveedor sin validar contra la pasarela.

### R-08 · Idempotencia explícita
Todo flujo reintentable lleva llave única:

| Flujo | Llave |
|---|---|
| Inscripción | `UNIQUE (student_id, course_id)` + `ON CONFLICT` |
| Certificado | `UNIQUE (student_id, course_id)` |
| Pago de proveedor | `UNIQUE (provider, provider_id)` |
| Webhook | `event_id` persistido antes de procesar |
| Orden + ítems | una sola transacción (RPC), no dos inserts sueltos |

Un webhook reintentado no puede duplicar pago, inscripción ni certificado.

### R-09 · `CHECK` numérico además del enum
Además de `status IN (...)`, agregar: `amount >= 0`, `total >= 0`, `price >= 0`, `score between 0 and 100`, `passing_score between 0 and 100`, `seconds_watched >= 0`. El enum evita estados inválidos; el check evita montos y notas imposibles.

### R-10 · `updated_at` + trigger en todas las tablas
Toda tabla operativa lleva `updated_at timestamptz NOT NULL DEFAULT now()` con trigger `BEFORE UPDATE`. Si la tabla usa un timestamp de dominio (`issued_at`, `enrolled_at`, `attempted_at`), igual se agrega `updated_at`: son cosas distintas.

### R-11 · Validación de esquema antes de tocar la tabla
Cada ruta de escritura tiene su esquema en `src/validations/<modulo>.schema.ts` (Zod o equivalente), registrado en `MODULE_VALIDATORS`. El esquema limpia campos extra, normaliza y rechaza rangos inválidos. La BD es la segunda línea de defensa, no la única.

### R-12 · Evidencia negativa, no solo descriptiva
Cerrar un barrido con “se aplicó RLS” no vale. Hay que ejecutar la **prueba del ataque** y documentar el rechazo:

```
inscripción sin pago          -> BLOQUEADO 42501
precio manipulado por cliente -> 79.99 / pending
auto-ascenso de rol           -> BLOQUEADO 42501
```

La tabla de pruebas va en `3-Cambios_y_validacion.md` o en la adenda de la app.

---

## 2. Checklist ampliado (agregar al cierre de cada app)

- [ ] Cada política `acad_*/<app>_*` tiene predicado revisado (no solo `RLS = true`).
- [ ] 0 políticas `USING (true)` / `WITH CHECK (true)` en tablas operativas.
- [ ] Políticas separadas por operación; `ALL` solo para admin.
- [ ] Columnas de privilegio (rol/plan/tenant/approved) bloqueadas por trigger.
- [ ] Insert de pagos/órdenes con trigger que sobrescribe monto/estado/moneda.
- [ ] Llaves de idempotencia creadas y probadas con doble inserción.
- [ ] `CHECK` numéricos y de rango además de los enums.
- [ ] `updated_at` + trigger en el 100% de tablas operativas.
- [ ] Schemas de validación conectados en el 100% de escrituras.
- [ ] Pruebas negativas ejecutadas y registradas (ataque → rechazo).
- [ ] Desviaciones conscientes (ej. `tenant_id` nullable) documentadas con motivo.

---

## 3. Caso de referencia

Academy, migración `20261208120000_acad_security_hardening_phase3.sql`:

- `acad_profiles`: trigger que impide auto-ascenso de rol.
- `acad_enroll_after_payment`: exige pago `completed/approved`; `p_provider_id` ya no autoriza.
- `acad_resources`, `acad_quizzes`, `acad_quiz_questions`, `acad_tasks`: lectura por matrícula/suscripción/docente.
- `acad_progress`: lectura propia; escritura solo por RPC/admin.
- `acad_payments`: columnas faltantes, trigger de precio/estado, unique de proveedor, checks.
- 11 tablas con `updated_at` + trigger.

Evidencia y detalle en `docs/16-Unificacion_Academy_Supabase_Central/4-Adenda-2026-12-08-auditoria-cumplimiento-seguridad.md`.
