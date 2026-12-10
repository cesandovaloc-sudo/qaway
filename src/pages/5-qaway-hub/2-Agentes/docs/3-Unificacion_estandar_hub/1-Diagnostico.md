# 1. Diagnóstico — Unificación de Shell, Perfil y Tipografía (`2-Agentes`)

**Fecha:** 2026-12-06  
**Alcance:** `src/pages/5-qaway-hub/2-Agentes/` (shell principal, CSS scoped y los 10 módulos en `modules/`).  
**Referencia:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` y `3-Cambios_y_validacion.md`.

## Hallazgos detectados

1. **Alineación en el menú lateral (`AgentesHubPage.tsx`):**
   - Los botones de navegación vertical carecían de `text-left`, provocando que los nombres multilínea (*Entrenador de Oro (Few-Shot)*, *Batería de Estrés (Red Teaming)*) se centraran por defecto.
2. **Ubicación del perfil de usuario (`AgentesHubPage.tsx`):**
   - El perfil (`Leo Sandoval / Architect & Prompt Engineer`) y el botón de métricas (`BarChart2`) estaban ubicados en el pie del sidebar izquierdo en lugar de la esquina superior derecha del Topbar.
3. **Desviaciones tipográficas (`shared/styles/agentes-workspace.css` y `modules/*/views/*.tsx`):**
   - `h1` de `ModuleHeader` estaba en `20px` (estándar Hub: `24px / 800`), subtítulo en `12px` (estándar: `13.5px / 400`) y `.agentes-btn` en `12px / 700` (estándar: `13px / 600`).
   - 160 ocurrencias en JSX de `text-[9px]`, `text-[10px]`, `text-[11px]` y `font-mono` aplicado fuera de bloques técnicos (`<code>`/`<pre>`).
   - Uso heterogéneo de `font-black` en títulos de tarjetas de módulos.
4. **Auditoría de seguridad e iconos:**
   - 0 `<svg>` inline en `modules/` y `shared/` (todo vía `lucide-react`).
   - 0 claves/secretos (`service_role`, tokens o credenciales) en el código fuente.
