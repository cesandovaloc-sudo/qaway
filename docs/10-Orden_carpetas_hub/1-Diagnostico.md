# 1. Diagnóstico — Orden de carpetas de `src/pages/5-qaway-hub`

**Fecha:** 02-dic-2026
**Alcance:** `src/pages/5-qaway-hub` (revisión carpeta por carpeta) y su relación con `src/pages/8-landings`, `src/router/AppRouter.jsx` y `src/config/routesRegistry.js`.
**Nivel:** Web compartida (routing y documentación). Sin cambios de base de datos.

---

## 1. Norma que ya existía en el proyecto (no inventada)

Antes de mover nada se verificó qué dicen los archivos del propio repo:

| Fuente | Qué establece |
|---|---|
| `docs/1-core/arquitectura-general.md` | El árbol canónico de `pages/`: `1-inicio`, `2-estudio`, `3-sistemas-digitales`, `4-academy`, `5-qaway-hub`, `6-recursos`, `7-blog`, `8-landings`. En "Patrón de Routing": `/landings` → Landings. |
| `src/config/routesRegistry.js` → `folderToCategoryMap` | Clasifica por carpeta de primer nivel: `8-landings` = categoría `Landings`; `5-qaway-hub` = categoría `Qaway Hub`. Una carpeta fuera de ese mapa (p. ej. `0-Landings`) queda huérfana. |
| `src/config/routesRegistry.js` → `buildDynamicHierarchicalRoutes()` | Escanea `src/pages/**` con `import.meta.glob` y **deriva la URL desde la ruta física**. Por eso un archivo en `5-qaway-hub/0-Landings/10-inventario/` generaba `/hub/landings/inventario` además de la ruta declarada a mano. |
| `src/pages/5-qaway-hub/HubsuperAplicacionesModule.jsx` → `INITIAL_APPS` | Orden canónico de apps del Hub: `1-crm`, `2-agenda`, `3-inventario`, `4-tienda`, `5-academia`, `6-marketing`, `7-analitica`, `8-integraciones`, `9-gestor_proyectos`. |
| `.gitignore` | `docs/` está listado (línea 24) para mantener la documentación fuera de producción mientras la app se afina. |

**Conclusión del diagnóstico:** el código importable no debe vivir dentro de `pages/`; las landings viven en `8-landings`; el orden de apps lo manda el catálogo, no el nombre de una carpeta.

---

## 2. Hallazgos por carpeta revisada

### 2.1 `5-qaway-hub/_shared/` — basura

- 6 archivos, 1.1 KB en total.
- Solo contenía re-exports y un `.md`. **0 imports reales** desde el resto del código.
- La librería global real ya existe en `src/components/ui/icons/` y `src/styles/hub/`.

### 2.2 `5-qaway-hub/14-Librerías/` — paraguas mal armado

- La app de notificaciones estaba mezclada en la raíz del paraguas junto a `services/`.
- `services/` es un núcleo compartido importado por 4 apps externas, por lo que **no podía moverse dentro de una app**.
- Faltaba separar "app de ejemplo" de "librería de consumo global".

### 2.3 `5-qaway-hub/0-Landings/` — ubicación equivocada

- Contenía 1 landing: `10-inventario/` (`MondayInventarioLandingPage.jsx`, 51 KB, + `index.js`).
- El auto-descubrimiento la publicaba como `/hub/landings/inventario` (ruta derivada de la carpeta), y además existía una ruta manual idéntica en `AppRouter.jsx`.
- No aparecía en el directorio público `/landings` ni en el grupo `landings` de `routesRegistry.js`.
- La carpeta `0-Landings` no existe en `folderToCategoryMap` → huérfana para el sistema.

### 2.4 `5-qaway-hub/0-SOLUCIONES/` — documentación dentro del código

- 3 archivos (2.9 KB, 6.4 KB, 6.6 KB) con **casos ya resueltos**:
  1. `1-Pop Up.txt` — lentitud del modal de tenant, colisión `tenants_slug_key`, popup de cambio de contraseña y el fallo de proyectos de DIGERE MINEDU.
  2. `2-Destello-carga-inicial.md` — destello de interfaz vacía al entrar al Gestor de Proyectos.
  3. `2-Email_correo.txt` — reset de contraseña que caía en `/hub/panel`.
