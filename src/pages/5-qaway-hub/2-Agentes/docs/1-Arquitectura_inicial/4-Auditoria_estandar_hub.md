# 4. Auditoría contra el Estándar Oficial de Apps del Hub

**Fecha:** 03-dic-2026
**Manual revisado (solo lectura):** `docs/13-Estandar_creacion_apps_hub/` — no se editó, movió ni auditó como carpeta; solo se leyó para contrastar esta app. Esta versión re-audita el manual **actualizado** (incluye `WorkspaceShell`, `ModuleHeader`, footer con contador, `ViewSwitcher`, `useModoSync`, `localStorage`, SQL gobernado, imágenes de referencia y skills).
**App auditada:** `src/pages/5-qaway-hub/2-Agentes/`
**Evidencia cruda:** `docs/1-Arquitectura_inicial/evidencias/3-auditoria-estandar.txt`

---

## 1. Resultado global

`2-Agentes` **funciona y está protegida**, pero **no cumple todavía el estándar estructural completo** del Hub. Es una app antigua (nació como página única con tabs), mientras el manual exige una arquitectura modular con `src/App.tsx`, `src/modules/`, `src/config/`, `src/validations/`, `src/shared/` y `src/tests/`.

> Regla del manual aplicada: **prohibido reportar “Cumple ✅” si persisten desviaciones**. Aquí se listan una por una, incluidas las exigencias añadidas en la última revisión del manual.

**Lo que sí cumple:** documentación propia, `AGENTS.md`, `lazy()`, ruta única, RLS activo en las 11 tablas, 0 secretos en código fuente, 0 imágenes importadas, `dist` sin `.md` ni rutas absolutas, `tsc -b` sin errores, 0 shims, 0 CSS cruzado y 0 skills dentro del repo.

## 2. Matriz contra el manual vigente (03-dic-2026)

### A. Estructura, composición y frontera

| # | Requisito | Estado | Evidencia / brecha |
|---|---|---|---|
| A1 | `src/App.tsx` con shell único (Sidebar + Topbar + Keep-Alive + ErrorBoundary) | ⚠️ | El entry point sigue siendo `AgentesHubPage.tsx` y actúa como shell único. **Fase F:** el área de módulos se renderiza dentro de `shared/shell/WorkspaceShell`; el shell raíz no se movió a un `src/App.tsx` paralelo (estructura module-local documentada). |
| A2 | `src/modules/<modulo>/<Modulo>View.tsx` + subcarpeta `views/` obligatoria + `viewMode` | ✅ | **Fase E:** 10 módulos en `modules/<slug>/<Modulo>View.tsx` + `views/`, cada orquestador con `viewMode` preparado. Estructura module-local documentada. |
| A3 | `src/config/routes.ts` y `navigation.ts`; cero rutas hardcodeadas | ⚠️ | `config/routes.ts` y `config/navigation.ts` existen (module-local) y la UI navega por helpers. Persisten URLs `/hub/agenda` en prompts/enlaces de sub-agentes y seeds `data/defaultAgents.ts` (contenido de negocio, no rutas de esta app). |
| A4 | `src/validations/*` + `MODULE_VALIDATORS` conectados a `upsert*`/`save*` | ✅ | **Fase E:** 10 esquemas en `validations/` y `MODULE_VALIDATORS`; `handleSaveAll` ejecuta `validateWorkspace()` antes de persistir. |
| A5 | `src/tests/moduleCoverage.test.ts` en verde (candado 100%) | ✅ | **Fase E/F:** `tests/moduleCoverage.test.ts` (5 tests, incluye shell compartido) + suite `src/tests/agents`: 39/39 en verde. |
| A6 | Cero shims temporales (`from './*'` a duplicados de `shared/`) | ✅ | No se encontraron re-exportaciones shim. |
| A7 | Cero archivos sin consumidores | ⚠️ | `agentConfig.ts` y `tools.ts` de los 5 sub-agentes no tienen consumidor de runtime. **Decisión del usuario:** se quedan como deuda. |
| A8 | Vistas compartidas viven una sola vez en `src/shared/`; prohibido importar entre módulos hermanos | ✅ | Los 10 studios son exclusivos y no se importan entre sí. No existe `src/shared/`, pero tampoco hay vistas duplicadas que extraer. |
| A9 | Ningún módulo importa `../../../../../` ni `14-Librerías`; todo entra por `src/services/` | ✅ | Los componentes usan imports `@/...` y `@/config/supabase`. No hay imports hacia otras apps ni hacia `14-Librerías`. |
| A10 | Inventario 100% menú/router ↔ `src/modules/` antes de tocar código | ⚠️ | El inventario existe y está documentado (10 tabs), pero **no** está normalizado en `src/modules/`; el saneamiento previo aún no se ejecutó. |

