# 1. Diagnóstico — Saneamiento estructural del CRM frente al estándar

**Fecha:** 2026-12-02  
**Alcance:** App CRM (`src/pages/5-qaway-hub/1-qawayLab-CRM/`).  
**Marco de referencia:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` (estructura obligatoria §1, nomenclatura §2, CSS §3, composición/frontera §4, datos §5, validaciones §6, docs §7).  
**Estado:** Diagnóstico completo. **No cumple** el estándar. Sin cambios ejecutados.

> Nota del agente: el usuario indicó explícitamente que el CRM NO cumple el estándar. Este diagnóstico confirma esa afirmación con evidencia en código. No se afirma conformidad donde no la hay.

---

## 1.1. Estructura de carpetas (§1 del estándar)

El estándar exige:

```text
<N>-<Nombre_App>/
├── AGENTS.md
├── <NombreApp>Page.jsx          (entrada lazy en AppRouter)
├── docs/
├── supabase/migrations/
└── src/
    ├── App.tsx                  (shell único)
    ├── config/                  (routes.ts, navigation.ts)
    ├── validations/             (index.ts + 1 esquema por módulo)
    ├── shared/                  (styles/, shell/, table-engine/)
    ├── services/                (clientes Supabase + adaptadores)
    ├── components/              (globales del shell)
    ├── modules/                 (1 carpeta por módulo de negocio)
    │   └── <modulo>/ (<Modulo>View.tsx, <modulo>.css, views/)
    └── tests/                   (unitarias + moduleCoverage.test.ts)
