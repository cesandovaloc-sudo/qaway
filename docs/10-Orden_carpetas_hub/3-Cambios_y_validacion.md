# 3. Cambios y validación — Orden de carpetas del Hub

**Fecha:** 02-dic-2026
**Estado:** aplicado en workspace, **sin commit** al cierre de esta bitácora.
**Nivel:** Web compartida (router + registro de rutas + documentación). Sin cambios de base de datos.

---

## 1. Cambios por carpeta

### 1.1 `_shared` (eliminada)

| Archivo | Acción |
|---|---|
| `src/pages/5-qaway-hub/_shared/*` (6 archivos, 1.1 KB) | Eliminados por no tener imports reales |
| `src/components/ui/icons/app_implementación.md` | Corregida referencia colgante a `_shared` |

### 1.2 `14-Librerías` (reestructurada)

| Antes | Después |
|---|---|
| `14-Librerías/<página, tabs, css, docs>` mezclado con `services/` | `14-Librerías/1-Notificaciones/` (app) + `14-Librerías/services/` (núcleo compartido en la raíz) |

- Movimientos con `git mv` → git los registra como `R` (rename), historial intacto.
- Imports actualizados en **6 archivos / 13 líneas**.
- `services/` se quedó en la raíz porque lo importan 4 apps externas.

### 1.3 `0-Landings` → `8-landings/0-hub/3-inventario` (movida y carpeta vieja eliminada)

| Archivo | Cambio |
|---|---|
| `src/router/AppRouter.jsx` | `lazy(import(...))` de la landing → nueva ruta física |
| `src/config/routesRegistry.js` | Entrada "Landing: Inventario ERP & Comercial" (`tag: 'App Hub'`) en el grupo `landings` |
| `src/config/routesRegistry.js` | Exclusión glob `!/src/pages/8-landings/0-hub/**` para evitar una ruta derivada falsa |
| `5-qaway-hub/0-Landings/` | Eliminada (quedó vacía tras el `git mv`) |

**Numeración:** `3-inventario` = posición de la app en `INITIAL_APPS` (`1-crm`, `2-agenda`, `3-inventario`, …). No es un número inventado.

### 1.4 `0-SOLUCIONES` → `docs/11-Soluciones_incidentes_hub` (movida)

| Antes | Después |
|---|---|
| `0-SOLUCIONES/1-Pop Up.txt` | `docs/11-Soluciones_incidentes_hub/2-Popup_y_alta_tenant.md` |
| `0-SOLUCIONES/2-Destello-carga-inicial.md` | `docs/11-Soluciones_incidentes_hub/3-Destello_carga_inicial.md` |
| `0-SOLUCIONES/2-Email_correo.txt` | `docs/11-Soluciones_incidentes_hub/4-Reset_password_tenant.md` |
| `0-SOLUCIONES/` | Eliminada |

Referencias actualizadas:

| Archivo | Cambio |
|---|---|
| `13-Gestor_Proyectos/src/modules/cronograma/CronogramaView.tsx` | comentario → nueva ruta |
| `13-Gestor_Proyectos/src/modules/equipos/EquipoView.tsx` | comentario → nueva ruta |
| `13-Gestor_Proyectos/src/modules/resumen/ResumenView.tsx` | comentario → nueva ruta |
| `13-Gestor_Proyectos/src/modules/sedes/SedesView.tsx` | comentario → nueva ruta |
| `13-Gestor_Proyectos/src/services/perfilVisibleService.ts` | comentario → nueva ruta |
| `15-qaway-tienda/doc/AGENTS.md` | instrucción de agentes → nueva ruta |
| `Nueva carpeta (2)/doc/AGENTS.md` | instrucción de agentes → nueva ruta |

Enlaces internos entre los 3 documentos también corregidos (`2-Destello…` → `3-Destello…`, `1-Pop Up…` → `2-Popup…`).

