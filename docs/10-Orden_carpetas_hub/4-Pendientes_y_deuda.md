# 4. Pendientes y deuda — Orden de carpetas del Hub

**Fecha:** 02-dic-2026
**Regla:** no se ejecuta ninguna de estas acciones hasta terminar de ordenar todas las carpetas. Quedan registradas para no perderlas.

---

## 1. Nomenclatura de landings del Hub

| # | Deuda | Detalle | Coste de resolver |
|---|---|---|---|
| 1 | Quitar números de `8-landings/0-hub/` | Pasar de `0-hub/3-inventario/` a `0-hub/inventario/`. El número duplica el orden que ya vive en `INITIAL_APPS` / `app_catalog`. | Editar 2 archivos: `AppRouter.jsx` (import) y `routesRegistry.js` (exclusión glob). |
| 2 | `0-hub/3-inventario/index.js` | Re-export que **no importa nadie**. | Borrar 1 archivo. |
| 3 | `MondayInventarioLandingPage.jsx` | "Monday" es la referencia de diseño, no el producto. Renombrar a `InventarioLandingPage.jsx`. | Renombrar archivo + 1 línea de `AppRouter.jsx`. |
| 4 | Falta el resto de landings de apps | Solo existe la de `inventario`. Faltan `crm`, `agenda`, `tienda`, `academia`, `marketing`, `analitica`, `integraciones`, `gestor_proyectos`. | Crear contenido, no es ordenamiento. |

**Regla acordada para las próximas:**

```
Landing de app del Hub -> src/pages/8-landings/0-hub/<slug>/
Landing independiente  -> src/pages/8-landings/<n>-<nombre>/
```

---

## 2. Directorio `/landings`

| # | Deuda | Detalle |
|---|---|---|
| 5 | Tarjetas con `path: '#'` | Las 6 tarjetas de `8-landings/LandingsPage.jsx` no enlazan a ninguna landing real. |
| 6 | Inventario no listado | La landing de inventario no aparece como tarjeta en `/landings` (sí está en `routesRegistry`). |

---

## 3. Router

| # | Deuda | Detalle |
|---|---|---|
| 7 | 4 definiciones duplicadas de `/hub/notificaciones` | `AppRouter.jsx` líneas ~453, 457, 461, 465. Gana la última; conviene dejar una sola. |

---

## 4. Apps huérfanas o duplicadas dentro de `5-qaway-hub`

| # | Carpeta | Observación |
|---|---|---|
| 8 | `9-qawaylab-clinica` | Sin revisar; posible app sin uso. |
| 9 | `6-qawaylab-theme` | Sin revisar. |
| 10 | `13-Crador Actas` | Nombre con espacio y typo; sin revisar. |
| 11 | `11-gestor-de-proyectos` vs `13-Gestor_Proyectos` | Duplicado; el segundo tiene su propia copia de iconos. |
| 12 | `Nueva carpeta*`, `aplicaciones`, `planes`, `suscripciones` | Carpetas sin destino claro; revisar en su turno. |

---

## 5. Documentación y git

| # | Deuda | Detalle |
|---|---|---|
| 13 | `docs/` sigue trackeada | `.gitignore` línea 24 la lista, pero `git check-ignore` da exit 1. Para que el ignore surta efecto: `git rm -r --cached docs` (conserva archivos en disco). |
| 14 | `dist/` trackeado | No está en `.gitignore` y tiene 1260 archivos en git. Decidir si se destrackea o se mantiene como artefacto de despliegue. |
| 15 | Bitácora histórica con ruta vieja | `13-Gestor_Proyectos/docs/9-Credenciales-y-auditoria/9.2-Ejecucion-y-verificacion.md:87` menciona `0-SOLUCIONES/`. Se dejó intacta por ser registro histórico. |

---

## 6. Fuera de alcance de esta iniciativa

- Cambios de base de datos o migraciones SQL: **ninguno**.
- Renombrado de componentes React: solo el punto 3.
- Rediseño de landings: no se tocó ningún estilo ni imagen.

---

## 7. Detectado en la segunda pasada (archivos sueltos)

