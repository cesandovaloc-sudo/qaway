# 3. Cambios y Validación — Unificación de Shell, Perfil y Tipografía (`2-Agentes`)

**Fecha:** 2026-12-06

## 1. Archivos modificados

- `shared/shell/AgentesSelect.tsx`: nuevo componente desplegable custom (`variant: 'sidebar' | 'surface'`, bordes redondeados, sombra suave, check activo, cierre con clic fuera / `Escape`) reemplazando los 3 `<select>` nativos en `AgentesHubPage.tsx`, `EntrenamientoViewContent.tsx` y `EntrenamientoVivoViewContent.tsx`.
- `AgentesHubPage.tsx`: alineado visualmente al marco de `13-Gestor_Proyectos` — sidebar reducido a `lg:w-60` (`240px`) con fondo `#182235`, ítems limpios sin bordes ni badges que corten texto, activo `#2563EB`, acceso directo a `Dashboard Ejecutivo`, Topbar de 1 línea (`h-14`) con breadcrumb (`Hub > Marca > Módulo`), botón discreto `Simular`, perfil real (`supabase.auth.getUser()`) con **menú desplegable** (`Dashboard`, `Identidad & Motor LLM`, `Cerrar sesión`), scroll independiente entre sidebar y canvas, y drawer lateral en `< 1024px`.
- `EntrenamientoViewContent.tsx` y los 10 módulos (`modules/*/views/*.tsx`): adoptada paleta limpia de `13-Gestor_Proyectos` (`#2563EB` primario, `#1D4ED8` hover, `#EFF6FF` suave, `#0F172A` / `#64748B`, `#16845B` éxito), eliminada cabecera/banner duplicada en Entrenador de Oro, retirados fondos pastel lavados, descripciones `<p>` en `text-[13.5px] leading-relaxed`, y `0` `text-[9px]`/`text-[10px]`/`text-[11px]`/`font-mono` no-código/`font-black`.
- `DashboardViewContent.tsx`: reducción de saturación (`impeccable quieter`) reemplazando el banner morado/índigo vibrante por una tarjeta limpia sobre superficie blanca con acento contenido.
- `shared/styles/agentes-workspace.css`: escala oficial del Hub aplicada (`h1` `24px/800`, subtítulo `13.5px`, `.agentes-btn` `13px/600`, mínimo `12px`, reglas unificadas para `h2`, `h3`, `table th`, `table td`), tokens faltantes declarados (`--ag-color-surface-soft`, `--ag-radius-sm`, `--ag-color-primary-soft`, `--ag-color-primary-border`, `--ag-sidebar-bg`) y quiebre responsivo de `.agentes-module-header` movido a `@media (max-width: 1024px)` con `flex-wrap` y targets táctiles `>= 40px` en móvil.
- Los 10 módulos en `modules/*/views/*.tsx`: eliminados `text-[9px]`, `text-[10px]`, `text-[11px]`, `font-mono` en elementos no-código y normalizado `font-black` a `font-bold`.

## 2. Verificación real ejecutada

- **Typecheck (`npx tsc --noEmit -p tsconfig.json`):** `0` errores.
- **Tests (`vitest`):** `7` archivos / `42/42` tests en verde (`navigation.test.ts`, `cross-tenant.test.ts`, `moduleSync.test.ts`, `moduleMetrics.test.ts`, `moduleCoverage.test.ts`, `live-training.test.tsx`, `playground.test.tsx`).
- **Auditoría `Select-String` en `2-Agentes`:**
  - `text-[9px]`, `text-[10px]`, `text-[11px]`, `font-serif`: `0` coincidencias.
  - `font-family` fuera de `shared/styles/`: `0` coincidencias.
  - `font-mono`: `0` coincidencias fuera de `<code>` y `<pre>`.
  - `<svg>` inline en `modules/` y `shared/`: `0` coincidencias.
  - Secretos/credenciales (`service_role`, tokens): `0` coincidencias.