**No se reescribió** `13-Gestor_Proyectos/docs/9-Credenciales-y-auditoria/9.2-Ejecucion-y-verificacion.md:87`, que menciona `0-SOLUCIONES/` como parte de una bitácora histórica de una fecha anterior. Cambiarla falsearía el registro; se deja anotado aquí.

---

## 2. Validación en vivo (Vite, puerto 4100)

| URL | Resultado | Evidencia |
|---|---|---|
| `http://localhost:4100/landings/inventario` | 200 · 6.430 caracteres · 0 errores JS | Texto: `qaway.inventario SISTEMA ERP & INVENTARIO COMERCIAL…` |
| `http://localhost:4100/hub/landings/inventario` | 200 · 6.430 caracteres · 0 errores JS | Misma página (ruta hub) |
| `http://localhost:4100/landings` | 200 · 1.191 caracteres · 0 errores JS | Directorio de landings |
| `http://localhost:4100/hub/notificaciones` | Redirige a `/login` | Ruta protegida: comportamiento esperado |

Módulos servidos correctamente tras el movimiento:

```
GET /src/router/AppRouter.jsx                                  → 200
GET /src/config/routesRegistry.js                              → 200
GET /src/pages/8-landings/0-hub/3-inventario/...LandingPage.jsx → 200
```

**Incidencia detectada y corregida durante la sesión:** al renombrar manualmente `hub` → `0-hub`, el import dinámico siguió apuntando a `hub/` y la landing mostró *"Failed to fetch dynamically imported module"*. Se corrigieron las 2 rutas de archivo (`AppRouter.jsx` y la exclusión glob) sin tocar las URLs. Verificado después: 200 y 0 errores.

---

## 3. Verificación única de `docs/` en el `dist` (no repetir)

| Comprobación | Resultado |
|---|---|
| `.md`/`.txt` en `dist/` | Solo `robots.txt` |
| Carpetas `docs`/`doc` en `dist/` | Ninguna |
| `vite.config.js` | `emptyOutDir: true` |
| Build | `vite build --mode public` + prerender; no copia `docs/` |
| `docs/` ignorado por git | **No**: `git check-ignore docs` → exit 1 (sigue trackeada) |
| `dist/` ignorado por git | **No**: 1260 archivos trackeados |

**Conclusión:** `docs/` **no** se publica en el `dist`. No hay que repetir esta comprobación en cada corrida. Las dos deudas de git (`docs/` trackeada y `dist/` trackeado) quedan en `4-Pendientes_y_deuda.md`.

---

## 4. Base de datos / SQL

**No hubo cambios de base de datos.** No se ejecutó SQL, no se creó ningún archivo en `supabase/migrations/` y no hay migración pendiente de acreditar para esta iniciativa.

---

## 5. Evidencia

`evidencias/1-verificacion-rutas.txt` contiene el registro de las comprobaciones de rutas y de `dist`.

---

## 6. Segunda pasada — archivos sueltos de la raíz del Hub

**Fecha:** 02-dic-2026
**Objetivo:** dejar en `5-qaway-hub/` únicamente el shell del panel y la página del Hub.

### 6.1 Movimientos

| Antes (raíz de `5-qaway-hub`) | Después | Archivos |
|---|---|---|
| `HubSuper*Module/Panel/Page.jsx` | `5-qaway-hub/panel/` | 10 módulos internos del panel |
| `HubOnboardingPage.jsx`, `CanvaPlanSelector.jsx` | `5-qaway-hub/onboarding/` | 2 |
| `HubInviteUserModule.jsx` | `5-qaway-hub/invitar/` | 1 |
| `PLAN-DISENO-POR-FASES-v3/v4.*` | `docs/12-Plan_diseno_por_fases/` | 4 |
| `AISLAMIENTO_CSS_HUB.md` | `docs/1-core/aislamiento-css-hub.md` | 1 |

Resultado: la raíz quedó con **3 archivos**:

