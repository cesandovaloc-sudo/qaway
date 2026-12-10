# 3. Cambios y validación — Capa compartida de agentes

**Fecha:** 2026-12-02  
**Estado:** Capa base validada. Integración en CRM **no ejecutada** (pendiente de aprobación del plan).

## A. Capa base compartida (ya implementada y validada)

- [x] `src/shared/agents/` creado (types, service, helpers, loader, index) — facade sobre `2-Agentes` + loader único a `public.tenants.ai_settings` con caché e in-flight deduplication (`fetchTenantAgentWorkspace`, `isTenantAgentEnabled`, `invalidateTenantAgentCache`).
- [x] `src/services/agents.ts` creado — adapter único de consumo (cumple estándar secc. 4).
- [x] `npm run typecheck` (`tsc --noEmit -p tsconfig.json`) exit 0 tras agregar `loader.ts`.
- [x] Verificación de cumplimiento del estándar: frontera OK (consumo solo vía `@/services/agents`), composición OK, CSS N/A (sin UI nueva), docs/skills OK.
- [x] Commit `10a2d0f5` incluye estos cambios (junto con otros del Hub).

## B. Fase 1 — Hook compartido y vista embebida en CRM (EJECUTADA 2026-12-02)

- [x] `saveTenantAgentConfig` añadido en `src/shared/agents/loader.ts` (persiste `tenants.ai_settings` e invalida caché).
- [x] `useTenantAgent(tenantId)` creado en `src/shared/agents/useTenantAgent.ts` y exportado en `src/shared/agents/index.ts` → `@/services/agents`.
- [x] `src/pages/5-qaway-hub/1-qawayLab-CRM/components/AsistenteIAView.jsx` creado consumiendo exclusivamente `@/services/agents`.
- [x] Conectado vía `lazy()` + `Suspense` en `ConfiguracionView.jsx` (pestaña `Asistente IA`).
- [x] `npm run typecheck` (`tsc --noEmit -p tsconfig.json`) exit 0.
- [x] `git grep -n -E "shared/agents|2-Agentes" -- src/pages/5-qaway-hub/1-qawayLab-CRM/` vacío (cero imports directos prohibidos).

## C. Fase 2 — Puente real con `/hub/rag` y Runtime `agent-run` (EJECUTADA 2026-12-02)

- [x] `src/shared/agents/ragBridge.ts` creado (`fetchAvailableRagProjects` con caché e in-flight sobre `rag_projects` + `runTenantAgent` invocando `agent-run`).
- [x] `useTenantAgent.ts` actualizado con carga paralela `Promise.all`, `allowedRagProjects`, `setAllowedRagProjects` y `runLiveReply`.
- [x] `supabase/functions/agent-run/index.ts` creada: valida JWT, verifica `tenants.ai_settings.enabled`, genera embedding 768 dims (`text-embedding-004`), consulta `match_rag_chunks` en paralelo **solo** para `allowed_rag_projects` y ejecuta el LLM. *(Pendiente de despliegue: `supabase functions deploy agent-run`).*
- [x] `AsistenteIAView.jsx` actualizado para seleccionar proyectos RAG permitidos (`/hub/rag`) y probar en vivo contra `agent-run`.
- [x] `npm run typecheck` (`tsc --noEmit -p tsconfig.json`) exit 0.
- [x] `git grep -n -E "shared/agents|2-Agentes|12-qaway_empresarial" -- src/pages/5-qaway-hub/1-qawayLab-CRM/` vacío.

## D. Deuda opcional / Fase 3 (pendiente)

- [ ] Desplegar Edge Function `agent-run` en Supabase (`supabase functions deploy agent-run`).
- [ ] Separar configuración `draft` vs `published` en `tenants.ai_settings`.
- [ ] Tests unitarios en `src/shared/agents/` y saneamiento estructural de `2-Agentes`.