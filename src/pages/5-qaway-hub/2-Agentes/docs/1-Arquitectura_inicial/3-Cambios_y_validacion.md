# 3. Cambios y validación — `2-Agentes`

**Fecha:** 02-dic-2026 · **Actualizado:** 03-dic-2026

---

## 1. Estado del plan

| Paso | Estado |
|---|---|
| 1. Ruta única `/hub/agentes` | ✅ Hecho |
| 2. Tarjeta curada en `routesRegistry.js` | ✅ Hecho |
| 3. Ruta falsa `/agentesia` fuera del registry | ✅ Hecho |
| 4. Guard vs. demo | ✅ Hecho — `HubAccessGuard` aplicado (requiere sesión) |
| 5. Destino de `agentConfig.ts` / `tools.ts` | ✅ Decidido: se quedan donde están, como deuda |
| 6. Revisión de `_privado` | 🔎 Revisado, sin cambios destructivos |
| 7. Renombrado/numeración final | ⏳ Fuera de esta pasada (reorden del Hub) |

**Decisión del usuario (03-dic-2026):** avanzar con el plan y **commit total** al terminar. Reglas: no pisar trabajo de otros agentes, no usar comandos destructivos y no tocar commits anteriores.

## 2. Cambio previo conservado — import de `User`

Archivo: `src/pages/5-qaway-hub/2-Agentes/AgentesHubPage.tsx`

```diff
   CheckCircle2,
-  BarChart2
+  BarChart2,
+  User
 } from 'lucide-react'
```

Motivo: `icon: User` en la pestaña «Entrenamiento en Vivo» sin import → `ReferenceError: User is not defined`. Este fix ya estaba incluido por otro agente en el commit `4b2c5ab8`; no se revierte.

## 3. Pasos 1-3 aplicados

### Paso 1 — Ruta única en `AppRouter.jsx`

Se eliminó la `<Route path="hub/agentes">` duplicada. Queda solo la forma canónica con slash inicial:

```diff
-        <Route
-          path="hub/agentes"
-          element={renderRoute('hub', <AgentesHubPage />)}
-        />
         <Route
           path="/hub/agentes"
           element={renderRoute('hub', <AgentesHubPage />)}
         />
```

React Router ya resolvía con la primera coincidencia; el cambio no altera el comportamiento visible y deja una sola fuente de verdad.

### Paso 2 — Tarjeta curada en `routesRegistry.js`

Se añadió la entrada manual en el grupo `Qaway Hub`, junto al CRM:

```js
{
  title: 'Agentes de IA Responsable',
  path: '/hub/agentes',
  description: 'Configuración, entrenamiento, simulación y despliegue de agentes de IA consultivos conforme a la Ley 31814 y Google PAIR.',
  tag: 'Agentes IA',
},
```

Y se excluyó la carpeta de la app del escáner automático para evitar duplicados `Auto-detectado`:

```js
'!/src/pages/5-qaway-hub/2-Agentes/**',
```

### Paso 3 — Ruta falsa `/agentesia` fuera del registry

El escáner generaba `/sistemas-digitales/agentes-ia/agentesia` porque el archivo `AgentesIAPage.jsx` vive dentro de la carpeta de la portada pública. Se excluyó ese archivo:

```js
'!/src/pages/3-sistemas-digitales/5-agentes-ia/AgentesIAPage.jsx',
```

La portada pública real `/sistemas-digitales/agentes-ia` se conserva.

## 4. Validación real ejecutada (03-dic-2026)

| Comprobación | Resultado |
|---|---|
| `http://localhost:4100/hub/agentes` | HTTP 200, h1 `Agentes Studio`, 0 errores JS propios. |
| `http://localhost:4100/sistemas-digitales/agentes-ia` | HTTP 200, h1 `Asistentes inteligentes para tu equipo.` |
| `http://localhost:4100/sistemas-digitales/agentes-ia/agentesia` | Ya no está en el registry; la URL cae en la pantalla SPA 404 genérica («Ups, un enlace fuera del workflow»). |
| `http://localhost:4100/hub` | HTTP 200, h1 `Qaway Hub.` |
| `http://localhost:4100/hub/agentes` sin sesión | Redirige a `/login?redirect=%2Fhub%2Fagentes`, 0 errores JS. |
| Registry | 17 grupos, 260 rutas planas, 143 auto-detectadas. Coincidencias de «agente»: solo `/hub/agentes` y `/sistemas-digitales/agentes-ia`. Sin `/agentesia`. |
| 10 pestañas de la app | Clicables, sin crash. |
| Errores JS propios | 0. Única señal: HTTP 401 de `/rest/v1/tenants` sin sesión. |
| Móvil 375 × 812 | `scrollWidth === clientWidth`, sin overflow. |
| `npx vitest run src/tests/agents` | 3 archivos, 23/23 passed. |

