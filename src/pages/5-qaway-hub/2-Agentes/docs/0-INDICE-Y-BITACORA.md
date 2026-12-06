# 0. Índice y bitácora — `2-Agentes`

Esta carpeta es la **única** documentación operativa de la app. `docs/13-Estandar_creacion_apps_hub/` es solo un manual de lectura: no se edita, no se mueve y no se audita desde aquí.

## Estructura

```
docs/
├── 0-INDICE-Y-BITACORA.md
├── 1-Arquitectura_inicial/
│   ├── 1-Diagnostico.md
│   ├── 2-Plan_de_accion.md
│   ├── 3-Cambios_y_validacion.md
│   ├── 4-Auditoria_estandar_hub.md
│   └── evidencias/
│       ├── 1-diagnostico-inicial.txt
│       ├── 2-rutas-1-3.txt
│       ├── 3-auditoria-estandar.txt
│       ├── 4-validacion-fase-b-d.txt
│       ├── 5-validacion-fase-c.txt
│       ├── 6-validacion-fase-e.txt
│       └── 7-validacion-fase-f.txt
└── 2-Historicos/
    ├── .gitignore
    ├── creacion_app_implementacion.md
    ├── marco_maestro_agentes_ia_responsable.md
    ├── REPORTE_ESTADO_VALIDADOR.md
    └── SUPABASE_MIGRATION.md
└── 3-Unificacion_estandar_hub/
    ├── 1-Diagnostico.md
    ├── 2-Plan_de_accion.md
    └── 3-Cambios_y_validacion.md
```

En la raíz de la app solo quedan `AgentesHubPage.tsx` (el archivo de la página) y `AGENTS.md` (instrucciones activas para agentes). `docs/13-Estandar_creacion_apps_hub/` sigue siendo solo manual de lectura.

## Bitácora

