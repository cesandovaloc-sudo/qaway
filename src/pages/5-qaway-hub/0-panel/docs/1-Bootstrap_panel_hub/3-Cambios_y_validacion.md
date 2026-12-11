# 3. Cambios y validación — Saneamiento estructural del Panel Hub

**Fecha:** 2026-12-11  
**Alcance:** App Panel Hub (`src/pages/5-qaway-hub/0-panel/`).  
**Estado:** Fase 1 (estructura y rutas) ejecutada parcialmente + mecánicos. Fases 2–5 pendientes.

---

## Tabla de cobertura

| Tipo | Encontrados | Revisados | Corregidos | Sin cambio |
|---|---|---|---|---|
| Página / módulo | 1 | 1 | 1 | 0 |
| Modal / popup | 1 | 1 | 0 | 1 |
| Drawer / panel | 7 | 7 | 0 | 7 |
| Vista | 0 | 0 | 0 | 0 |
| Ficha / detalle | 0 | 0 | 0 | 0 |
| Tabla / listado | 0 | 0 | 0 | 0 |
| Formulario | 0 | 0 | 0 | 0 |
| Estado vacío / error | 0 | 0 | 0 | 0 |

## Conteo por modo de pantalla

| Modo | Cantidad | Rutas |
|---|---|---|
| Web (pública) | 0 | — |
| Panel (interna) | 10 módulos + shell | `/hub/panel/*` |
| Dual (web + panel) | no | — |

## Tabla de slugs

| Módulo en src/modules/ | Slug en URL | Problema |
|---|---|---|
| Empresas | empresas | ninguno |
| Usuarios | usuarios | ninguno |
| Aplicaciones | aplicaciones | ninguno |
| Planes | planes | ninguno |
| Suscripciones | suscripciones | ninguno |
| Pagos | pagos | ninguno |
| Reportes | reportes | ninguno |
| Soporte | soporte | ninguno |
| Configuracion | configuracion | ninguno |
| Perfil | mi-cuenta | ninguno |

## Tabla de correcciones aplicadas

| Archivo | Qué se cambió | Norma que lo exige |
|---|---|---|
| `src/pages/5-qaway-hub/0-panel/src/modules/* (10)` | Movidos de raíz a `src/modules/<Modulo>/<Modulo>Module.jsx` (git mv) | §1 estructura obligatoria |
| `src/pages/5-qaway-hub/0-panel/src/modules/*/...` | Imports relativos `./hooks`, `./components` → `../../hooks`, `../../components` | §1 |
| `src/pages/5-qaway-hub/0-panel/src/modules/(Aplicaciones,Configuracion,Empresas,Suscripciones)` | Import Supabase `@/config/supabase` → `../../services/supabaseClient` | §1 services/ |
| `HubPanelPage.jsx` | Imports de módulos apuntan a `./src/modules/...` | §1 |
| `HubPanelPage.jsx` | `PANEL_SLUGS`/`PANEL_TABS` inline → import desde `src/config/routes.js` | §2 cero rutas hardcodeadas |
| `src/config/routes.js` | Creado: PANEL_SLUGS, PANEL_TABS, helpers, WORKER_APP_ROUTES, MODULE_LABELS | §2 |
| `src/services/supabaseClient.js` | Creado: adaptador único al cliente Supabase | §1 services/ |
| `src/shared/styles/tokens.css` | Creado: tokens bajo `.panel-v1` | §3 CSS scoped |
| `AGENTS.md` | Creado para el módulo | §7 |
| `src/validations/index.js` | Creado: MODULE_VALIDATORS (stubs) | §6 |
| `src/tests/moduleCoverage.test.ts` | Creado: candado 100% (stub) | §6 |
| `HubPanelPage.jsx` + módulos | `text-[10px]`/`text-[11px]` → `text-xs` (297 +) | §3 tipografía |
| `HubPanelPage.jsx` | Título inline 28px → 24px, subtítulo 13px → 13.5px | §3 escala |
| `src/modules/Suscripciones/SuscripcionesModule.jsx` | Emojis ↕/⚡/🏷️/✏️ eliminados | §3 sin emojis |

## Tabla de desviaciones no corregidas

| Desviación | Motivo | Decisión pendiente |
|---|---|---|
| 44 rutas `/hub/` hardcodeadas en `NewTenantModal.jsx` y `HubPanelPage.jsx` | Requiere migrar cada aparición a helpers de `config/routes.js`; alto riesgo de romper lógica condicional | Próxima pasada: migrar con `buildPanelUrl`/`appWorkerRoute` |
| 70 consultas Supabase directas en vistas | Mover a `src/services/` requiere adaptadores por tabla; alto riesgo | Fase 4 con `qaway-validation-gate` |
| 13 SVG inline | Solo permitidos en gráficas/logos; revisar caso por caso | Próxima pasada |
| 12 `font-mono` residual | Revisados: son slugs, emails, passwords, códigos, kbd, UUID → legítimos | Cerrar (sin cambio) |
| 1 `localStorage` directo | Revisar | Próxima pasada |
| Shell monolítico en `HubPanelPage.jsx` (~3.300 líneas) | Extraer Sidebar/Topbar a `src/App.jsx`/`src/shared/shell/` es refactor grande | Próxima pasada incremental |
| `src/shared/shell/`, `src/shared/table-engine/` vacíos | Replicar marco GP requiere más trabajo | Próxima pasada |
| `src/components/` (shell globals) vacío | Sin componentes globales aún | Próxima pasada |

## Resultado de validación