### B. Rutas, navegación y vistas

| # | Requisito | Estado | Evidencia / brecha |
|---|---|---|---|
| B1 | 1 módulo = 1 slug propio (`/hub/agentes/<modulo>`), sincronizado con React Router, recarga y botón Atrás | ❌ | Los 10 módulos son estado interno (`activeTab`). Solo existe `/hub/agentes`; recargar siempre cae en el mismo tab. |
| B2 | `ViewSwitcher` a la derecha de la barra de herramientas: oculto con 1 vista, visible con 2+ | ❌ | No existe `ViewSwitcher` ni `viewMode`. La navegación actual es un menú lateral de módulos, no un selector de vistas. |
| B3 | Subcarpeta `views/` en todo módulo, aunque hoy tenga una sola vista | ❌ | No existe `src/modules/`. |

### C. Aislamiento visual, shell y tipografía

| # | Requisito | Estado | Evidencia / brecha |
|---|---|---|---|
| C1 | `WorkspaceShell` único con sangría/padding/ancho idénticos en el 100% de módulos | ✅ | **Fase F (04-dic-2026):** `shared/shell/WorkspaceShell.tsx` envuelve los 10 módulos con la misma cápsula, padding y ancho útil. |
| C2 | `ModuleHeader` uniforme + `<footer className="footer">` en el 100% de módulos (incluido Mensajes) | ✅ | **Fase F:** `ModuleHeader` uniforme y footer dentro de la cápsula (`agentes-footer`) en los 10 módulos. Las tarjetas introductorias internas de cada studio siguen como contenido del módulo. |
| C3 | Footer funcional: contador `Mostrando X–Y de Z registros` + acción `Ver Detalle`/cierre | ✅ | **Fase F:** contador dinámico desde el workspace activo y `Ver Detalle` abre/cierra un drawer con la ficha del módulo (Escape y clic fuera lo cierran). |
| C4 | Leyenda `Sistema creado por Qaway Lab · Derechos reservados` **debajo del acceso fijo a Configuración** en el sidebar | ⚠️ | La leyenda **sí existe** al pie del sidebar (`AgentesHubPage.tsx` L387-389, añadida el 03-dic-2026). Pero esta app **no tiene un acceso fijo a Configuración** en su sidebar, así que no puede ubicarse “debajo” de él. |
| C5 | Tipografía única, escala y tokens en `src/shared/styles/`; cero fuentes ad-hoc o tamaños huérfanos | ⚠️ | **Fase F:** el shell ya usa tokens CSS (`--ag-font-sans`, escala de header/footer) en `shared/styles/agentes-workspace.css`. Las vistas de negocio todavía usan utilidades Tailwind con tamaños puntuales; falta normalizar el 100% de la tipografía interna. |
| C6 | CSS 100% encapsulado bajo prefijo raíz único (`.agentes-v1`) | ✅ | **Fase F:** capa CSS propia bajo `.agentes-v1`, sin selectores globales sueltos ni imports de otras apps. Las clases Tailwind de las vistas siguen encapsuladas por componente. |
| C7 | `lazy()` en `src/router/AppRouter.jsx` | ✅ | `AppRouter.jsx` L67: `lazy(() => import('@/pages/5-qaway-hub/2-Agentes/AgentesHubPage'))`. |
| C8 | Sin dependencias visuales cruzadas (CSS de la web pública u otra app) | ✅ | 0 imports de CSS de otras apps o de la web pública. |
| C9 | Alertar desviaciones en vez de decir “todo bien” | ✅ | Este documento es la alerta formal. |

### D. Datos, guardado, Supabase y RLS

