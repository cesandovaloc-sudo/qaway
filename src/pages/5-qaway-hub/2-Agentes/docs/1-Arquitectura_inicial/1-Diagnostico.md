# 1. Diagnóstico — `2-Agentes` (Agentes de IA Responsable)

**Fecha:** 02-dic-2026
**App:** `src/pages/5-qaway-hub/2-Agentes/`
**Ruta:** http://localhost:4100/hub/agentes

---

## 1. Conclusión

La app **es la real y funciona**. Estaba caída por un error de código puntual (`User is not defined`) que ya fue corregido. El resto de hallazgos son deuda técnica y están listados abajo; **no se ejecutan sin aprobación**.

## 2. Evidencia de funcionamiento

| Capa | Resultado |
|---|---|
| Ruta 4100 | HTTP 200, h1 `Agentes Studio`, 23 botones, 10 pestañas clicables sin crash. |
| Móvil 375 px | `scrollWidth === clientWidth` → sin overflow horizontal. |
| Tests | `npx vitest run src/tests/agents` → 3 archivos, 23/23 en verde. No importan `AgentesHubPage`, por eso no detectaron el fallo. |
| BD principal | Esquema de agentes presente: `tenants.ai_settings`, `knowledge_base`, `golden_examples`, `correction_logs`, `training_sessions`, `conversations`, `messages`. Conteos: 12 tenants, 3 golden examples, 3 knowledge_base. |
| Sin sesión | `GET /rest/v1/tenants` → 401; la app cae a workspaces de ejemplo (modo demo). |

## 3. Error corregido (antes de este documento)

`AgentesHubPage.tsx` usaba `icon: User` sin importarlo de `lucide-react` → `ReferenceError: User is not defined` / «Algo salió mal». Origen: commit `9ce7328d2` (22-sep-2026). Se añadió `User` al import. Es el único cambio de código propio en esta revisión.

## 4. Deuda detectada (no ejecutada)

| # | Hallazgo | Ubicación |
|---|---|---|
| 1 | Ruta `/hub/agentes` declarada dos veces. | `src/router/AppRouter.jsx:635-642` |
| 2 | Tarjeta `Auto-detectado` en el registry en lugar de suite curada con `access: 'pro'`. | `src/config/routesRegistry.js` |
| 3 | Ruta inexistente `/sistemas-digitales/agentes-ia/agentesia` expuesta en el registry (404). | `src/config/routesRegistry.js` |
| 4 | Sin `HubAccessGuard` aunque la tarjeta del Hub dice `pro`; con 401 cae a demo silenciosa. | `HubPanelPage.jsx` / `AppRouter.jsx` |
| 5 | `agentConfig.ts` y `tools.ts` de `1-agente-supabase` importan `@qaway/agent-kit`, paquete ausente; no se usan en runtime. | `1-agente-supabase/` |
| 6 | `_docs` y `_privado` con `.gitignore` propio, fuera de control de versiones. | 5 sub-agentes |
| 7 | Numeración de carpetas (`1-agente-…` a `5-agente-…`) pendiente del reorden final. | raíz de la app |

## 5. Fuera de alcance

No se tocaron `13-Gestor_Proyectos/src/modules/configuracion/PermisosTab.tsx` ni `supabase/functions/admin-provision-user/index.ts`: son cambios ajenos presentes en el working tree.

Evidencias: `docs/1-Arquitectura_inicial/evidencias/1-diagnostico-inicial.txt`.