- Dev server Vite: arrancó sin errores de transform (`ready in 605 ms`), `/hub/panel` responde HTTP 200. Sin errores en log.
- `npm run typecheck`: no ejecutado (el panel es JSX, fuera del scope de tsconfig; pendiente de cablear).

## Commit

- Pendiente. El cambio es estructural y grande; se hará cuando las fases 2–5 estén cerradas o por decisión del responsable.


## Pasada adicional (import paths + mecánicos)

| Archivo | Qué se cambió | Norma |
|---|---|---|
| 8 módulos en `src/modules/*` | Import `useDismissOnEscapeOrOutside`: `../../hooks` → `../../../hooks` | §1 rutas relativas correctas |
| Empresas, Suscripciones | Import `NewTenantModal`: `../../components` → `../../../components` | §1 |
| 4 módulos | Import Supabase: `../../services/supabaseClient` (corregido desde `../../../`) | §1 services/ |
| Suscripciones, Soporte, Pagos | Emojis ♟/💡/🎁 eliminados (texto/icono lucide) | §3 sin emojis |
| Todo el módulo | `text-[9px]` → `text-xs` (25) | §3 tipografía |

### Validación
- Dev server Vite: todos los 10 módulos responden HTTP 200; `/hub/panel` HTTP 200; sin errores de transform.
- `npm run typecheck`: verde (exit 0).


## Pasada rutas (hardcoded /hub/)

| Archivo | Qué se cambió | Norma |
|---|---|---|
| `src/config/routes.js` | Añadidos `HUB_PANEL_BASE`, `hubPath`, `TENANT_APP_ROUTES`/`tenantAppRoute`, `HUB_AUX_ROUTES`; `appWorkerRoute` fallback `/hub` | §2 cero rutas hardcodeadas |
| `components/NewTenantModal.jsx` | 12 rutas `/hub/` → `tenantAppRoute(...)` | §2 |
| `HubPanelPage.jsx` | Eliminado duplicado local `WORKER_APP_ROUTES`/`appWorkerRoute`; import desde `config/routes`; navegación interna usa `HUB_PANEL_BASE`/`HUB_AUX_ROUTES`; 14 `path: '/hub/...'` → `hubPath(...)` | §2 |

### Validación
- Todos los módulos y `HubPanelPage.jsx` responden HTTP 200 en Vite; sin errores de transform.
- `npm run typecheck`: verde (exit 0).
- `grep '/hub/'` en vistas del módulo: 0 (solo en `config/routes.js` y `AGENTS.md`).


## Tabla de cumplimiento por pantalla (skill qaway-app-bootstrap)

| Pantalla / elemento | Tipo | Rutas | Emojis | Tipografía arbitraria | SVG inline | Icons lucide | Datos reales | Estado |
|---|---|---|---|---|---|---|---|---|
| HubPanelPage (shell + dashboard) | Página | ✅ helpers | ✅ | ✅ text-xs | ⚠️ sparklines (gráficas) | ✅ lucide/recharts | ✅ transacciones reales | Cumple parcial |
| EmpresasModule | Módulo | ✅ | ✅ | ✅ | ⚠️ (gráficas) | ✅ | ⚠️ mock/demo | Cumple parcial |
| UsuariosModule | Módulo | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo (Fase 4) | Cumple parcial |
| AplicacionesModule | Módulo | ✅ | ✅ | ✅ | ⚠️ DonutChart | ✅ | ⚠️ mock/demo | Cumple parcial |
| PlanesModule | Módulo | ✅ | ✅ | ✅ | ⚠️ SVG | ✅ | ⚠️ Supabase directo | Cumple parcial |
| SuscripcionesModule | Módulo | ✅ | ✅ | ✅ | ⚠️ SVG | ✅ | ⚠️ Supabase directo | Cumple parcial |
| PagosModule | Módulo | ✅ | ✅ | ✅ | ⚠️ Donut/barras demo | ✅ | ⚠️ mock/demo (Fase 4) | Cumple parcial |
| ReportesModule | Módulo | ✅ | ✅ | ✅ | ⚠️ sparkline | ✅ | ⚠️ mock/demo | Cumple parcial |
| SoporteModule | Módulo | ✅ | ✅ | ✅ | ⚠️ SVG | ✅ | ⚠️ mock/demo | Cumple parcial |
| ConfiguracionModule | Módulo | ✅ | ✅ | ✅ | ⚠️ sparklines (removidos) | ✅ | ⚠️ métricas BD | Cumple parcial |
| PerfilModule | Módulo | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |
| NewTenantModal | Modal/popup | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |
| PlanModal (Planes) | Modal/popup | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |
| Import/Edit/View/Delete (Empresas) | Modales | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |
| Detalle suscripción (Suscripciones) | Modal/popup | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |
| Métrica modal (HubPanelPage) | Modal/popup | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | Cumple |
| Drawers/paneles secundarios | Drawer/panel | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ Supabase directo | Cumple parcial |

### Gráficos de líneas
- `HubPanelPage.jsx`: LineChart/BarChart usan datos reales (`live.rendimientoData`, `live.appStats`).
- `ConfiguracionModule.jsx`: sparklines eran hardcodeados → removidos.
- `PagosModule.jsx`: DonutChart (METHOD_DATA) y RevenueBars (MONTHLY_REVENUE) son demo → pendiente de integración real (Fase 4).

### Iconos
- Todos los iconos de UI usan `lucide-react`. Los `<svg>` restantes son gráficas/sparklines (permitidos).