Evidencia completa: `docs/1-Arquitectura_inicial/evidencias/2-rutas-1-3.txt`.

### Paso 4 — `HubAccessGuard` aplicado

`/hub/agentes` ya no es pública. Se envolvió la ruta con `HubAccessGuard` y se añadió su regla en `src/router/HubAccessGuard.jsx`:

```js
// Agentes de IA Responsable: exige sesión válida. Todavía no existe su fila
// en app_catalog, así que no se puede validar suscripción 'pro' aquí.
if (path === '/hub/agentes' || path.startsWith('/hub/agentes/')) {
  return { type: 'session', moduleKey: 'agentes' }
}
```

Comportamiento real comprobado: sin sesión, `http://localhost:4100/hub/agentes` redirige a `/login?redirect=%2Fhub%2Fagentes` (0 errores JS). Con sesión válida (incluido el dueño/platform admin) la app abre normal.

**Deuda registrada:** la tarjeta dice `access: 'pro'`, pero `app_catalog` todavía no tiene una fila con slug `agentes`. Por eso el guard exige sesión pero no valida suscripción. Cuando exista esa fila, cambiar la regla a `type: 'app', appSlug: 'agentes'`.

### Paso 5 — `agentConfig.ts` / `tools.ts`

**Decisión del usuario:** dejarlos donde están. No se movieron ni borraron. No tienen consumidor de runtime y `tools.ts` importa `@/config/supabase`; quedan como deuda documentada en `1-agente-supabase/`.

## 5. Paso 6 — Revisión de `_privado` (solo lectura)

| Sub-agente | Contenido real | En git |
|---|---|---|
| `1-agente-supabase/_privado` | `.gitignore`, `creacion_app_implementacion.md` (41.4 KB), `README.md` (1.2 KB) | Solo `.gitignore` |
| `2-agente-consultor-ventas/_privado` | `.gitignore` | Solo `.gitignore` |
| `3-agente-agendamiento-citas/_privado` | `.gitignore` | Solo `.gitignore` |
| `4-agente-soporte-triaje/_privado` | `.gitignore` | Solo `.gitignore` |
| `5-agente-supervisor-auditor/_privado` | `.gitignore` | Solo `.gitignore` |

No se movió, borró ni versionó ningún archivo privado. Queda como deuda: esos documentos viven fuera del control de versiones por diseño del `.gitignore`.

## 6. Deuda que queda abierta

| # | Deuda | Siguiente acción |
|---|---|---|
| 1 | `app_catalog` no tiene la app `agentes`; el guard solo valida sesión, no suscripción `pro`. | Crear la fila y cambiar la regla a `type: 'app'` cuando el producto se comercialice. |
| 2 | `agentConfig.ts` / `tools.ts` no tienen consumidor de runtime. | Decidir si se archivan o se conectan; por ahora se quedan. |
| 3 | Los documentos de `_privado` viven fuera de git por diseño del `.gitignore`. | Revisar si alguno debe versionarse con excepción explícita. |
| 4 | Renombrado/numeración de carpetas (`1-agente-…` a `5-agente-…`). | Se hará en el reorden final de todo el Hub. |

## 7. Auditoría contra el estándar del Hub (03-dic-2026)

Se releyó completo `docs/13-Estandar_creacion_apps_hub/` (solo lectura) y se contrastó la app punto por punto. Resultado completo en `4-Auditoria_estandar_hub.md`; evidencia cruda en `evidencias/3-auditoria-estandar.txt`.

### 7.1 Hallazgos principales

| Bloque | Hallazgo |
|---|---|
| Estructura | No existe `src/` (`App.tsx`, `config/`, `validations/`, `shared/`, `modules/`, `tests/`). Los 10 módulos son componentes planos en `components/`. |
| Rutas | **Fase D aplicada:** los 10 módulos tienen slug propio en `/hub/agentes/<slug>` (`config/routes.ts` + `config/navigation.ts`), con deep link, recarga y botón Atrás. Pendiente `ViewSwitcher`/`viewMode`. |
| Visual | Shell propio índigo (no `WorkspaceShell`), sin `ModuleHeader` ni `<footer className="footer">` con contador `Mostrando X–Y de Z` ni acción `Ver Detalle`. Leyenda institucional ya presente al pie del sidebar. |
| Guardado | No hay `useModoSync`, `SaveHistoryToolbar` ni Undo/Redo. `localStorage` guarda el objeto completo `workspaces` (negocio), no solo preferencias visuales. |
| BD | `tenant_id` en vez de `empresa_id`; sin prefijo `ag_`, sin catálogos `_c`, sin `created_by`/`is_deleted`. Índices parciales existen, pero falta la malla completa de `UNIQUE` parciales. **Fase C:** grants `anon` revocados y políticas limitadas a `authenticated` en `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships`. |
| Seguridad | **Fase B aplicada:** 0 secretos en código y 0 tokens en docs. El valor real vive en Supabase Edge Function secrets (`WHATSAPP_VERIFY_TOKEN`); la UI lo guarda por workspace y arranca vacío si no existe. Pendiente externo: rotar el valor en Meta/Supabase. |
| Limpieza | Raíz solo con `AgentesHubPage.tsx` y `AGENTS.md`; históricos en `docs/2-Historicos/`; 0 imágenes importadas; 0 skills en el repo; `dist` sin `.md` ni rutas absolutas. |

