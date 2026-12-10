# 2. Plan de Acción — Unificación de Shell, Perfil y Tipografía (`2-Agentes`)

**Fecha:** 2026-12-06

1. **Shell y navegación (`AgentesHubPage.tsx`):**
   - Añadir `text-left`, `min-w-0`, `shrink-0` en iconos y `leading-snug` en los ítems del sidebar.
   - Reubicar el perfil de usuario a la esquina superior derecha del `<header>` y mover el acceso `Métricas` a la barra de acciones rápidas.
   - Dejar en el pie del sidebar solo el estado de `Ley 31814 Activa`, versión `v4.0` y la leyenda institucional `Sistema creado por Qaway Lab · Derechos reservados`.
2. **Escala tipográfica CSS Scoped (`shared/styles/agentes-workspace.css`):**
   - Alinear `ModuleHeader` (`h1` `24px / 800`, subtítulo `13.5px / 400`), `.agentes-btn` (`13px / 600`), `agentes-mode-toggle` (`12.5px`), eyebrow/badges/drawer (mínimo `12px`).
   - Definir reglas base en `.agentes-workspace-body` para `h2` (`14.5px / 700`), `h3` (`14px / 700`), `table th` (`12px / 700`) y `table td` (`12.5px`).
3. **Limpieza en los 10 módulos (`modules/*/views/*.tsx`):**
   - Sustituir todo `text-[9px]`, `text-[10px]` y `text-[11px]` por `text-xs` (`12px` mínimo).
   - Retirar `font-mono` de elementos no técnicos y normalizar `font-black` a `font-bold`.
4. **Validación de cierre:**
   - Ejecutar `tsc --noEmit -p tsconfig.json`, suite Vitest (`7` archivos / `42` tests) y barridos `Select-String`.
