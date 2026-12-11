# 2. Plan de acción — Saneamiento estructural del Panel Hub

**Fecha:** 2026-12-11  
**Alcance:** App Panel Hub (`src/pages/5-qaway-hub/0-panel/`).  
**Skill:** `qaway-app-bootstrap`.  
**Estado:** Plan propuesto. **Pendiente de aprobación explícita ("aplica")** antes de editar código.

---

## 0. Decisión de alcance

El saneamiento completo (skill entero) implica reestructurar un monolito de ~3.300 líneas (`HubPanelPage.jsx`) más 11 módulos, mover 70 consultas a `services/`, normalizar 297 tamaños de fuente, quitar 16 emojis, 12 `font-mono`, 13 SVG inline, 4 `font-size` inline, 44 rutas hardcodeadas y 1 `localStorage` directo.

**Propuesta:** ejecutar en 6 fases, en el orden del skill. Cada fase termina con su comprobación. No se hace `build` ni `push`. Validación normal: `npm run typecheck` + búsquedas de control.

**Riesgos identificados (casos en los que me detendré):**
1. Riesgo estructural real (pérdida de datos, seguridad, RLS que expone otro tenant, romper otra app).
2. Decisión de diseño sin norma (el estándar no fija el resultado).
3. Contradicción entre normas.
4. Borrado dudoso (módulos/archivos no incorporados que puedan importar).
5. Secreto encontrado en código.

---

## Fase 1 · Estructura y rutas (`references/01-estructura-y-rutas.md`)

**Objetivo:** uniformar a `src/modules/<modulo>/` y crear `config/`, `services/`, `shared/`, `validations/`, `tests/`.

Pasos:
1. Crear `AGENTS.md` propio del módulo (reglas/alcance).
2. Crear `src/config/routes.ts` y `navigation.ts` con `PANEL_SLUGS`, `PANEL_TABS`, `buildElementDetailUrl`, `resolveModuleFromPath`, `MODULE_LABELS`. Reemplazar las 44 rutas `/hub/` hardcodeadas por helpers.
3. Crear `src/modules/` con una carpeta por panel: `Empresas/`, `Usuarios/`, `Aplicaciones/`, `Planes/`, `Suscripciones/`, `Pagos/`, `Reportes/`, `Soporte/`, `Configuracion/`, `Perfil/`. Cada una con `<Modulo>View.tsx` (o `.jsx` mientras no se tipa) y `views/`.
4. Mover los 11 archivos planos (`HubSuperEmpresasModule.jsx`, etc.) a sus carpetas uniformes. Mantener imports funcionando.
5. Crear `src/services/` con adaptadores Supabase (reemplazar los 70 `.from(...)` directos).
6. Crear `src/shared/` (styles/, shell/, table-engine/) replicando el marco de referencia de `13-Gestor_Proyectos` bajo el prefijo raíz `.panel-v1`.
7. Crear `src/validations/` con 1 esquema por módulo + `MODULE_VALIDATORS`.
8. Crear `src/tests/moduleCoverage.test.ts` (candado 100%).
9. Crear `src/App.tsx` (shell único: Sidebar + Topbar + Keep-Alive + ErrorBoundary), extrayendo el shell de `HubPanelPage.jsx`.

**Comprobación de cierre de fase 1:** inventario re-ejecutado sin rutas hardcodeadas; `src/modules/` con slug propio por módulo; `moduleCoverage` en verde.

## Fase 2 · Visual, shell y tipografía (`references/02-visual-shell-tipografia.md`)

**Objetivo:** aplicar tokens, escala fija, CSS scoped, quitar emojis/font-mono/SVG inline/font-size inline.

Pasos:
1. Definir tokens en `src/shared/styles/` (`--font-sans`, escala de tamaños/pesos). Prohibido `text-[10px]`, `text-[11px]`, `font-size` inline sueltos.
2. Aplicar prefijo raíz `.panel-v1` a todo CSS propio. Quitar selectores globales (`body`, `html`, `*`, `h1`, `button`).
3. Reemplazar 297 tamaños por debajo de escala por la escala oficial (Título módulo 24px/800, subtítulo 13.5px, etc.).
4. Quitar 4 `font-size` inline (usar clases/tokens).
5. Quitar 16 emojis → iconos `lucide-react`.
6. Revisar 12 `font-mono` (mantener solo si es dato numérico/código).
7. Revisar 13 SVG inline (mantener solo en gráficas/logos).
8. Unificar shell: `WorkspaceShell` único, `ModuleHeader` uniforme, footer con contador, `ViewSwitcher` a la derecha.
9. Cabecera del Sidebar como botón único de Inicio; pie `Sistema creado por Qaway Lab · Derechos reservados` bajo Configuración.