### 7.2 Ajustes aplicados en esta revisión

- Leyenda `Sistema creado por Qaway Lab · Derechos reservados` en el pie del sidebar.
- `AGENTS.md`: referencias históricas corregidas a `docs/2-Historicos/`.
- Documentación: auditoría, evidencia, índice/bitácora y este archivo actualizados.
- **Fase B:** eliminado `DEFAULT_VERIFY_TOKEN` de `AgentDeploymentStudio.tsx`; el token se lee de `aiSettings.waba_verify_token`, arranca vacío y se puede pegar/generar/copiar desde la UI. Secreto del servidor: `WHATSAPP_VERIFY_TOKEN`.
- **Fase D:** creados `config/routes.ts` y `config/navigation.ts`; `AgentesHubPage.tsx` deriva el módulo de `useParams`, navega con `useNavigate` y canoniza base/slug inválido. Rutas nuevas `/hub/agentes/:module` en `AppRouter.jsx`.
- **Tests:** `src/tests/agents/navigation.test.ts` cubre un slug único por módulo, roundtrip slug↔módulo y resolución por pathname.

**No** se reestructuró la app a `src/modules/`, **no** se tocó la BD y **no** se editó `docs/13-Estandar_creacion_apps_hub/`.

### 7.3 Estado de fases B-H

| Fase | Acción |
|---|---|
| B | ✅ Hecha (03-dic-2026): token fuera del repo. Pendiente externo: rotarlo en Meta/Supabase Secrets. |
| C | ✅ Hecha (03-dic-2026): grants `anon` revocados y políticas `TO authenticated` en 3 tablas sensibles. |
| D | ✅ Hecha (03-dic-2026): URL propia por módulo con `config/routes.ts` y `navigation.ts`. |
| E | ✅ Hecha (04-dic-2026): `modules/`, `views/`, `validations/` y candado de cobertura (estructura module-local). |
| F | ✅ Hecha (04-dic-2026): `WorkspaceShell`, `ModuleHeader`, footer con contador y `Ver Detalle`; tokens CSS scoped. |
| G | ✅ Hecha (04-dic-2026): `useModoSync`, `useWorkspaceHistory` (Undo/Redo), `SaveHistoryToolbar` y retiro de `localStorage` de negocio. |
| H | **[EJECUTADO Y VALIDADO] 2026-12-04:** `ag_roles_c`, `ag_tonos_c`, `ag_agentes` creadas en Supabase (`supabase/migrations/20261204124200_agentes_fase_h.sql`) con `empresa_id`, RLS `TO authenticated`, cero acceso `anon`, y `AgentesHubPage.tsx` conectado para leer/guardar en `ag_agentes` + `tenants.ai_settings` en paralelo. |

### 7.4 Validación de fases B y D (03-dic-2026)

| Comprobación | Resultado |
|---|---|
| `npx tsc -b` | ✅ 0 errores |
| `npx vitest run src/tests/agents` | ✅ 4 archivos, 29/29 tests |
| Deep link `/hub/agentes/<slug>` (10 módulos) | ✅ Los 10 renderizan y conservan su URL |
| `/hub/agentes` sin slug | ✅ Canoniza a `/hub/agentes/entrenamiento` |
| Slug inexistente | ✅ Canoniza a `/hub/agentes/entrenamiento` |
| Recarga de `/hub/agentes/voz` | ✅ Mantiene URL y módulo activo |
| Atrás tras navegar por el menú | ✅ Vuelve al módulo anterior |
| UI del Verify Token | ✅ Arranca vacía, copia deshabilitada y aviso de `WHATSAPP_VERIFY_TOKEN` |
| Consola del navegador | ✅ 0 errores |
| Móvil 375×812 | ✅ Sin overflow horizontal |

Evidencia completa: `docs/1-Arquitectura_inicial/evidencias/4-validacion-fase-b-d.txt`.

### 7.5 Fase C — Seguridad grants/RLS (03-dic-2026)

