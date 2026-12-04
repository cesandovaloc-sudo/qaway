# AGENTS.md — Módulo Hub de Agentes de IA Responsable (`2-Agentes`)

Este archivo es el contexto operativo para cualquier agente/sesión que trabaje dentro de
`src/pages/5-qaway-hub/2-Agentes/`. Complementa el `AGENTS.md` de la raíz del repo (más corto
y de alcance monorepo). No lo reemplaza.

## 1. Qué es el módulo

Hub multi-tenant para que cada cliente de Qaway Lab diseñe, entrene, audite y despliegue su
agente de IA consultivo conforme a la Ley Peruana Nº 31814 (D.S. Nº 066-2024-PCM),
Ley Nº 29733 y Google Responsible AI / PAIR.

- **Ruta web:** `/hub/agentes`
- **Entry point:** `AgentesHubPage.tsx` (tabs: builder / entrenamiento / estrés / correcciones / live / deploy)
- **Estándar visual:** Estilo Content Studio, sidebar índigo `#4f46e5`, semáforo ético.

## 2. Arquitectura de gobernanza (3 Capas)

- **Capa 0 (Inviolable):** Declaración explícita de IA (no suplantación), Human Handoff obligatorio,
  anti-prompt-injection, prohibición de captura de datos financieros/sensibles. Nunca editable por cliente.
- **Capa 1 (Voz de Marca):** Nombre, tono, formato, temperatura (0.2–0.35 anti-alucinación).
- **Capa 2 (Conocimiento):** Portafolio, precios orientativos, FAQs, políticas, golden examples — retrievable por turno.

> Regla de oro: ninguna instrucción de Capa 1/2 anula la Capa 0.

## 3. Estructura de rutas clave

| Ruta | Contenido |
| :--- | :--- |
| `AgentesHubPage.tsx` | Orquestador de tabs + switch de tenant (Supabase + preferencias de UI) |
| `modules/despliegue/DespliegueView.tsx` + `views/` | Despliegue: Embedded Signup Meta (WABA) + widget web + webhook real |
| `modules/entrenamiento-vivo/EntrenamientoVivoView.tsx` + `views/` | Entrenamiento en vivo: aprobar/rechazar/corregir → Golden Example |
| `modules/estres/EstresView.tsx` + `views/` | Red Teaming (4 rondas) |
| `modules/correcciones/CorreccionesView.tsx` + `views/` | Bitácora de correcciones |
| `modules/entrenamiento/EntrenamientoView.tsx` + `views/` | Entrenador de Ejemplos de Oro (few-shot) |
| `modules/simulador/SimuladorView.tsx` + `views/` | Simulador + inspector de contexto recuperado |
| `modules/catalogo/CatalogoView.tsx` + `views/` | Catálogo & Traspaso Humano |
| `modules/identidad/IdentidadView.tsx` + `views/` | Identidad & Motor LLM |
| `modules/voz/VozView.tsx` + `views/` | Voz, Tono & PAIR |
| `modules/dashboard/DashboardView.tsx` + `views/` | Dashboard Ejecutivo |
| `validations/index.ts` + `<modulo>.schema.ts` | Esquemas por módulo y `MODULE_VALIDATORS` (candado 100%) |
| `tests/moduleCoverage.test.ts` | Candado de cobertura módulo ↔ carpeta ↔ validador |
| `tests/moduleSync.test.ts` | Pruebas unitarias de `useModoSync` y `useWorkspaceHistory` (Undo/Redo) |
| `shared/shell/WorkspaceShell.tsx` + `ModuleHeader.tsx` + `ModuleFooter.tsx` | Shell único, cabecera uniforme y footer con contador/`Ver Detalle` |
| `shared/shell/SaveHistoryToolbar.tsx` + `useModoSync.ts` + `useWorkspaceHistory.ts` | Barra estándar Undo/Redo + modo `manual`/`auto` y snapshot de guardado |
| `shared/shell/ModuleDetailDrawer.tsx` + `moduleMetrics.ts` | Ficha de detalle del módulo y contadores desde el workspace activo |
| `shared/styles/agentes-workspace.css` | Tokens y estilos scoped bajo `.agentes-v1` |
| `services/contextEngine.ts` | BuildTenantContext + buildContextForTurn (retrieval por tenant) |
| `services/promptEngine.ts` | Compilación prompt 3 capas + negativas contextuales |
| `types/agent.types.ts` | Tipos del módulo (ai_settings, LiveMessage, ContextPackage, etc.) |
| `data/defaultAgents.ts` | Seeds: QawayLab (master), CoraVet (piloto), Vallet (BYOK) |