**Comprobación de cierre de fase 2:** inventario re-ejecutado con 0 hallazgos de tipografía/emojis/font-mono/font-size inline/SVG.

## Fase 3 · Modo web, panel y dual (`references/02` §4)

**Objetivo:** confirmar que todo es panel (sin web ni dual). No convertir web en panel ni panel en web.

Pasos:
1. Clasificar cada pantalla: panel (todas). Documentar en el diagnóstico (ya hecho: 0 web, 0 dual).
2. Verificar frontera (scoped): cero imports a otra app del Hub (excepto adaptadores compartidos por `services/`), cero CSS global.
3. Reemplazar el import cruzado `AppSwitcherDropdown` desde `1-crm/...` por una copia en `src/shared/` o por adaptador en `src/services/`.
4. Verificar que no se toca `body`, `html`, `*`, `h1`, `button` globales.

**Comprobación de cierre de fase 3:** inventario con "Sin contaminación detectada" y 0 selectores globales.

## Fase 4 · Datos, tablas, RLS y seguridad (`references/03-datos-y-seguridad.md`)

**Prerrequisito:** leer skill `qaway-validation-gate` y `references/rls-por-fila-caso-real.md` antes de escribir consultas/RLS.

**Objetivo:** mover consultas a `services/`, validar rendimiento, RLS, seguridad.

Pasos:
1. Crear adaptadores en `src/services/` para cada tabla tocada (tenants, users, app_catalog, tenant_app_subscriptions, payments, orders, user_app_roles, etc.).
2. Medir con `EXPLAIN (ANALYZE, BUFFERS)` cada consulta/listado/agregado/política. Menos de 5.000 filas al navegador y paridad de filas.
3. Revisar RLS: cero `anon`, cero `USING (true)`, pruebas negativas registradas.
4. Ejecutar skill `security-audit` en modo guía (acotado a lo tocado).
5. Revisar el `localStorage` directo (1 aparición).

**Comprobación de cierre de fase 4:** medición real pegada, paridad de filas, `security-audit` en verde.

## Fase 5 · Shared, puentes y carrito (`references/04-shared-y-puentes.md`)

**Objetivo:** mover a `src/shared/` lo que se repite; quitar duplicados y shims; puentes/carrito.

Pasos:
1. Identificar JSX duplicado entre paneles y extraer a `src/shared/`.
2. Verificar puentes a `y-librerías` (notificaciones, storage) y adaptadores.
3. Si hay carrito compartido, aplicar adenda C-01…C-07.

**Comprobación de cierre de fase 5:** sin duplicados ni shims; shared centralizado.

## Fase 6 · Cierre: documentación, commit y evidencia (`references/05-cierre-y-commit.md`)

**Objetivo:** cerrar con documentación, typecheck, commit.

Pasos:
1. Actualizar `docs/1-Bootstrap_panel_hub/3-Cambios_y_validacion.md` con la tabla de cobertura (encontrados/revisados/corregidos/sin cambio), conteo web/panel/dual, tabla de slugs, tabla de correcciones, desviaciones, resultado de typecheck y búsquedas.
2. Actualizar `docs/0-INDICE-Y-BITACORA.md` con el estado final.
3. Ejecutar `npm run typecheck` (y `npx tsc -b` si aplica). Prohibido `build`/`build:dev`.
4. Revisar `git diff` completo (puede arrastrar cambios de otros agentes).
5. Commit con Conventional Commits cuando el cambio lo amerite. No `push`.

**Comprobación de cierre de fase 6:** tabla de cobertura completa, typecheck verde, commit hecho.

---

## Orden de cierre (§8 del skill)

1. Arranque y saneamiento (esta skill, fases 1 a 5).
2. Pase de datos (`qaway-validation-gate`).
3. Cierre de seguridad (`security-audit` modo guía).
4. Cierre documental (`references/05-cierre-y-commit.md`).
5. Informe (SKILL.md §6).

---

## Lo que NO se hace en este saneamiento (fuera de alcance)

- No se toca otras apps del Hub.
- No se ejecuta `build`/`build:dev` ni se regenera `dist` (prohibido sin autorización).
- No se hace `push`.
- No se borra diseño; se unifica al marco de referencia `13-Gestor_Proyectos`.
- No se convierte web en panel ni panel en web (todo es panel).

---

## Aprobación requerida

Este plan es estructural y toca múltiples archivos. **Espero tu "aplica"** antes de editar código. Si quieres un alcance menor (solo mecánico o solo rendimiento), indícalo y ajusto el plan.