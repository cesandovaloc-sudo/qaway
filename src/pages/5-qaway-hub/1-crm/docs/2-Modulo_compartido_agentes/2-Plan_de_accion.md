# 2. Plan de acción — Integración del agente compartido en el CRM

**Fecha:** 2026-12-02  
**Alcance:** Capa compartida (`src/shared/agents/`, `src/services/agents.ts`) + App CRM (`1-qawayLab-CRM`).  
**Estado:** Fase 1 implementada y validada; Fase 2 (puente con `/hub/rag` y Edge Function `agent-run`) planificada.

---

## 1. Modelo de Arquitectura Definido

* **`2-Agentes` (`/hub/agentes`):** consola maestra interna de Qaway Lab (diseño de prompts, auditoría, stress-tests y supervisión). El cliente final no ingresa allí.
* **Apps del cliente (CRM, y luego GP/Tienda):** embeben una vista ligera de **Asistente IA** (ej. `Configuración → Asistente IA`) consumiendo el hook compartido `useTenantAgent` exclusivamente desde `@/services/agents`, adaptándose al estilo visual de cada app.
* **RAG existente (`12-qaway_empresarial`, `/hub/rag`):** no se crea otro RAG; en Fase 2 el agente consulta `rag_projects` / `rag_document_chunks` vía `match_rag_chunks` filtrando por `tenant_id` y por los proyectos/ámbitos autorizados para ese agente (ej. normativa vs. ventas).

## 2. Fases de Implementación

* **Fase 1 — Hook compartido + Primer consumidor en CRM (EJECUTADA):**
  1. `saveTenantAgentConfig` en `src/shared/agents/loader.ts` (actualiza `tenants.ai_settings` e invalida caché por `tenantId`).
  2. `useTenantAgent(tenantId)` en `src/shared/agents/useTenantAgent.ts` (estado, cumplimiento, prompt compilado, activar/pausar, prueba rápida `testReply`).
  3. `AsistenteIAView.jsx` en `1-qawayLab-CRM/components/`, cargado vía `lazy()` en `ConfiguracionView.jsx` (pestaña `Asistente IA`).
* **Fase 2 — Puente real con `/hub/rag` + Runtime único `agent-run` (PENDIENTE):**
  1. Reemplazar `DEMO_VECTOR_768` en `contextEngine.ts` por embeddings reales (`generate-embeddings`) consultando `match_rag_chunks` de `12-qaway_empresarial` filtrado por `tenant_id` y `allowed_rag_projects`.
  2. Edge Function única `agent-run` (valida JWT + `tenant_id` + plan activo) y separación `draft` vs `published`.
* **Fase 3 — Adopción en otras apps del Hub (FUERA DE ALCANCE ACTUAL):**
  * GP (`13-Gestor_Proyectos`) y Tienda consumirán el mismo `useTenantAgent` desde `@/services/agents` en su respectiva ruta `/configuracion/asistente` cuando su etapa lo autorice.