```
5-qaway-hub/
├── HubPage.jsx                    → /hub
├── HubPanelPage.jsx               → /hub/panel
└── qaway-confirmacion-correo.html ← se deja (confirmar si es plantilla de Supabase)
```

### 6.2 Imports actualizados

| Archivo | Cambio |
|---|---|
| `HubPanelPage.jsx` | 10 imports `./HubSuper*` → `./panel/HubSuper*` |
| 7 módulos del panel | `./hooks/useDismissOnEscapeOrOutside` → `../hooks/...` |
| 2 módulos del panel | `./components/NewTenantModal` → `../components/...` |
| `invitar/InvitarPage.jsx` | `../HubInviteUserModule` → `./HubInviteUserModule` |
| `AppRouter.jsx` | import de onboarding → `@/pages/5-qaway-hub/onboarding/HubOnboardingPage.jsx` |

### 6.3 Exclusión de rutas falsas

Añadido al glob de `routesRegistry.js`:

```js
'!/src/pages/5-qaway-hub/*.{jsx,tsx}',
'!/src/pages/5-qaway-hub/panel/**',
'!/src/pages/5-qaway-hub/onboarding/**',
'!/src/pages/5-qaway-hub/invitar/HubInviteUserModule.jsx',
```

Antes el registro generaba **15 tarjetas `Auto-detectado`** (`/hub/hub`, `/hub/hubpanel`, `/hub/hubsuperempresasmodule`, `/hub/canvaplanselector`, …). Después: **0**.

### 6.4 Validación

| Comprobación | Resultado |
|---|---|
| Todos los imports relativos de los archivos movidos | Resuelven |
| `GET` de los 6 módulos nuevos en Vite | 200 |
| `/hub` | 200 · 4.775 caracteres · 0 errores |
| `/hub/panel` | Redirige a `/login` (protegida) · 0 errores |
| `/hub/invitar` | Redirige a `/login` (protegida) · 0 errores |
| `/onboarding/1` y `/onboarding/2` | Cargan · 0 errores |
| `hierarchicalRoutes` | 218 rutas · **ninguna falsa** de las 15 |

**Nota de entorno:** durante la verificación apareció un 404 de `13-Gestor_Proyectos/src/modules/cronograma/edtPmbokModel.ts` (archivo que está moviendo a `shared/cronograma-core/` el trabajo en curso de esa app). No era un import roto en el código: era el grafo de módulos cacheado por Vite. Se reinició el servidor de 4100 y desapareció. No se tocó el código de `13-Gestor_Proyectos`.

### 6.5 Base de datos / SQL

Sin cambios. No se creó nada en `supabase/migrations/`.

### 6.6 Evidencia

`evidencias/2-archivos-sueltos.txt` contiene el inventario antes/después y las rutas falsas detectadas.

---

## 7. Tercera pasada — eliminación de documentación obsoleta

**Fecha:** 02-dic-2026
**Indicación del usuario:** los planes de diseño y el protocolo de aislamiento CSS ya no son la forma vigente de corregir la app; se eliminan.

### 7.1 Eliminado

| Ruta | Qué era | Verificación previa |
|---|---|---|
| `docs/12-Plan_diseno_por_fases/` (carpeta completa) | 4 planes de diseño (v3/v4 en CSV y XLSX) + índice | Solo referenciados en `docs/`; ningún import ni SQL |
| `docs/1-core/aislamiento-css-hub.md` | Protocolo de aislamiento CSS de las sub-apps del Hub | Solo referenciado en `docs/`; ningún import ni configuración |

### 7.2 `docs/1-core/` queda con lineamientos generales

```
docs/1-core/
├── arquitectura-general.md   ← se conserva
├── criterios-tecnicos.md     ← se conserva (stub)
└── vision-web.md             ← se conserva (stub)
```

### 7.3 Índice actualizado

Se quitó `12-Plan_diseno_por_fases/` de la lista de subcarpetas en `docs/0-INDICE-Y-BITACORA.md` y se dejó nota de la eliminación.

### 7.4 Pendiente de esta pasada

