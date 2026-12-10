# 6. Revisión de `2-Agentes` (app del Hub)

**Fecha:** 02-dic-2026 · **Alcance:** `src/pages/5-qaway-hub/2-Agentes/`
**Evidencias:** `evidencias/6-agentes-revision.txt`
**Enlace de revisión:** http://localhost:4100/hub/agentes

---

## 1. Veredicto

**Sí es la app real de Agentes de IA Responsable y funciona.** Antes de esta revisión estaba caída por un error de código: `User is not defined` en `AgentesHubPage.tsx`. Se corrigió **una sola línea** (el import de `User` desde `lucide-react`) y la ruta vuelve a renderizar.

| Capa | Estado | Evidencia |
|---|---|---|
| Código | ✅ App real y vigente | `AgentesHubPage.tsx` con 10 studios; último cambio funcional 22-sep-2026 (commit `9ce7328d2`). |
| Ruta 4100 | ✅ HTTP 200 | `/hub/agentes` → h1 `Agentes Studio`, 23 botones, 10 pestañas clicables sin crash. |
| Móvil | ✅ Sin overflow | 375 px: `scrollWidth === clientWidth`. |
| Tests | ✅ 23/23 verdes | `npx vitest run src/tests/agents` (3 archivos). Pero no cubren `AgentesHubPage`, por eso no detectaron el bug. |
| BD | ✅ Esquema presente en la BD principal | `tenants.ai_settings`, `knowledge_base`, `golden_examples`, `correction_logs`, `training_sessions`, `conversations`, `messages`. Datos reales: 12 tenants, 3 golden examples, 3 filas de knowledge. |
| Sin sesión | ⚠️ Modo demo | `GET /rest/v1/tenants` → 401; la app cae a workspaces locales de ejemplo. La tarjeta del Hub dice `access: 'pro'` pero la ruta no tiene `HubAccessGuard`. |

---

## 2. Qué contiene la carpeta

42 archivos / 0.37 MB.

```
2-Agentes/
├── AgentesHubPage.tsx          entry point (tabs: entrenamiento, estrés, correcciones,
│                               conocimiento, identidad, voz, deploy, dashboard, live…)
├── AGENTS.md                   contexto operativo del módulo (gobernanza 3 capas,
│                               Ley 31814, Ley 29733, Google PAIR)
├── REPORTE_ESTADO_VALIDADOR.md
├── SUPABASE_MIGRATION.md
├── creacion_app_implementacion.md
├── marco_maestro_agentes_ia_responsable.md
├── components/                 10 studios (Training, StressTest, CorrectionLog,
│                               Playground, Knowledge, Identity, Voice, Deployment,
│                               ExecutiveDashboard, LiveTraining)
├── services/                   promptEngine, contextEngine, …
├── data/                       defaultAgents (workspaces demo)
├── types/                      agent.types
├── 1-agente-supabase/          referencia: agentConfig.ts + tools.ts + _privado
├── 2-agente-consultor-ventas/  referencia: README + agentConfig + tools + _privado
├── 3-agente-agendamiento-citas/
├── 4-agente-soporte-triaje/
└── 5-agente-supervisor-auditor/
```

**Los 5 sub-agentes numerados son material de referencia, no código ejecutado.** `agentConfig.ts` / `tools.ts` importan de `@qaway/agent-kit`, paquete que no existe en el repo. Se conservan; no se ha borrado nada.

---

## 3. Lo que se corrigió

`AgentesHubPage.tsx`, bloque de imports de `lucide-react`:

```diff
   CheckCircle2,
-  BarChart2
+  BarChart2,
+  User
 } from 'lucide-react'
```

`User` se usa en la pestaña `Entrenamiento en Vivo` (`icon: User`, línea 248). El import faltaba desde el commit `9ce7328d2` (22-sep-2026), no fue causado por el ordenamiento de carpetas.

No se tocó nada más del módulo. No se movieron archivos, no se renombraron carpetas y no se cambió el esquema de BD.

---

## 4. Deuda detectada (no aplicada)

Ver tabla en `4-Pendientes_y_deuda.md`, filas 35-42:

- **Duplicado de ruta** en `AppRouter.jsx:635-642` (`hub/agentes` y `/hub/agentes`).
- **Tarjeta `Auto-detectado`** en `routesRegistry.js` en lugar de una suite curada con `access: 'pro'`.
- **Ruta falsa** `/sistemas-digitales/agentes-ia/agentesia` en el registry (404 real).
- **401 anónimo** en `/rest/v1/tenants` sin guard de acceso; modo demo silencioso.
- **`agentConfig.ts` / `tools.ts`** de los sub-agentes con imports a paquete inexistente.
- **`_docs` / `_privado`** con `.gitignore` propio, fuera de control de versiones.
- Numeración `1-agente-…` a `5-agente-…` pendiente del reorden final.

Estas correcciones **no se aplicaron**: el alcance de esta pasada era verificar que la app es real y que abre en 4100, no rediseñar su acceso ni su registro de rutas.

---

## 5. Cambios ajenos en el working tree

`git status` muestra dos archivos modificados que **no** pertenecen a esta revisión y no se tocaron:

- `src/pages/5-qaway-hub/13-Gestor_Proyectos/src/modules/configuracion/PermisosTab.tsx`
- `supabase/functions/admin-provision-user/index.ts`

El único cambio propio es `src/pages/5-qaway-hub/2-Agentes/AgentesHubPage.tsx`.

---

## 6. Documentación

La carpeta `docs/` está ignorada por `.gitignore:24`. Los archivos nuevos de `docs/10-Orden_carpetas_hub/` no están versionados; para incluirlos hay que hacer `git add -f docs/10-Orden_carpetas_hub/`.