| # | Requisito | Estado | Evidencia / brecha |
|---|---|---|---|
| D1 | Patrón único `useModoSync` + `SaveHistoryToolbar`; en modo manual nada sube hasta Guardar; Undo/Redo real | ❌ | No existen `useModoSync`, `SaveHistoryToolbar` ni Undo/Redo. «Guardar Cambios» ejecuta `handleSaveAll` y sube directo. |
| D2 | `localStorage` solo para preferencias visuales, nunca fuente de verdad de negocio | ❌ | `AgentesHubPage.tsx` L39/L79 persiste el objeto completo `workspaces` (marcas, prompts, ejemplos, settings) en `localStorage` como fuente de verdad local. |
| D3 | Una sola resolución de sesión en el shell; consultas independientes con `Promise.all`/in-flight | ⚠️ | La sesión se resuelve fuera, en `HubAccessGuard`/router; la app no llama `getSession`/`getUser`. Hay `Promise.all` en `contextEngine.ts`, pero no hay capa `src/services/` con dedup in-flight. |
| D4 | Tablas con prefijo único de app (`ag_<entidad>`, catálogos `ag_<entidad>_c`) | ❌ | Se usan tablas genéricas compartidas: `tenants.ai_settings`, `knowledge_base`, `golden_examples`, `correction_logs`, `training_sessions`, `conversations`, `messages`, `message_embeddings`, `ai_suggestions`. No hay prefijo `ag_`. |
| D5 | `empresa_id uuid NOT NULL REFERENCES tenants(id)` en toda tabla de negocio | ❌ | Las tablas usan `tenant_id`, no `empresa_id`. Funcionalmente aísla, pero no sigue la nomenclatura del estándar. |
| D6 | `created_at`/`updated_at` con trigger `BEFORE UPDATE` + `created_by`/`updated_by` + `is_deleted` | ❌ | Parcial: `knowledge_base` y `golden_examples` tienen `created_at`/`updated_at`; `ai_suggestions`, `correction_logs`, `messages`, `message_embeddings` solo `created_at`; `training_sessions`/`conversations` usan fechas de dominio. No hay `created_by`/`updated_by` ni `is_deleted` (solo `tenants.deleted_at`). |
| D7 | Catálogos `_c` con `activo`, `codigo`, `orden`; escritura solo plataforma/`service_role` | ❌ | No existen tablas catálogo con sufijo `_c` para esta app. |
| D8 | Índices sobre `empresa_id`/FKs y `UNIQUE` parciales con soft-delete/nulos | ⚠️ | Sí hay índices por `tenant_id` y parciales (`idx_tenant_app_active` por `status='active'`; `idx_tenants_status` por `deleted_at IS NULL`). Faltan los `UNIQUE` parciales que exige el estándar para el resto de entidades. |
| D9 | RLS obligatorio con políticas separadas `TO authenticated` | ⚠️ | RLS activo en las 11 tablas. **Fase C (03-dic-2026):** las 6 políticas de `ai_suggestions`, `tenant_app_subscriptions` y `tenant_memberships` pasaron de `{public}` a `TO authenticated`. Aún quedan políticas `{public}`/`anon` en otras tablas del proyecto (p. ej. `tenants_public_read_active`) fuera del alcance de esta fase. |
| D10 | `anon` con CERO `GRANT` y CERO políticas | ⚠️ | **Fase C (03-dic-2026):** revocados grants de `anon` en `ai_suggestions`, `tenant_app_subscriptions` y `tenant_memberships` (migración `20261203120000_revoke_anon_core_tenant_tables.sql`). Sigue habiendo grants DML de `anon` en `tenants` (sin `SELECT`) y otras tablas fuera de alcance; no es “cero acceso” global. |
| D11 | Prohibido `USING (true)` / `WITH CHECK (true)` en tablas operativas | ✅ | Las políticas revisadas usan `is_admin()`, `is_tenant_admin()` o `tenant_id = get_auth_tenant_id()`; no hay `true` abierto. |

### E. Validaciones, documentación y saneamiento

