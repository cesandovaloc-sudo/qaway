# 1. Diagnóstico — Panel Inicio, Perfil y Certificaciones (`3-academy`)

**Fecha:** 2026-12-07  
**Alcance:** App específica (`src/pages/5-qaway-hub/3-academy/`) + datos temporales de revisión en Supabase (`qrusdsqgygfolxfrafyd`).

## Hallazgos detectados

1. **Botón en `Certificaciones` sacaba al usuario del panel:**
   - En `src/pages/student/Certificates.tsx`, el estado vacío apuntaba a `/academy/app/cursos` (catálogo público fuera del panel) en lugar de `/academy/app/panel/explorar`.
   - Además, la vista de `Certificaciones` mostraba una tarjeta vacía básica sin métricas resumen, pestañas por estado (`Mis Certificaciones`, `Disponibles`, `En Progreso`) ni verificador de código.

2. **Identidad y avatar del perfil en Academy no coincidían con Gestor de Proyectos:**
   - `AuthContext.tsx` priorizaba `acad_profiles.full_name` (`"Super Administrador Qaway"`, que se abreviaba como `"Super Q."`) sobre `public.users.full_name` (`"Carlos Sandoval"`).
   - `UserMenu.tsx` no renderizaba `profile.avatar_url`, ni mostraba el subtítulo de rol (`Admin plataforma`), ni replicaba la píldora/menú de `4-gestor_proyectos/src/components/Topbar.tsx`.

3. **Panel `Inicio` (`Panel.tsx`) con espacio en blanco y falta de gráficos:**
   - `Rutas recomendadas` usaba `justify-between` estirándose a la altura de `Novedades`, dejando un vacío vertical.
   - Faltaban gráficos de resumen ejecutivo y jerarquía de color de marca (`#19283b` y `#0066ff`).

4. **Necesidad temporal de datos reales en BD para revisión/captura:**
   - La cuenta `s.admin@qawaylab.com` (`e478979a-2c16-49a7-892c-4208b95b4031`) tenía 0% de avance y 0 certificados, impidiendo validar visualmente las barras de progreso, el gráfico circular y las tarjetas de certificados obtenidos.