- **No es código**: nadie la importa.
- Pero estaba **citada en 5 comentarios** de `13-Gestor_Proyectos` (`CronogramaView`, `EquipoView`, `ResumenView`, `SedesView`, `perfilVisibleService`), así que no se podía borrar sin dejar referencias colgantes.
- Tenía numeración duplicada (`2-Destello` y `2-Email`) y extensión `.txt` en contenido Markdown.

### 2.5 `docs/` y `dist/` — verificación única pedida

Se revisó **una sola vez** si `docs/` se sube al `dist` de producción:

| Comprobación | Resultado |
|---|---|
| Archivos `.md`/`.txt` dentro de `dist/` | Solo `robots.txt`. Ningún documento de `docs/`. |
| Carpetas `docs`/`doc` dentro de `dist/` | Ninguna. |
| `vite.config.js` | `emptyOutDir: true` (línea 49): cada build limpia `dist/`. |
| Script de build | `vite build --mode public && node scripts/prerender-articles.mjs`. No copia `docs/`. |
| `.gitignore` | `docs/` listado en línea 24, pero `git check-ignore docs` devuelve **exit 1**: la carpeta sigue trackeada. |
| `dist/` en git | **No** está ignorado y tiene 1260 archivos trackeados. |

**Veredicto:** `docs/` **no** viaja en el `dist` push (no hay acción urgente). Queda como deuda formalizar el `git rm -r --cached docs` indicado en el propio `.gitignore`, y decidir qué hacer con `dist/` trackeado.

---

### 2.6 Archivos sueltos de la raíz de `5-qaway-hub` (segunda pasada)

La raíz del Hub tenía **21 archivos sueltos**. Solo 3 debían quedarse:

| Clasificación | Archivos |
|---|---|
| **En uso** | `HubPage.jsx` (`/hub`), `HubPanelPage.jsx` (`/hub/panel`), `HubOnboardingPage.jsx` + `CanvaPlanSelector.jsx` (onboarding), `HubInviteUserModule.jsx` (usado por `invitar/`), y los 10 módulos internos del panel (`HubSuperEmpresasModule`, `HubSuperUsersModule`, `HubsuperAplicacionesModule`, `HubSuperSuscripcionesPanel`, `HubSuperPagosPanel`, `HubSuperPlanesPreciosPage`, `HubSuperReportesPanel`, `HubSuperSupportPanel`, `HubSuperConfiguracionPanel`, `HubSuperAdminProfilePanel`) |
| **Plantillas iniciales sin uso** | `PLAN-DISENO-POR-FASES-v3.csv`, `-v3.xlsx`, `-v4.csv`, `-v4.xlsx` |
| **Documento** | `AISLAMIENTO_CSS_HUB.md` |
| **Plantilla de correo** | `qaway-confirmacion-correo.html` (sin referencia en código; probablemente cargada en Supabase Auth) |

**Problema detectado:** el auto-escáner `buildDynamicHierarchicalRoutes()` convierte **cada `.jsx` suelto** en una tarjeta `Auto-detectado` con ruta inventada. Verificado en `hierarchicalRoutes`: generaba 15 rutas falsas (`/hub/hubpanel`, `/hub/hub`, `/hub/hubsuperempresasmodule`, `/hub/canvaplanselector`, etc.).

**Solución aplicada:** agrupar los archivos por función y excluir del glob las carpetas/archivos que se registran a mano en `AppRouter`.

## 3. Deudas detectadas (no resueltas en esta corrida)

Se dejaron intactas para no mezclar el ordenamiento con renombrados:

- Números de carpeta en `8-landings/0-hub/` (renombrar obliga a editar 2 archivos).
- `0-hub/3-inventario/index.js` sin importadores.
- `MondayInventarioLandingPage.jsx` con nombre heredado de la referencia de diseño.
- Las 6 tarjetas de `/landings` siguen con `path: '#'`.
- 4 definiciones duplicadas de `/hub/notificaciones` en `AppRouter.jsx`.
- Apps huérfanas: `9-qawaylab-clinica`, `6-qawaylab-theme`, `13-Crador Actas`.
- Duplicado `11-gestor-de-proyectos` con su propia copia de iconos.
- Carpetas `Nueva carpeta*`, `aplicaciones`, `planes`, `suscripciones`.

El detalle y el motivo de cada una está en `4-Pendientes_y_deuda.md`.
