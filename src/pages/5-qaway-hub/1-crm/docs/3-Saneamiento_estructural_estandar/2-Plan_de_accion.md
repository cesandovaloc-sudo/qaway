# 2. Plan de acción — Saneamiento estructural del CRM

**Fecha:** 2026-12-02  
**Alcance:** App CRM.  
**Estado:** Plan propuesto, **pendiente de aprobación** ("aplica") antes de editar código.  
**Principio:** soluciones estructurales, no parches; nunca destruir diseño; CSS aislado por app; `lazy()` obligatorio.

---

## 1. Objetivo

Alinear `src/pages/5-qaway-hub/1-qawayLab-CRM/` con la estructura obligatoria del estándar (`docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` §1), de modo que "cada cosa viva en su lugar" (config, validations, shared, services, modules, tests, App shell, AGENTS.md), eliminando imports cruzados a GP/blog-editor y la tipografía mezclada (Oswald).

## 2. Estrategia: saneamiento por fases (no big-bang)

Dado el tamaño del CRM (10 vistas + contexto + adapter + 900+ líneas en `CRMPage.jsx`), se ejecuta en fases independientes y verificables. Cada fase termina con `npm run typecheck` + grep. No se regenera `dist`.

### Fase 0 — Preparación (sin mover código)
- Crear `AGENTS.md` del módulo (alcance, reglas, candado de cobertura).
- Crear esqueleto `src/` con carpetas vacías + `README` mínimo en cada (o `.gitkeep`).
- Registrar la iniciativa en ambos índices (hecho en este documento).

### Fase 1 — Config y Services (frontera)
- Crear `src/config/routes.ts` y `src/config/navigation.ts` con `ALL_TABS`, `ROLE_TABS`, `ROLE_PROFILES`, `MODULE_LABELS`, `buildElementDetailUrl`, `resolveModuleFromPath` movidos desde `CRMPage.jsx` (sin hardcodear URLs en vistas).
- Crear `src/services/` con:
  - `supabaseClient.ts` (wrapper local, deja de importar desde blog-editor).
  - `crmAdapter.ts` (migrar `adapters/crmAdapter.js` → `from('crm_campaigns')` etc., tipado).
  - Re-exportar `@/services/agents` para consumo del agente compartido (cuando se integre).
- Eliminar imports cruzados a GP (`AppSwitcherDropdown`) y blog-editor (`getSupabaseClient`): o bien replicar el componente en `src/components/` del CRM, o consumirlo vía un shared del Hub (decisión en Fase 1).

### Fase 2 — Shell (`src/App.tsx`)
- Extraer de `CRMPage.jsx` el shell (Sidebar + Topbar + theme + auth profile + tenant selector + ErrorBoundary) a `src/App.tsx`.
- `CRMPage.jsx` queda como entrada lazy que monta `<CRMProvider><App /></CRMProvider>` (o mover el provider a `src/`).
- `context/CRMContext.jsx` → `src/shared/` o `src/modules/<modulo>/` según ownership (estado global del tenant → `shared/`).

### Fase 3 — Módulos (`src/modules/`)
- Mover cada vista de `components/*View.jsx` a `src/modules/<modulo>/<Modulo>View.tsx`:
  - dashboard, leads, kanban, clientes, automatizaciones, tareas, whatsapp (mensajes), campaigns (reportes), configuracion.
- Cada módulo: `<Modulo>View.tsx` + `<modulo>.css` (solo si aplica, bajo prefijo raíz) + `views/` para subvistas.
- Eliminar `components/` plano tras migración (o dejar solo globales del shell en `src/components/`).

### Fase 4 — Validaciones y tests (candado 100%)
- Crear `src/validations/<modulo>.schema.ts` por módulo y registrar en `src/validations/index.ts` (`MODULE_VALIDATORS`).
- Crear `src/tests/moduleCoverage.test.ts` que lee `src/modules/` desde disco y falla si falta registro.
- Tipar `types.js` (JSDoc → TS o `.ts`) y mover a `src/validations/` o `src/types/`.

### Fase 5 — CSS scoped y tipografía
- Crear `src/shared/styles/` con tokens unificados bajo prefijo raíz `.crm-v1` (o el que se defina).
- Eliminar `displayFont = Oswald` mezclado: unificar familia tipográfica con el resto del Hub (tomar GP/Inventario como referencia).
- Reemplazar imports cruzados de estilo (ninguno hoy, pero verificar).

### Fase 6 — Limpieza y cierre
- Eliminar carpetas legacy vacías (`adapters/`, `components/`, `context/`, `types.js`) tras migración.
- `npm run typecheck` + grep de imports cruzados + grep de Oswald suelto.
- Actualizar `3-Cambios_y_validacion.md` y el índice.

## 3. Reglas que se respetan durante la ejecución

1. **No se destruye diseño:** el refactor mueve código, no reescribe UI. Visualmente idéntico al final de cada fase.
2. **CSS aislado por app:** toda clase nueva bajo `.crm-v1`; sin selectores globales.
3. **`lazy()` obligatorio:** `CRMPage` sigue siendo la entrada lazy en `AppRouter.jsx`; los módulos internos se cargan según el router del CRM.
4. **Frontera:** ninguna vista importa de `../../../../../` ni de otra app; todo entra por `src/services/`.
5. **Una sola resolución de sesión** por flujo; consultas con `Promise.all`/in-flight.
6. **Primero documenta:** cada fase actualiza este doc antes de la siguiente.
7. **Sin `build`/`dist`:** solo `typecheck` + grep.

## 4. Riesgos y decisiones pendientes

- **R1 — Tamaño:** 10 vistas + 900 líneas de shell. Se mitiga por fases; cada fase debe pasar typecheck antes de la siguiente.
- **R2 — Imports cruzados (GP AppSwitcherDropdown, blog-editor supabase):** decidir si se replica el componente en el CRM o se expone vía shared del Hub. Recomendación: replicar localmente en `src/components/` para no acoplar apps.
- **R3 — Tipografía (Oswald):** decidir la familia canónica del CRM antes de Fase 5. Recomendación: adoptar la del Hub (sin Oswald) para unificar.
- **R4 — `supabase/migrations/` en el módulo:** el estándar pide la carpeta en el módulo, pero las migraciones CRM viven en la raíz. Recomendación: mantenerlas en la raíz (BD compartida) y dejar `supabase/` en el módulo vacío o con un README que apunte a la raíz. Decidir.
- **R5 — Alcance de validaciones:** convertir `types.js` (JSDoc) a TS implica tipado estricto; puede revelar errores. Hacerlo en Fase 4 con margen.

## 5. No ejecutar aún

Este documento es plan. Requiere "aplica" del dueño (y decisión sobre R2/R3/R4) antes de Fase 0. Sin "aplica", no se toca código.