`5-Plan_diseno_v4.xlsx` estaba abierto en Excel al momento del borrado y Windows no permitía eliminarlo. Se elimina en cuanto se cierre el archivo.

### 7.5 Base de datos / SQL

Sin cambios. No se tocó `supabase/migrations/`.

---

## 8. Cuarta pasada — carpeta única de alta y acceso

**Fecha:** 02-dic-2026
**Decisión del usuario:** opción A — agrupar `onboarding/`, `invitar/` y la plantilla de correo en una sola carpeta de dominio.

### 8.1 Estructura creada

```
src/pages/5-qaway-hub/16-Alta_y_acceso/
├── onboarding/
│   ├── HubOnboardingPage.jsx      → /onboarding
│   └── CanvaPlanSelector.jsx
├── invitar/
│   ├── InvitarPage.jsx            → /hub/invitar (protegida)
│   ├── HubInviteUserModule.jsx
│   └── app_implementación.md
└── plantillas/
    └── qaway-confirmacion-correo.html   ← plantilla de Supabase Auth
```

### 8.2 Eliminado

| Archivo | Motivo |
|---|---|
| `onboarding/OnboardingPage.jsx` | Huérfano: nadie lo importaba. El onboarding oficial es `HubOnboardingPage.jsx`. |

### 8.3 Imports y exclusiones actualizados

| Archivo | Cambio |
|---|---|
| `AppRouter.jsx` | `@/pages/5-qaway-hub/invitar/...` → `@/pages/5-qaway-hub/16-Alta_y_acceso/invitar/...` |
| `AppRouter.jsx` | `@/pages/5-qaway-hub/onboarding/...` → `@/pages/5-qaway-hub/16-Alta_y_acceso/onboarding/...` |
| `routesRegistry.js` | `!/src/pages/5-qaway-hub/onboarding/**` y `.../invitar/HubInviteUserModule.jsx` → `!/src/pages/5-qaway-hub/16-Alta_y_acceso/**` |

Los imports hermanos (`./HubInviteUserModule`, `./CanvaPlanSelector`) no cambiaron.

### 8.4 Raíz del Hub

Quedó exactamente con los 2 archivos que corresponden:

```
src/pages/5-qaway-hub/
├── HubPage.jsx
└── HubPanelPage.jsx
```

### 8.5 Base de datos / SQL

Sin cambios. No se tocó `supabase/migrations/`.

---

## 9. Quinta pasada — Bootcamp integrado y carpeta externa limpiada

**Fecha:** 02-dic-2026
**Indicación del usuario:** «dame el enlace para verlo local 4100» y confirmación de que la Academy ya tiene otros respaldos.

### 9.1 Bootcamp «Cero a Despliegue» → `4-academy/3-bootcamp`