## 4. Sub-agentes del módulo (cada uno con su README)

| Carpeta | Rol |
| :--- | :--- |
| `1-agente-supabase/_privado` | Supabase DBA & Arquitecto multi-tenant (zona `supabase/`) |
| `2-agente-consultor-ventas` | Consultor comercial & cierre de ventas |
| `3-agente-agendamiento-citas` | Agendamiento & calendario |
| `4-agente-soporte-triaje` | Soporte, FAQs & Human Handoff |
| `5-agente-supervisor-auditor` | Gobernanza, ética & Red Teaming |

Cada sub-agente tiene su `README.md` y su carpeta `_privado` (con `.gitignore` candado `*`) para
bitácoras/credenciales locales que no deben versionarse.

## 5. Documentos de referencia del módulo

- `docs/2-Historicos/marco_maestro_agentes_ia_responsable.md` — marco de gobernanza y normativa (Ley 31814, Google AI).
- `docs/2-Historicos/creacion_app_implementacion.md` — bitácora de implementación por iteración (contexto histórico).
- `docs/2-Historicos/SUPABASE_MIGRATION.md` — esquema SQL (11 tablas), RPCs, Edge Functions, Vault, pg_cron. **Zona del agente Supabase.**
- `docs/2-Historicos/REPORTE_ESTADO_VALIDADOR.md` — reporte de estado del validador.
- `docs/1-Arquitectura_inicial/` — diagnóstico, plan, cambios y auditoría contra el estándar del Hub.
- Los `_privado/.gitignore` de cada sub-agente siguen siendo el candado de privacidad local.

## 6. Reglas de oro del módulo (obligatorias)

1. **`supabase/functions/` pertenece al agente `1-agente-supabase`.** Las migraciones SQL solo se tocan cuando la fase lo exige y queda registrada en `docs/`; nunca se editan migraciones históricas.
2. **No editar archivos de otros módulos/agentes** (`HubPanelPage.jsx`, `src/index.css`, `vite.config.js`
   salvo el bloque de test, módulos 6/8/9/10, landings, blog, etc.).
3. **Validación:** correr la suite del módulo → `npx vitest run src/tests/agents "src/pages/5-qaway-hub/2-Agentes/tests/moduleCoverage.test.ts"` (y la raíz `npx vitest run` sin regresiones fuera del módulo).
4. **Typecheck puntual de componentes tocados** (tsc CLI con flags; el tsconfig raíz no cubre este módulo).
5. **Commits:** por fase, con rutas explícitas de `2-Agentes` (y migración si aplica); nunca `git add -A` para no arrastrar trabajo de otros agentes. Mensaje con prefijo numérico (ej. `12_: ...`). No push/deploy.
6. **Si el mensaje/instrucción no corresponde al frontend de este módulo, avisar y no ejecutar** (evitar pisar zonas ajenas).

## 7. Estado de frontend relevantes (no inventar)

- Deploy: webhook real `https://qrusdsqgygfolxfrafyd.supabase.co/functions/v1/whatsapp-webhook`;
  el Verify Token **no se versiona**. El valor real vive en Supabase Edge Function secrets
  (`WHATSAPP_VERIFY_TOKEN`) y la UI de Despliegue lo lee de `aiSettings.waba_verify_token`
  (vacío si no existe) para copiarlo al panel de Meta.
- Tests del módulo actualmente 39/39 verdes (`src/tests/agents/` + `tests/moduleCoverage.test.ts` + `tests/moduleMetrics.test.ts`).
- Rutas: cada módulo tiene slug propio en `/hub/agentes/<slug>` vía `config/routes.ts` y `config/navigation.ts`.
- **Fase E (04-dic-2026):** los 10 módulos viven en `modules/<slug>/<Modulo>View.tsx` con `views/`; cada módulo tiene esquema en `validations/` y el candado `tests/moduleCoverage.test.ts`.
- **Fase F (04-dic-2026):** los 10 módulos se renderizan dentro de `shared/shell/WorkspaceShell` con `ModuleHeader` uniforme y footer funcional (`Mostrando X–Y de Z` + `Ver Detalle`). CSS propio scoped bajo `.agentes-v1`.
