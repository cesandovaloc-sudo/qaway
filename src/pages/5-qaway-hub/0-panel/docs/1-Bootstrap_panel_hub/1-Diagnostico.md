# 1. Diagnóstico — Panel Hub frente al estándar (`qaway-app-bootstrap`)

**Fecha:** 2026-12-11  
**Alcance:** App Panel Hub (`src/pages/5-qaway-hub/0-panel/`).  
**Marco de referencia:** `docs/13-Estandar_creacion_apps_hub/` (estructura §1, nomenclatura §2, CSS §3, composición/frontera §4, datos §5, validaciones §6, docs §7).  
**Skill aplicada:** `qaway-app-bootstrap` (inventario ejecutado).  
**Estado:** Diagnóstico completo. **No cumple** el estándar en su mayoría. Sin cambios ejecutados.

> Nota: el inventario se ejecutó con `node C:/Users/csand/.agents/skills/qaway-app-bootstrap/scripts/inventory.mjs src/pages/5-qaway-hub/0-panel`. Resultado: 25 archivos, 457 hallazgos.

---

## 1.1. Estructura de carpetas (§1 del estándar)

El estándar exige:

```text
<N>-<Nombre_App>/
├── AGENTS.md
├── <NombreApp>Page.jsx
├── docs/
├── supabase/migrations/
└── src/
    ├── App.tsx
    ├── config/ (routes.ts, navigation.ts)
    ├── validations/
    ├── shared/ (styles/, shell/, table-engine/)
    ├── services/
    ├── components/
    ├── modules/<modulo>/ (<Modulo>View.tsx, .css, views/)
    └── tests/ (moduleCoverage.test.ts)
```

Estado real del Panel Hub:

| Requerido | Existe | Observación |
|---|---|---|
| `AGENTS.md` | ❌ No | Falta reglas/alcance propios del módulo. |
| `HubPanelPage.jsx` (entrada) | ✅ | Existe y se importa con `lazy()` en `AppRouter.jsx` (cumple §3.4). |
| `docs/` | ❌ No (hasta esta iniciativa) | Creada ahora con este diagnóstico. |
| `supabase/migrations/` | ❌ No | Las migraciones viven en la raíz `supabase/migrations/` (BD compartida). Aceptable si se considera BD compartida. |
| `src/` | ❌ No | Todo el código vive plano bajo la raíz del módulo (11 archivos + `components/` + `hooks/`). |
| `src/App.tsx` (shell) | ❌ No | El shell (Sidebar + Topbar) está incrustado en `HubPanelPage.jsx` (~3.300 líneas). Monolítico. |
| `src/config/` | ❌ No | `PANEL_SLUGS`, `SUPER_ADMIN_NAV`, `TENANT_ADMIN_NAV` y rutas hardcodeadas dentro de `HubPanelPage.jsx`. |
| `src/validations/` | ❌ No | Sin esquemas ni `MODULE_VALIDATORS`. |
| `src/shared/` | ❌ No | Sin `shared/styles`, `shared/shell`, `shared/table-engine`. |
| `src/services/` | ❌ No | Supabase se consume directo (`supabase.from(...)`) en vistas y módulos. Solo `hooks/useAppAccess.js` y `components/NewTenantModal.jsx`. |
| `src/components/` (globales del shell) | ⚠️ Parcial | Existe `components/` pero contiene `NewTenantModal.jsx` (negocio), no componentes globales del shell. |
| `src/modules/` | ❌ No | Los 10 módulos (Empresas, Usuarios, Aplicaciones, Planes, Suscripciones, Pagos, Reportes, Soporte, Configuración, Perfil) viven como archivos planos `HubSuper*Module.jsx` / `HubSuper*Panel.jsx`. |
| `src/tests/` + `moduleCoverage.test.ts` | ❌ No | Sin pruebas ni candado de cobertura 100%. |

## 1.2. Nomenclatura y rutas (§2)

- **Slugs hardcodeados en vistas:** `PANEL_SLUGS` y `PANEL_TABS` viven en `HubPanelPage.jsx`. No hay `src/config/routes.ts` ni `navigation.ts` con `buildElementDetailUrl` / `resolveModuleFromPath` / `MODULE_LABELS`.
- **Rutas `/hub/` hardcodeadas:** 44 apariciones en `components/NewTenantModal.jsx` y `HubPanelPage.jsx` (inventario). Deben pasar por `src/config/routes.ts`.
- **Módulo vs. Vista:** no hay separación `modules/<modulo>/<Modulo>View.tsx` + `views/`. Cada panel es un archivo monolítico.

## 1.3. Aislamiento visual y CSS scoped (§3)