| # | Deuda | Detalle |
|---|---|---|
| 16 | `qaway-confirmacion-correo.html` | Quedó en la raíz de `5-qaway-hub`. No lo referencia el código; probablemente es la plantilla de correo cargada en Supabase Auth. Confirmar antes de moverlo o borrarlo. |
| 17 | `onboarding/OnboardingPage.jsx` (9.7 KB) | Archivo huérfano: no lo importa nadie. El onboarding real es `onboarding/HubOnboardingPage.jsx`. Decidir si se archiva o se elimina. |
| 18 | Nombres `HubSuper*` | Los 10 módulos del panel ya están agrupados en `panel/`, pero conservan el prefijo `HubSuper`. Renombrar es una deuda de nomenclatura para cuando terminen de ordenarse las carpetas. |
| 19 | Refactor en curso de `13-Gestor_Proyectos` | Hay archivos borrados/movidos sin commitear (`edtPmbokModel.ts` pasa de `modules/` a `shared/cronograma-core/`). No es de esta iniciativa; se dejó intacto. Provocó un 404 transitorio en Vite que se resolvió reiniciando el servidor. |

**Ya resuelto en esta pasada:** los 4 planes de diseño y el documento de aislamiento CSS salieron de `pages/`; la raíz del Hub pasó de 21 archivos a 3; y las 15 tarjetas `Auto-detectado` desaparecieron del registro de rutas.

---

## 8. Tercera pasada — documentación obsoleta eliminada

| # | Estado | Detalle |
|---|---|---|
| 20 | ✅ Resuelto | `docs/12-Plan_diseno_por_fases/` eliminado: ya no es la forma vigente de corregir la app. |
| 21 | ✅ Resuelto | `docs/1-core/aislamiento-css-hub.md` eliminado por el mismo motivo. |
| 22 | ✅ Resuelto | `docs/12-Plan_diseno_por_fases/5-Plan_diseno_v4.xlsx` se eliminó en cuanto se cerró Excel. La carpeta ya no existe. |

**Decisión abierta (propuesta):** agrupar `onboarding/`, `invitar/` y la plantilla `qaway-confirmacion-correo.html` en una sola carpeta de «alta y acceso» que alimenta a todas las apps. Ver opciones planteadas; no ejecutado aún.

---

## 9. Cuarta pasada — carpeta `16-Alta_y_acceso`

| # | Estado | Detalle |
|---|---|---|
| 16 | ✅ Resuelto | `qaway-confirmacion-correo.html` salió de la raíz del Hub y vive en `16-Alta_y_acceso/plantillas/`. Sigue siendo plantilla de Supabase Auth (no la importa el código). |
| 17 | ✅ Resuelto | `onboarding/OnboardingPage.jsx` (huérfano) eliminado. El onboarding oficial sigue en `16-Alta_y_acceso/onboarding/HubOnboardingPage.jsx`. |
| 23 | ✅ Resuelto | `onboarding/` e `invitar/` agrupados en `16-Alta_y_acceso/`. Las rutas `/onboarding` y `/hub/invitar` no cambiaron. |
| 18 | ⏳ Pendiente | Nombres `HubSuper*` de los 10 módulos del panel: siguen en `panel/`. Renombrar cuando se ordenen el resto de carpetas. |

**Raíz del Hub:** ya solo contiene `HubPage.jsx` y `HubPanelPage.jsx`, como se buscaba.

---

## 10. Quinta pasada — Bootcamp en `4-academy/3-bootcamp`

