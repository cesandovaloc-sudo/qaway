# 1. Diagnóstico — Endurecimiento de seguridad (`core_tenants` / `storage.objects`), branding y CSS Scoped en el Hub

**Fecha:** 2026-12-18  
**Alcance:** Nivel **Web / BD compartida** (`core_tenants`, `storage.objects`) y **Apps específicas** (`8-inventario`, `qaway-mascota-react`, `qaway-creative-studio-react`).

## Hallazgos iniciales (2026-12-17)

1. **`public.core_tenants` (`tenants_self_update`):**
   - Permitía a un `tenant_admin` actualizar cualquier columna de su fila (`slug`, `subdomain`, `custom_domain`, `payment_settings`, `ai_settings`, `agent_config`, `deleted_at`, `created_at`, `status`), no solo las columnas editables en onboarding/empresa (`name`, `legal_name`, `branding`, `content`, `features` y la transición `draft -> active`).
2. **`storage.objects` (`resources/logos/*`, `acad_covers`, `acad_resources`, `products`):**
   - `resources_auth_*_logos` solo validaba `foldername(name)[1] = 'logos'`, sin validar `tenant_id` ni rol.
   - `acad_covers_auth_insert` / `update` y `acad_resources_auth_select` / `insert` carecían de filtro estricto de tenant/rol.
   - `products_authenticated_insert` validaba rol (`is_platform_admin() OR is_tenant_admin()`), pero no validaba `tenant_id` en la ruta porque los 5 objetos existentes fueron subidos bajo `original/<archivo>`.
3. **Aislamiento visual (CSS Scoped):**
   - `8-inventario`: `BrandingContext.tsx` escribía CSS vars en `document.documentElement`; `LiquidationsPanel.css` usaba `:root` y `*` globales; `Header.tsx` conservaba fallback `|| document.documentElement`; `BrandingSettings.tsx` usaba `font-mono`.
   - `qaway-mascota-react/qaway-mascota-react/src/styles.css`: usaba `#root` y selectores de etiqueta globales (`h1`, `p`).
   - `qaway-creative-studio-react/qaway-creative-studio-react/src/styles.css`: usaba `#root` y selectores de etiqueta globales (`button`, `input`, `select`).
4. **Normativa documental (`src/pages/5-qaway-hub/docs/`):**
   - Faltaban los filtros obligatorios de credenciales en `.gitignore` (`*.secret*`, `*.key`, `*.env*`, `*.pem`, `*credential*`, `*token*`, `*password*`) exigidos por `docs/2-rules/regla-documentacion-modulos.md`.
   - `bitacora.md` no registraba cambios posteriores al `2026-12-10`.