**Origen:** `C:\LEO\EMPRESAS\QAWAY LAB\1-QawayLab-Digital\4-qawayLab-Proyectos\2- Bootcam\src\pages\4-academy\bootcamp\`
(copia interna limpia, rama `main`, commit `8cc40ce`).

**Destino:** `src/pages/4-academy/3-bootcamp/`

```
src/pages/4-academy/3-bootcamp/
├── BootcampLayout.jsx          ← carcasa + botón «Volver al bootcamp»
├── BootcampHomePage.jsx        ← índice con las 7 herramientas
├── landing/BootcampLandingPage.jsx
├── calculadora/CalculadoraCostosPage.jsx
├── ficha-negocio/FichaNegocioPage.jsx
├── prompts/PromptsPage.jsx
├── links/LinksPage.jsx
├── checklist/ChecklistPage.jsx
└── dashboard/DashboardPage.jsx
```

Las 7 páginas se copiaron **sin modificar**: solo importan `react`, `framer-motion` y `lucide-react`, ya presentes en el web app. No usan imágenes externas, rutas relativas ni CSS propio.

### 9.2 Rutas registradas (8)

| Ruta | Página |
|---|---|
| `/academy/bootcamp` | Índice |
| `/academy/bootcamp/landing` | Landing de venta |
| `/academy/bootcamp/calculadora` | Calculadora de costos |
| `/academy/bootcamp/ficha-negocio` | Ficha de negocio |
| `/academy/bootcamp/prompts` | Biblioteca de prompts |
| `/academy/bootcamp/links` | Links verificados |
| `/academy/bootcamp/checklist` | Checklist del bootcamp |
| `/academy/bootcamp/dashboard` | Dashboard del bootcamp |

Se sirven **fuera de `<Layout />`** (sin navbar ni footer públicos), igual que `/epc` y `/proyectos/coravet`, porque el bootcamp trae su propio diseño oscuro de app autocontenida.

### 9.3 Registro de rutas

| Archivo | Cambio |
|---|---|
| `AppRouter.jsx` | 9 imports lazy + bloque `<Route path="academy/bootcamp">` con 7 hijos |
| `routesRegistry.js` | Nueva suite «Bootcamp "Cero a Despliegue"» dentro de la tarjeta Academy (8 subpáginas) y exclusión `!/src/pages/4-academy/3-bootcamp/**` para que no genere tarjetas `Auto-detectado` |

### 9.4 Validación en el 4100

| Comprobación | Resultado |
|---|---|
| 8 rutas del bootcamp | 200 · 0 errores de consola |
| Navegación desde el índice | 7/7 tarjetas abren su ruta |
| `hierarchicalRoutes` | 247 rutas · 8 del bootcamp · 0 rutas falsas |
| Móvil 375×812 | Sin desbordamiento horizontal en índice, landing, calculadora y dashboard |
| Dependencias nuevas | Ninguna |
| SQL | Sin cambios en `supabase/migrations/` |

### 9.5 Limpieza de `C:\LEO\EMPRESAS\Qawa Lab Proyectos`

Se verificó antes de borrar:

- **Academy externa:** `1-Qaway-Academy/` solo contenía 2 scaffolds vacíos, un script de build y `estandar_v3_adiciones.md`. Ese contenido ya está completo en `1-QawayLab-Digital\estandar_general_proyectos_web_qaway_v4.md` (65 KB, 22-sep-2026). La Academy real y más avanzada está en el Hub (`4-academy/2-qawaylab-app-academy-real` con `.git` propio).
- **Bootcamp externo:** las 7 páginas eran **idénticas byte a byte** (SHA-256) a la copia interna. Su repo tenía todo el working tree sin trackear.
- **Transcripción externa:** los 33 archivos eran **idénticos byte a byte** a la copia interna.
- **`4-Landign Dental/`:** carpeta vacía; la copia interna tiene 20 elementos.

| Elemento | Acción |
|---|---|
| `1-Qaway-Academy/` | Eliminado (redundante con el estándar v4) |
| `2026-07-09_1-Qaway-Academy.zip` (47.1 MB) | Movido a `1-QawayLab-Digital\BACKUPS\` como red de seguridad |
| `2- Bootcam/` | Eliminado (idéntico al interno y ya integrado en el web app) |
| `3-Proyecto transcripción/` | Eliminado (idéntico al interno) |
| `4-Landign Dental/` | Eliminado (vacío) |
| `C:\LEO\EMPRESAS\Qawa Lab Proyectos\` | Eliminada (quedó vacía) |

Se conservan intactos:

- `1-QawayLab-Digital\4-qawayLab-Proyectos\2- Bootcam` (fuente limpia y trackeada)
- `1-QawayLab-Digital\4-qawayLab-Proyectos\3-Proyecto transcripción`
- `1-QawayLab-Digital\4-qawayLab-Proyectos\4-Landign Dental`
- `1-QawayLab-Digital\2-qawaylab-app-academy-real`
- `1-QawayLab-Digital\2-qawaylab-academy_2026-08-02.zip`

### 9.6 Base de datos / SQL

Sin cambios. No se tocó `supabase/migrations/`.