| # | Requisito | Estado | Evidencia / brecha |
|---|---|---|---|
| E1 | Esquemas por módulo antes de persistir y cobertura del 100% (no “módulos principales”) | ✅ | **Fase E:** 10 esquemas + `MODULE_VALIDATORS`, validación conectada a `handleSaveAll` y candado de cobertura. |
| E2 | Una sola carpeta `docs/` con `N-Nombre/` y los 3 archivos ordenados | ✅ | `docs/0-INDICE-Y-BITACORA.md`, `1-Arquitectura_inicial/{1-Diagnostico,2-Plan_de_accion,3-Cambios_y_validacion}.md`, `evidencias/` y `2-Historicos/`. No hay `doc/` ni `doc2/`. |
| E3 | Imágenes de referencia visual se conservan, no se importan desde `src/` ni van a `public/`/`dist` | ✅ | 0 carpetas de imágenes y 0 imports de imágenes dentro de la app; `dist` sin `.md`. No había imágenes que conservar. |
| E4 | SQL gobernado: borrador en `docs/`, migración solo tras ejecutar y validar | ❌ | No existe `supabase/migrations/` dentro de la app ni SQL versionado propio; el esquema vive en el repo global y en `docs/2-Historicos/SUPABASE_MIGRATION.md`. |
| E5 | Skills solo en el home (`C:\Users\csand\.agents\skills\`), nunca en el repo | ✅ | 0 carpetas `skills` dentro del repositorio (fuera de `node_modules`/`docs`/`dist`). |
| E6 | Eliminar archivos/carpetas residuales, consultando dudas | ✅ | La raíz solo tiene `AgentesHubPage.tsx` y `AGENTS.md`; los documentos antiguos se conservaron en `docs/2-Historicos/`. Nada dudoso se borró. |
| E7 | Barrido final de secretos (0 claves/tokens/`service_role` en código o `dist`) | ✅ | 0 secretos en código `.ts/.tsx/.js/.jsx` y 0 tokens en docs. **Fase B (03-dic-2026):** se eliminó `DEFAULT_VERIFY_TOKEN` y se redactó el valor histórico. El token vive en Supabase Edge Function secrets (`WHATSAPP_VERIFY_TOKEN`); la UI lo guarda por workspace y arranca vacío. **Pendiente externo:** rotar el valor en Meta/Supabase Secrets. |
| E8 | `docs/` en `.gitignore`, `dist` sin `.md` y sin rutas absolutas | ✅ | `.gitignore` L24 ignora `docs/`; `dist` sin `.md` y 0 archivos con `C:/Users`/`C:\Users`. Nota: los docs de esta app se forzaron a git por la instrucción de “commit total”. |

## 3. Brecha estructural (la más importante)

```text
Estructura actual                 Estructura que exige el manual
---------------------             --------------------------------
2-Agentes/                        2-Agentes/
├── AgentesHubPage.tsx            ├── AGENTS.md
├── AGENTS.md                     ├── AgentesHubPage.tsx
├── components/ (10 studios)      ├── docs/
├── services/                     ├── supabase/migrations/
├── data/                         └── src/
├── types/                            ├── App.tsx
└── 1-agente… 5-agente…               ├── config/{routes,navigation}.ts
                                      ├── validations/
                                      ├── shared/{styles,shell,table-engine}
                                      ├── services/
                                      ├── components/
                                      ├── modules/<modulo>/<Modulo>View.tsx + views/
                                      └── tests/moduleCoverage.test.ts
```

Migrar esto **no es un cambio cosmético**: toca imports, ruteo, guardado, tests y el shell visual. Por eso **no se ejecutó** sin aprobación.

> **Avance fase D (03-dic-2026):** ya existen `config/routes.ts` y `config/navigation.ts` dentro de `2-Agentes/` (config local del módulo, no un `src/` global para no pisar otras apps del Hub). Los 10 módulos ya tienen slug propio en `/hub/agentes/<slug>`.

## 4. Hallazgos de base de datos (solo lectura)

- RLS activo en: `tenants`, `knowledge_base`, `golden_examples`, `correction_logs`, `training_sessions`, `conversations`, `messages`, `message_embeddings`, `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships`.
- Políticas de negocio basadas en `is_admin()`, `is_tenant_admin()` y `get_auth_tenant_id()`; sin `USING (true)`.
- `tenants_public_read_active` permite `SELECT` a `anon` solo de tenants activos (lectura pública intencional).
- Grants de `anon` que el estándar prohíbe: `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships`.
- Nomenclatura: `tenant_id` en vez de `empresa_id`; sin prefijo `ag_`; sin catálogos `_c`; sin `created_by`/`updated_by`/`is_deleted` globales.
- Índices: existen parciales (`idx_tenant_app_active`, `idx_tenants_status`) e índices por `tenant_id`; faltan `UNIQUE` parciales en las demás entidades.

**No se modificó ninguna tabla ni política.**

## 5. Plan progresivo propuesto (requiere aprobación)

| Fase | Acción | Riesgo | Aprobación |
|---|---|---|---|
| A | Documentación y checklist (este documento), leyenda del sidebar y rutas de `AGENTS.md` corregidas. | Bajo | ✅ Hecho |
| B | Rotar/mover el Verify Token de `AGENTS.md` a variable de entorno; revisar si el repositorio debe conservarlo. | Bajo | ✅ Hecho (03-dic-2026); falta rotación externa en Meta/Supabase. |
| C | Revocar grants de `anon` en `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships` y endurecer políticas a `TO authenticated` mediante migración. | Medio (BD) | ✅ Hecho (03-dic-2026) |
| D | Dar URL propia a cada módulo (`/hub/agentes/<modulo>`) con `config/routes.ts` y `config/navigation.ts`, manteniendo el tab activo como respaldo. | Medio | ✅ Hecho (03-dic-2026). |
| E | Migrar los 10 componentes a `src/modules/<modulo>/<Modulo>View.tsx` + `views/`, crear `shared/`, `validations/` y `moduleCoverage.test.ts`. | Alto | ✅ Hecho (04-dic-2026), estructura module-local |
| F | Unificar shell (`WorkspaceShell`), `ModuleHeader`, footer con contador/`Ver Detalle`, tipografía y tokens con `13-Gestor_Proyectos`. | Alto (visual) | ✅ Hecho (04-dic-2026) a nivel de shell; pendiente normalizar tipografía interna |
| G | Introducir `useModoSync` + `SaveHistoryToolbar` + Undo/Redo y sacar el estado de negocio de `localStorage`. | Alto (datos) | ⏳ Requiere aprobación |
| H | Renombrar tablas a prefijo propio y columnas estándar (`empresa_id`, `created_by`, `is_deleted`, catálogos `_c`, `UNIQUE` parciales). | Muy alto (BD) | ⏳ Requiere aprobación y ventana de migración |

## 6. Lo que se hizo en esta revisión (sin tocar el manual)

- Releído el manual completo y **esta vez con las exigencias añadidas**: `WorkspaceShell`, `ModuleHeader` + footer con contador, `ViewSwitcher`, `useModoSync`/Undo-Redo, `localStorage` solo visual, SQL gobernado, imágenes de referencia y skills.
- Añadida la leyenda oficial en el sidebar: `Sistema creado por Qaway Lab · Derechos reservados`.
- Corregidas las rutas de referencia de `AGENTS.md` (los históricos ahora viven en `docs/2-Historicos/`).
- Registrada esta auditoría y su evidencia; actualizados el índice y `3-Cambios_y_validacion.md`.
- **Fase B:** Verify Token eliminado del código y de la documentación; la UI arranca vacía y el valor vive en `WHATSAPP_VERIFY_TOKEN` (Supabase Edge Function secrets).
- **Fase D:** slugs canónicos por módulo, helpers en `config/routes.ts`/`config/navigation.ts`, deep links y rutas `/hub/agentes/:module` en `AppRouter.jsx`.
- **Fase C:** migración aplicada para revocar grants de `anon` y limitar 6 políticas a `authenticated`.
- **Fase E:** 10 módulos migrados a `modules/<slug>/<Modulo>View.tsx` + `views/`, con `validations/` y candado de cobertura.
- **Fase F:** `WorkspaceShell`, `ModuleHeader`, footer con contador dinámico y drawer `Ver Detalle`; CSS scoped `.agentes-v1` con tokens propios.
- **No** se creó un `src/` paralelo (estructura module-local), **no** se editó `docs/13-Estandar_creacion_apps_hub/`.

## 7. Conclusión honesta

`2-Agentes` está **operativa, asegurada a nivel de sesión, con URL propia por módulo, estructura modular, validaciones, candado de cobertura y shell único con header/footer funcional**. Todavía **no está lista para declararse “estandarizada”**: le faltan `useModoSync`/Undo-Redo con negocio fuera de `localStorage`, la normalización tipográfica interna de las vistas y la unificación de tablas. Es un proyecto de migración por fases, no un ajuste de una tarde.