```

Estado real del CRM (`find src/pages/5-qaway-hub/1-qawayLab-CRM -type f`):

| Requerido por estándar | Existe en CRM | Observación |
|---|---|---|
| `AGENTS.md` | ❌ No | Falta reglas/alcance/candado propios del módulo. |
| `<App>Page.jsx` (entrada) | ✅ `CRMPage.jsx` | Existe y se importa con `lazy()` en `AppRouter.jsx` (cumple §3.4). |
| `docs/` | ✅ | Bien organizada (correlativa). |
| `supabase/migrations/` | ❌ No | Las migraciones CRM viven en la raíz `supabase/migrations/` (ej. `20261202120000_...`). Aceptable si se considera BD compartida, pero el estándar pide la carpeta en el módulo. |
| `src/` | ❌ No | Todo el código vive plano bajo la raíz del módulo. |
| `src/App.tsx` (shell) | ❌ No | El shell (Sidebar + Topbar) está incrustado en `CRMPage.jsx` (`CRMContent`). Monolítico. |
| `src/config/` (routes.ts, navigation.ts) | ❌ No | `ALL_TABS`, `ROLE_TABS`, `ROLE_PROFILES` y slugs hardcodeados dentro de `CRMPage.jsx`. |
| `src/validations/` | ❌ No | `types.js` (JSDoc typedefs) no es un esquema tipado registrado en `MODULE_VALIDATORS`. |
| `src/shared/` (styles/shell/table-engine) | ❌ No | No hay `shared/styles`, `shared/shell`, `shared/table-engine`. |
| `src/services/` | ❌ No | Supabase se consume vía `adapters/crmAdapter.js` y vía import directo a `blog-editor/services/supabaseClient`. No hay adaptador único en `src/services/`. |
| `src/components/` (globales del shell) | ⚠️ Parcial | Existe `components/` pero contiene vistas de negocio, no componentes globales del shell. |
| `src/modules/` | ❌ No | Las 10 vistas (`DashboardView`, `KanbanView`, …) viven planas en `components/`, sin carpeta por módulo ni `<Modulo>View.tsx` / `.css` / `views/`. |
| `src/tests/` + `moduleCoverage.test.ts` | ❌ No | Sin pruebas ni candado de cobertura 100%. |

## 1.2. Nomenclatura y rutas (§2)

- **Slugs hardcodeados en vistas:** `ALL_TABS` (dashboard, leads, kanban, clientes, automatizaciones, tareas, whatsapp, campaigns) y `ROLE_TABS` viven en `CRMPage.jsx`. No hay `src/config/routes.ts` ni `navigation.ts` con `buildElementDetailUrl` / `resolveModuleFromPath` / `MODULE_LABELS`.
- **Módulo vs. Vista:** las "vistas" (`*View.jsx`) son en realidad módulos de negocio enteros, no vistas internas. No hay separación módulo/views.

## 1.3. Aislamiento visual, unificación de diseño y CSS scoped (§3)

- **Sin CSS encapsulado bajo prefijo raíz:** el CRM no tiene ningún archivo `.css` propio (grep `\.css` vacío). Todo el estilo es Tailwind utility classes inline. No existe clase raíz `.crm-v1` ni `src/shared/styles/`.
- **Tipografías mezcladas:** se declara `displayFont = { fontFamily: "'Oswald', sans-serif" }` (Oswald) en `CRMPage.jsx`, mezclada con la fuente del sistema del resto. Esto es exactamente el caso que §3.2 prohíbe ("Oswald en una pantalla y fuente del sistema en el resto").
- **Dependencia visual/código cruzada (§3.5 / §4.2):** `CRMPage.jsx` importa `AppSwitcherDropdown` desde `../5-gestor-de-proyectos/components/...` (otra app del Hub) y `getSupabaseClient` desde `@/pages/5-qaway-hub/blog-editor/services/supabaseClient` (otra app). Esto viola la frontera: ninguna conexión hacia librerías compartidas entra por otro lado que no sea `src/services/`.
- **lazy() en AppRouter:** ✅ `CRMPage` se importa con `lazy()` (cumple §3.4). Mantener.

## 1.4. Composición, shared/ y capa superior (§4)

- **Duplicación de JSX / clonación de módulos:** las 10 vistas son componentes independientes sin extracción a `shared/`. Si una tabla/Kanban se reutiliza, no hay extracción. No se detectaron shims de re-exportación (bien), pero tampoco hay `shared/`.
- **Frontera violada:** imports directos a `../../../../../` (GP) y `blog-editor` en lugar de entrar por `src/services/`. Confirmado en `CRMPage.jsx` L15-16.

## 1.5. Datos, Supabase, guardado manual y Undo/Redo (§5)

- **Patrón `useModoSync` + `SaveHistoryToolbar`:** no se encontró uso en el CRM. Las mutaciones (leads, kanban, tareas) suben directo a Supabase sin modo manual ni Undo/Redo real (según el código visible). Requiere auditoría por vista para confirmar; este diagnóstico no afirma ni niega cobertura completa sin revisión línea a línea.
- **Sesión:** se resuelve `supabase.auth.getUser()` dentro de `CRMContent` (un solo sitio en el shell). ✅ parcial. Pero otras vistas pueden re-resolver; requiere grep por `getUser`/`getSession` en el CRM.
- **Tablas:** la migración `crm_campaigns` ya quedó namespacada (iniciativa 1). Las demás tablas del CRM (`leads`, `clientes`, etc.) requieren auditoría de prefijo `crm_` y RLS/`anon` — fuera del alcance de este diagnóstico estructural, pero se deja como deuda.

## 1.6. Validaciones y cobertura 100% (§6)

- No existe `src/validations/` ni `MODULE_VALIDATORS` ni `src/tests/moduleCoverage.test.ts`. Por tanto el candado de cobertura 100% no aplica al CRM. Incumple §6.

## 1.7. Documentación (§7)

- ✅ Una sola carpeta `docs/` en la raíz del módulo, correlativa, en `.gitignore`.
- ✅ SQL gobernado (migración registrada tras validación).
- ✅ Skills solo en el home (no se referencian rutas absolutas).
- ⚠️ `docs/` del módulo está en `.gitignore` (verificado en iniciativa 1). OK.

## 1.8. Resumen de hallazgos (no cumple)

El CRM **no cumple** el estándar en: estructura de carpetas, shell monolítico, config hardcodeada, validaciones/cobertura, CSS scoped/prefijo raíz, frontera de imports (GP/blog-editor), separación módulo/views, tipografía mezclada (Oswald), y ausencia de `AGENTS.md`/`tests/`.

Cumple parcialmente: `lazy()` en AppRouter, docs correlativa, migración namespacada, sesión resuelta en shell.

## 1.9. Lo que NO se toca en este saneamiento (fuera de alcance)

- GP (`13-Gestor_Proyectos`) y blog-editor: solo se consultan como referencia; no se modifican. La dependencia que el CRM tiene sobre ellos se **elimina** (se reemplaza por `src/services/` propio), no se arregla en el origen.
- Tablas/RLS/`anon` del CRM (auditoría de BD) — iniciativa aparte.
- Integración del agente compartido — iniciativa 2 (pendiente).
- Diseño visual pixel-a-pixel vs. GP — unificación progresiva, no reescritura total.