- **Sin CSS encapsulado bajo prefijo raíz:** el Panel Hub no tiene ningún archivo `.css` propio (grep vacío). Todo el estilo es Tailwind utility classes inline. No existe clase raíz `.panel-v1` ni `src/shared/styles/`.
- **Tipografías mezcladas:** se usan `style={{ fontSize: "28px", ... }}` inline (inventario: 4 `font-size` inline) y `text-[10px]`/`text-[11px]` (297 apariciones). Esto viola la escala fija del estándar.
- **Emojis en UI:** 16 apariciones (`↕`, `⚡`, `🏷️`, `✏️`, etc.) en `HubSuperSuscripcionesPanel.jsx` y otros. Deben ser iconos `lucide-react`.
- **`font-mono` residual:** 12 apariciones (teléfonos, documentos, slugs). Revisar si son datos numéricos.
- **`<svg>` inline:** 13 apariciones (solo permitidas en gráficas/logos).
- **`lazy()` en AppRouter:** ✅ `HubPanelPage` se importa con `lazy()`. Mantener.

## 1.4. Composición, shared/ y capa superior (§4)

- **Duplicación de JSX / clonación de módulos:** los 10 paneles son componentes independientes sin extracción a `shared/`. No se detectaron shims de re-exportación (bien), pero tampoco hay `shared/`.
- **Frontera (imports cruzados):** el inventario marca "Sin contaminación detectada" para imports a otra app del Hub. Sin embargo, `HubPanelPage.jsx` importa `AppSwitcherDropdown` desde `../1-crm/src/shared/components/AppSwitcherDropdown` (otra app del Hub) y `getUnreadCount` desde `../y-librerías/...`. Esto es una dependencia cruzada que debe entrar por `src/services/` o `src/shared/`.

## 1.5. Datos, Supabase, guardado manual y Undo/Redo (§5)

- **Patrón `useModoSync` + `SaveHistoryToolbar`:** no se encontró uso en el Panel Hub. Las mutaciones suben directo a Supabase. Requiere auditoría por panel para confirmar; este diagnóstico no afirma cobertura completa sin revisión línea a línea.
- **Consultas Supabase directas en vistas:** 70 apariciones (inventario). Deben pasar por `src/services/` (clientes Supabase + adaptadores).
- **Sesión:** se resuelve `getSesionCompartida` en `HubPanelPage.jsx` (un solo sitio en el shell). ✅ parcial. Otras vistas pueden re-resolver; requiere grep.
- **Escritura directa en `localStorage`:** 1 aparición (inventario). Revisar.
- **Tablas:** requiere auditoría de prefijo y RLS/`anon` — fuera del alcance de este diagnóstico estructural, pero se deja como deuda para la fase 4.

## 1.6. Validaciones y cobertura 100% (§6)

- No existe `src/validations/` ni `MODULE_VALIDATORS` ni `src/tests/moduleCoverage.test.ts`. El candado de cobertura 100% no aplica. Incumple §6.

## 1.7. Documentación (§7)

- ✅ Una sola carpeta `docs/` (creada en esta iniciativa), correlativa, en `.gitignore`.
- ⚠️ `docs/` del módulo estaba ausente hasta esta iniciativa.
- ✅ Skills solo en el home (no se referencian rutas absolutas).

## 1.8. Modo de pantalla (§4 de la referencia 02)

- **Modo:** panel (interno). 0 web, 0 dual. No hay pantallas públicas dentro del módulo.
- **Entrada web (`index.html` + `src/main.tsx`):** no. El Panel Hub solo se monta dentro del Hub (`/hub/panel/*`).
- Por tanto, la clasificación web/panel/dual es trivial: todo es panel. No hay riesgo de convertir web en panel.

## 1.9. Slugs

- **Slugs prohibidos:** ninguno detectado por el inventario (`gantt`, `tareas2`, `reuniones2`, sufijos de versión).
- **Módulos en `src/modules/`:** no existe la carpeta. No hay slugs por módulo.
- **Slugs del panel:** `PANEL_SLUGS` define 18 slugs (Inicio, Empresas, Usuarios, Aplicaciones, Planes, Suscripciones, Pagos, Reportes, Soporte, Configuración, Todas, Mi cuenta, Marketing, Automatización, IA, Creación de Contenido). No hay módulo por slug.

## 1.10. Resumen de hallazgos (no cumple)

El Panel Hub **no cumple** el estándar en: estructura de carpetas, shell monolítico, config hardcodeada, validaciones/cobertura, CSS scoped/prefijo raíz, tipografía mezclada (inline + `text-[10px]`/`text-[11px]`), emojis en UI, `font-mono` residual, consultas Supabase directas en vistas, rutas `/hub/` hardcodeadas, dependencia cruzada a `1-crm`/`y-librerías`, y ausencia de `AGENTS.md`/`tests/`.

Cumple parcialmente: `lazy()` en AppRouter, sesión resuelta en shell (parcial), docs (creada ahora).

## 1.11. Lo que NO se toca en este saneamiento (fuera de alcance)

- Otras apps del Hub: solo se consultan como referencia (especialmente `13-Gestor_Proyectos` como marco visual). No se modifican.
- Tablas/RLS/`anon` del Panel (auditoría de BD) — fase 4, con `qaway-validation-gate`.
- Integración del agente compartido — fuera de alcance.
- Diseño visual pixel-a-pixel vs. GP — unificación progresiva, no reescritura total.
- `build`/`build:dev` o regenerar `dist` — prohibido sin autorización.