| Fecha | Hito | Estado |
|---|---|---|
| 02-dic-2026 | Diagnóstico inicial de la app (ruta 4100, tests, BD, deuda). | ✅ Documentado en `1-Diagnostico.md`. |
| 02-dic-2026 | Plan de saneamiento redactado **antes** de ejecutar cualquier cambio posterior. | ✅ Documentado en `2-Plan_de_accion.md`. |
| 02-dic-2026 | Fix de `User` en `AgentesHubPage.tsx`. | ⚠️ Aplicado con anterioridad a este documento; se conserva y se registra en `3-Cambios_y_validacion.md`. No se revierte sin instrucción. |
| — | Ejecución de los puntos 1-6 del plan. | ⏳ **Pendiente de aprobación del usuario.** |
| 03-dic-2026 | Decisión: sin commit y sin ejecución; solo documentar deuda. `AppRouter.jsx` y `routesRegistry.js` tienen cambios ajenos sin commitear; no se tocan. | ✅ Registrado. |
| 03-dic-2026 | Orden de raíz: `_docs/` renombrado y movido a `docs/2-Historicos/`, junto con los 4 `.md` antiguos sueltos. No se borró ningún archivo. | ✅ Hecho. |
| 03-dic-2026 | Commit total `e2a3d0f5` de todo el working tree (CRM, rutas y docs). Sin amend/reset/force. | ✅ Hecho. |
| 03-dic-2026 | Paso 1: ruta única `/hub/agentes` en `AppRouter.jsx`. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 2: tarjeta manual en `routesRegistry.js` + exclusión `2-Agentes`. | ✅ Registry 17/260/143. |
| 03-dic-2026 | Paso 3: ruta falsa `/agentesia` fuera del registry. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 6: revisión de `_privado` solo lectura; sin mover ni versionar privados. | 🔎 Documentado. |
| 03-dic-2026 | Paso 4: `HubAccessGuard` aplicado a `/hub/agentes` (requiere sesión); sin sesión redirige a `/login`. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 5: `agentConfig.ts` / `tools.ts` se quedan donde están por decisión del usuario. | ✅ Registrado como deuda. |
| 03-dic-2026 | Revisión del estándar del Hub y auditoría documental de la app: checklist completo, BD en solo lectura y plan por fases. | ✅ `4-Auditoria_estandar_hub.md` + `evidencias/3-auditoria-estandar.txt`. |
| 03-dic-2026 | Relectura del manual **actualizado**: se añadieron `WorkspaceShell`, `ModuleHeader` + footer con contador, `ViewSwitcher`, `useModoSync`/Undo-Redo, `localStorage` solo visual, SQL gobernado, imágenes y skills. | ✅ Matriz ampliada a 5 bloques (A-E) con fases G-H. |
| 03-dic-2026 | Leyenda institucional en el sidebar de `AgentesHubPage.tsx` y rutas históricas de `AGENTS.md` corregidas a `docs/2-Historicos/`. | ✅ Validado con `tsc -b`. |
| 03-dic-2026 | Fase B: `DEFAULT_VERIFY_TOKEN` eliminado de `AgentDeploymentStudio.tsx` y de los docs; la UI lee `aiSettings.waba_verify_token` y arranca vacía. | ✅ Pendiente externo: rotar en Meta/Supabase Secrets. |
| 03-dic-2026 | Fase D: `config/routes.ts` + `config/navigation.ts`, deep links `/hub/agentes/<slug>`, rutas `/hub/agentes/:module` y canonización de base/slug inválido. | ✅ Validado con `tsc` y tests. |
| 03-dic-2026 | Test `src/tests/agents/navigation.test.ts` (slug único, roundtrip, resolución por pathname). | ✅ 4 archivos, 29/29 tests. |
| 03-dic-2026 | Validación autenticada en 4100: 10 deep links, recarga, Atrás, canonización, token vacío, consola 0 errores y móvil 375×812 sin overflow. | ✅ `evidencias/4-validacion-fase-b-d.txt`. |
| 03-dic-2026 | Fase C: revocados grants `anon` y endurecidas 6 políticas a `TO authenticated` en `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships` (migración aplicada). | ✅ `evidencias/5-validacion-fase-c.txt`. |
| 04-dic-2026 | Fase E: 10 módulos migrados a `modules/<slug>/<Modulo>View.tsx` + `views/`; `validations/` con `MODULE_VALIDATORS`, validación en guardado y candado `tests/moduleCoverage.test.ts`. | ✅ 34/34 tests, 10 deep links sin overflow. `evidencias/6-validacion-fase-e.txt`. |
| 04-dic-2026 | Fase F: `WorkspaceShell`, `ModuleHeader`, footer con contador y drawer `Ver Detalle`; CSS scoped `.agentes-v1` con tokens. | ✅ 39/39 tests, 10 deep links y móvil 375×812 sin overflow. `evidencias/7-validacion-fase-f.txt`. |
| 04-dic-2026 | Fase G: `useModoSync`, `useWorkspaceHistory` (Undo/Redo + `Ctrl+Z`/`Ctrl+Y`), `SaveHistoryToolbar` en `ModuleHeader` y retiro de `localStorage` de negocio (`STORAGE_KEY_AGENTS`). | ✅ `typecheck` 0 errores, 42/42 tests (`evidencias/8-validacion-fase-g.txt`). |
| 04-dic-2026 | Fase H: tablas `ag_roles_c`, `ag_tonos_c` y `ag_agentes` con `empresa_id`, RLS `TO authenticated` y cero `anon`. | **[EJECUTADO Y VALIDADO] 2026-12-04** — registrada migración `supabase/migrations/20261204124200_agentes_fase_h.sql`. |
| 06-dic-2026 | Unificación shell, perfil superior derecho, alineación sidebar, escala tipográfica Hub (`>= 12px`, `h1` 24px, `h2` 14.5px, `.btn` 13px), limpieza `font-mono`/`font-black`, drawer móvil `< 1024px`, tokens CSS y reducción de saturación (`impeccable quieter` + `adapt`). | ✅ `tsc --noEmit` 0 errores, 42/42 tests. Documentado en `3-Unificacion_estandar_hub/`. |
| — | Paso 7: renombrado/numeración final. | ⏳ Reorden final del Hub. |