| # | Estado | Detalle |
|---|---|---|
| 24 | ✅ Resuelto | Bootcamp «Cero a Despliegue» integrado en `src/pages/4-academy/3-bootcamp/` y servido en `/academy/bootcamp` (+7 herramientas). |
| 25 | ✅ Resuelto | `routesRegistry.js`: suite Bootcamp registrada a mano; se excluyó la carpeta del escáner para no duplicar tarjetas `Auto-detectado`. |
| 26 | ✅ Resuelto | `C:\LEO\EMPRESAS\Qawa Lab Proyectos` eliminada: Academy externa redundante, Bootcamp y transcripción idénticos a la copia interna, Landign Dental vacía. |
| 27 | ⏳ Pendiente | El ZIP `2026-07-09_1-Qaway-Academy.zip` quedó en `1-QawayLab-Digital\BACKUPS\` (47.1 MB). Se puede borrar cuando el usuario confirme que no lo quiere conservar. |
| 28 | ⏳ Pendiente | El bootcamp conserva textos de contacto de ejemplo (`wa.me/51999999999`) en la landing. Reemplazar por el número real antes de publicar. |
| 29 | ⏳ Pendiente | Algunas páginas del bootcamp guardan en `localStorage` con claves propias; conviene revisar aislamiento si en el futuro conviven varias copias del bootcamp. |

---

## 11. Sexta pasada - Academy y raíz de QAWAY LAB

Detalle completo en `5-Academy_backend_y_raiz.md`.

| # | Estado | Detalle |
|---|---|---|
| 30 | ⏳ Pendiente | Academy en arranque: el proyecto `Qaway-Academy` (`jkstekoaiwdjpivkrsil`) existe y está en estado `COMING_UP`; el DNS ya resuelve y la API devuelve 521 mientras levanta. No está borrado. El código de `2-qawaylab-app-academy-real` es el vigente, pero sin backend no hay login ni catálogo. Opciones A/B/C/D en el documento 5. |
| 31 | ⏳ Pendiente | `5-Backups\git-backup-2026-06-30.zip` (962.7 MB): copia del `.git` antiguo (26 656 entradas, `HEAD` en `feature/sistemas-hover-reveal`, sin remoto). Historial superado. Candidato a borrado tras confirmación. |
| 32 | ⏳ Pendiente | `nul` en la raíz: artefacto Windows de 0 bytes, ya ignorado en `.gitignore`. Borrado trivial. |
| 33 | ⏳ Pendiente | `.env` (955 B, solo marca; claves de proyecto vacías) y `.gitignore` (574 B) en la raíz: sin uso real porque el web lee su propio `.env` y en esa raíz no hay `.git`. Decidir si se conservan como plantilla o se eliminan. |
| 34 | ✅ Resuelto | El proyecto `Qaway-Academy` (`jkstekoaiwdjpivkrsil` ) pasó a `ACTIVE_HEALTHY`: `/rest/v1/courses` devuelve 15 cursos y `/academy/app/*` vuelve a cargar catálogo. No hubo que recrear esquema LMS en la BD principal. |

---

## 12. Séptima pasada - `2-Agentes` (revisión de app)

Detalle completo en `6-Revision_2-Agentes.md`. La app **sí es la real** y está montada en `/hub/agentes`; se corrigió un único error de código (import de `User`) y todo lo demás queda registrado como deuda.

| # | Estado | Detalle |
|---|---|---|
| 35 | ✅ Resuelto | `AgentesHubPage.tsx` usaba `icon: User` sin importarlo desde `lucide-react` → `ReferenceError: User is not defined` y pantalla de «Algo salió mal». Se añadió `User` al import. `/hub/agentes` verificado en 4100: HTTP 200, h1 `Agentes Studio`, 23 botones, 10 pestañas sin crash, 375 px sin overflow. El bug venía del commit `9ce7328d2` (22-sep-2026); los tests no lo detectaban porque no importan `AgentesHubPage`. |
| 36 | ⏳ Pendiente | `AppRouter.jsx` líneas 635-642: dos `<Route>` para `/hub/agentes` (`hub/agentes` y `/hub/agentes`). React Router usa la primera; unificar en una sola ruta con slash inicial. |
| 37 | ⏳ Pendiente | `routesRegistry.js`: `/hub/agentes` aparece como tarjeta `Auto-detectado` en el Hub (no tiene suite curada). Excluir el módulo del glob y registrar una entrada manual con `access: 'pro'`, igual que Bootcamp/onboarding. |
| 38 | ⏳ Pendiente | `routesRegistry.js` expone `/sistemas-digitales/agentes-ia/agentesia`, ruta que no existe en `AppRouter` (da 404). Es entradas `Auto-detectado` derivada de `src/pages/...`; eliminarla o redirigirla a `/sistemas-digitales/agentes-ia`. |
| 39 | ⏳ Pendiente | Sin sesión, `GET /rest/v1/tenants` devuelve **401** y la app cae a modo local (datos demo). La tarjeta del Hub dice `access: 'pro'` pero la ruta no tiene `HubAccessGuard`. Decidir: aplicar guard o dejar acceso demo documentado. |
| 40 | ⏳ Pendiente | `1-agente-supabase/agentConfig.ts` y `tools.ts`: archivos Referencia con imports desde paquete `@qaway/agent-kit` que no existe en el repo. No se usan en runtime; mover a `docs/` o eliminar si no se reinstalla el paquete. |
| 41 | ⏳ Pendiente | `_docs` y `_privado` de los 5 sub-agentes con `.gitignore` propio: no versionados. Son documentación de diseño y secretos de ejemplo; conservar en disco, no subir a Git sin revisar. |
| 42 | ⏳ Pendiente | Estructura `2-Agentes` conserva numeración de carpeta (`1-agente-…` a `5-agente-…`) y sueltos en raíz. Queda para el reorden final, junto al resto de carpetas numeradas del Hub. |
