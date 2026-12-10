# 1. Diagnóstico — Capa compartida de agentes IA (`src/shared/agents/` + `src/services/agents.ts`)

**Fecha:** 2026-12-02  
**Alcance:** App CRM (`src/pages/5-qaway-hub/1-qawayLab-CRM/`) + capa transversal compartida (`src/shared/agents/`, `src/services/agents.ts`) + módulo fuente de verdad `src/pages/5-qaway-hub/2-Agentes/`.  
**Estado:** Capa base implementada y validada (`typecheck` OK). **Sin integración en el CRM** (pendiente de decisión de módulo/funcionalidad).  
**Estándar de referencia:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` (secc. 4 — frontera con librerías superiores).

---

## 1.1. Qué se ha avanzado (ya commiteado en `10a2d0f5`)

1. **Módulo compartido `src/shared/agents/`** (4 archivos) siguiendo el patrón de `shared/notifications` y `shared/profiles`:
   - `types.ts` — re-exporta los tipos de `2-Agentes/types/agent.types.ts` + tipos mínimos de consumo (`TenantId`, `AgentSimulationResult`, `AgentPromptRequest`).
   - `service.ts` — facade sobre `promptEngine` y `contextEngine` del módulo Agentes + helpers de consumo (`isAgentWorkspaceReady`, `getAgentDisplayName`, `isAgentCompliant`, `summarizeAgentWorkspace`).
   - `helpers.ts` — `emptyContextPackage`, `truncatePrompt`.
   - `index.ts` — API pública del módulo compartido.
2. **Adapter único de consumo `src/services/agents.ts`** — cumple secc. 4 del estándar: re-exporta `../shared/agents` y los tipos explícitos. Es el único punto de entrada permitido para apps del Hub.
3. **Fuente de verdad (no duplicada)**: `src/pages/5-qaway-hub/2-Agentes/` (`promptEngine.ts`, `contextEngine.ts`, `agent.types.ts`) — se consume por re-export, no se clona.

Funciones expuestas (vía `@/services/agents`): `assembleCompleteSystemPrompt`, `assemblePromptWithContext`, `compileCapa1Voice`, `compileCapa2Knowledge`, `compileFewShotGoldenExamples`, `auditPromptCompliance`, `simulateAgentResponse`, `buildTenantContext`, `buildContextForTurn`, `createContextInspection`, `formatContextForPrompt`, más los helpers.

## 1.2. Estado actual del CRM respecto a agentes

- **No existe consumo** de `@/services/agents` en `src/pages/5-qaway-hub/1-qawayLab-CRM/` (grep vacío).
- El CRM no tiene módulo de "agente" ni pantalla de cumplimiento/prompt compilado.
- La capa de **entrenamiento** (`AgentLiveTrainingStudio`, `AgentTrainingStudio`, etc.) vive en `2-Agentes/components/` y **no** está expuesta vía el shared (solo prompt/context engines). Integrar entrenamiento desde CRM requeriría exponer más superficie.

## 1.3. Validaciones ejecutadas

- `npm run typecheck` exit 0 tras crear `shared/agents/` y `services/agents.ts`.
- Verificación de cumplimiento del estándar `docs/13-Estandar_creacion_apps_hub`: cumple en CSS (N/A, sin UI nueva), composición, frontera (consumo solo vía `@/services/agents`), docs/skills.

## 1.4. Observaciones / deuda detectada (sin tocar código)

1. **Sin tests** en `src/shared/agents/` (opcional, no bloqueante).
2. **Módulo `2-Agentes` no sigue al 100% la estructura obligatoria del estándar** (faltan `config/`, `validations/`, `tests/` en su raíz) — pre-existente, fuera de alcance de esta iniciativa.
3. **Capa de entrenamiento no está en el shared**: solo se comparten engines de prompt/context. Si se quiere entrenar/editar el agente desde el CRM, hay que decidir qué superficie exponer (riesgo de acoplamiento).
4. **Consumo debe hacerse exclusivamente vía `@/services/agents`** (nunca `@/shared/agents` ni `@/pages/5-qaway-hub/2-Agentes` directamente) — regla a respetar en cualquier integración.

## 1.5. Lo que NO está documentado aún (motivo de esta iniciativa)

No existe plan ni diagnóstico previo para integrar el entrenador/agente en el CRM. Esta carpeta lo documenta antes de cualquier cambio de código, según la regla "primero documenta, no se hace nada sin documentar".

## 1.6. Fuera de alcance activo (no se documenta aquí)

Cambios commiteados en `10a2d0f5` que tocan GP (`13-Gestor_Proyectos`), bootcamp (`4-academy/3-bootcamp`) y reorganización del Hub quedan fuera del alcance activo de esta etapa (solo CRM). No se proponen cambios sobre ellos. Su documentación, si aplica, corresponde a sus propios módulos/agentes.