| Comprobación | Resultado |
|---|---|
| Grants `anon` en `ai_suggestions`, `tenant_app_subscriptions`, `tenant_memberships` | ✅ Revocados (`anon_select/anon_insert=false`) |
| Grants `authenticated` | ✅ `SELECT/INSERT/UPDATE/DELETE` conservados |
| Políticas RLS (6) | ✅ Todas con `roles={authenticated}` (antes `{public}`) |
| Migración aplicada | ✅ `20261203120000_revoke_anon_core_tenant_tables.sql` |
| Advisors security | ✅ Sin hallazgos nuevos sobre estas tablas; persisten hallazgos globales preexistentes |

Evidencia: `docs/1-Arquitectura_inicial/evidencias/5-validacion-fase-c.txt`.

### 7.6 Fase E — Estructura modular, validaciones y cobertura (04-dic-2026)

| Comprobación | Resultado |
|---|---|
| `modules/<slug>/<Modulo>View.tsx` para los 10 módulos | ✅ Creados con `viewMode` preparado |
| `modules/<slug>/views/` obligatoria | ✅ 10/10 con al menos una vista |
| Componentes planos en `components/` | ✅ Eliminados (carpeta retirada) |
| `validations/<modulo>.schema.ts` + `MODULE_VALIDATORS` | ✅ 10/10 registrados |
| Validación conectada al guardado | ✅ `handleSaveAll` bloquea si `validateWorkspace()` falla |
| Candado `tests/moduleCoverage.test.ts` | ✅ 5 tests: validador, menú, carpeta/views, ausencia de componentes planos y shell compartido |
| Suite Agentes + cobertura | ✅ 5 archivos, 34/34 tests |
| 10 deep links autenticados | ✅ URL conservada, 0 overflow, consola 0 errores |

**Desviación documentada:** la app mantiene su estructura *module-local* (`2-Agentes/modules`, `validations`, `tests`) en lugar de crear un `src/` propio, para no duplicar `src/` ni tocar la configuración global del repo. El entry point sigue siendo `AgentesHubPage.tsx`.

Evidencia: `docs/1-Arquitectura_inicial/evidencias/6-validacion-fase-e.txt`.

### 7.7 Fase F — Shell único, ModuleHeader y footer funcional (04-dic-2026)

| Comprobación | Resultado |
|---|---|
| `shared/shell/WorkspaceShell.tsx` envolviendo los 10 módulos | ✅ Misma cápsula, padding y ancho útil |
| `ModuleHeader` uniforme en el 100% de módulos | ✅ Título, descripción, icono, badge y acción por módulo |
| Footer funcional con contador `Mostrando X–Y de Z` | ✅ Dinámico desde el workspace activo, singular/plural correcto |
| Acción `Ver Detalle` | ✅ Abre/cierra drawer con ficha del módulo; cierra con Escape y clic fuera |
| Tokens y CSS scoped | ✅ `shared/styles/agentes-workspace.css` bajo `.agentes-v1`, sin selectores globales |
| Suite Agentes + cobertura + métricas | ✅ 6 archivos, 39/39 tests |
| 10 deep links autenticados (1280×900) | ✅ Header/footer correctos, 0 overflow, consola 0 errores |
| Móvil 375×812 | ✅ 10/10 sin overflow; footer y drawer usables |

**Pendiente dentro de F (declarado, no oculto):** la tipografía interna de las vistas de negocio sigue usando utilidades Tailwind con tamaños puntuales; la capa de tokens ya existe para el shell y la normalización tipográfica completa corresponde al barrido visual fino.

Evidencia: `docs/1-Arquitectura_inicial/evidencias/7-validacion-fase-f.txt`.

### 7.8 Fase G — `useModoSync`, Undo/Redo y retiro de `localStorage` de negocio (04-dic-2026)

| Comprobación | Resultado |
|---|---|
| `shared/shell/useModoSync.ts` (`manual` / `auto`, preferencia UI en `qaway_agentes_sync_mode_v1`) | ✅ Implementado |
| `shared/shell/useWorkspaceHistory.ts` (límite 100, `isDirty` por snapshot, `markSaved`) | ✅ Implementado |
| `shared/shell/SaveHistoryToolbar.tsx` en `ModuleHeader` (`Undo`, `Redo`, `Manual/Auto`, `Guardar` con badge) | ✅ Implementado; botón duplicado de topbar retirado |
| Retiro de `localStorage` de negocio (`STORAGE_KEY_AGENTS`) | ✅ Eliminada lectura/escritura de workspaces; limpieza legacy en montaje |
| Atajos `Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z` (fuera de inputs) | ✅ Implementado en `AgentesHubPage.tsx` |
| `npm run typecheck` (`tsconfig.json` + `tsconfig.crm.json`) | ✅ 0 errores |
| `npx vitest run src/pages/5-qaway-hub/2-Agentes/tests src/tests/agents` | ✅ 7 archivos, 42/42 tests |

Evidencia: `docs/1-Arquitectura_inicial/evidencias/8-validacion-fase-g.txt`.

