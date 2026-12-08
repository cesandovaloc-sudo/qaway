# Diagnóstico — Unificación de Qaway Academy hacia Supabase Central

Fecha: 2026-12-06  
Commit base: `0ac7e137` (`main-web`)  
Referencia de estándar: `docs/13-Estandar_creacion_apps_hub/`  
Alcance: **Nivel BD compartida + App Academy** (`1-qawaylab-web/src/pages/4-academy/2-qawaylab-app-academy-real/` y retiro de `jkstekoaiwdjpivkrsil` + copia standalone desfasada).

## 1. Situación actual verificada

1. **Dos proyectos Supabase separados:**
   - **Central (`qrusdsqgygfolxfrafyd.supabase.co`):** `public.users`, `public.tenants`, `public.tenant_memberships`, `public.user_active_context`, `public.app_catalog`, `public.tenant_app_subscriptions`, `public.user_app_roles`, `public.payments` (comercio/inventario), `public.subscription_plans`, `public.subscription_plan_courses`, `public.subscriptions`.
   - **Academy (`jkstekoaiwdjpivkrsil.supabase.co`):** usado por `4-academy/2-qawaylab-app-academy-real/src/lib/supabase.ts` (`storageKey: 'qaway_academy_auth_token'`) y `src/integrations/academy/academy.client.ts`.
2. **Impacto operativo detectado en vivo:**
   - Al intentar acceder en `/academy/app/acceder` con `s.admin@qawaylab.com`, Supabase Academy devuelve `Invalid login credentials` porque ese usuario existe solo en **Central**, y `ADMIN_EMAILS` (`src/config/auth.js`) solo contempla 3 correos hardcodeados.
   - Doble cliente Supabase + doble consulta de sesión (`getSession` en Academy aparte de `getSesionCompartida()` en Central) genera latencia extra en la carga inicial.
   - La copia standalone (`C:\LEO\EMPRESAS\QAWAY LAB\1-QawayLab-Digital\2-qawaylab-app-academy-real`) está desfasada (hasta migración `00021`), mientras que la acoplada (`1-qawaylab-web/src/pages/4-academy/2-qawaylab-app-academy-real/`) tiene hasta `00023` (`enroll_after_payment`, `grade_quiz_attempt`).
3. **Volumen real medido en `jkstekoaiwdjpivkrsil` (2026-12-06):**
   - `profiles`: `20`
   - `courses`: `16`
   - `modules`: `28`
   - `lessons`: `55`
   - `enrollments`: `34`
   - `progress`: `15`
   - `certificates`: `1`
   - `quizzes`: `1`
   - `payments`: `0`
4. **Colisión de nombres detectada en Central (`qrusdsqgygfolxfrafyd`):**
   - Central ya tiene `public.payments` (`20260812000001_qawa_pagos_commerce.sql`) y `public.users` / `public.hub_notifications`.
   - Por tanto, las tablas de Academy deben crearse con prefijo **`acad_*`** (siguiendo el estándar de `docs/13-Estandar_creacion_apps_hub`: tablas propias de app `<app>_*`, `tenant_id` para multi-tenancy futuro y RLS `TO authenticated`).
