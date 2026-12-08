# 3. Cambios y Validación — Estándar de Creación de Apps del Hub

**Fecha:** 2026-12-02

---

## 1. Documentación publicada

* `docs/13-Estandar_creacion_apps_hub/1-Diagnostico.md`
* `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md`
* `docs/13-Estandar_creacion_apps_hub/3-Cambios_y_validacion.md`

---

## 2. Checklist obligatorio antes de entregar cualquier app nueva

- [ ] **Cero parches en plan ni ejecución:** todo el plan y los cambios aplicados resuelven causas raíz estructurales (sin soluciones temporales/superficiales, shims de transición, `@ts-nocheck`/`any` nuevos, fallbacks que oculten errores o arreglos de frontend para tapar datos faltantes en BD).
- [ ] `npx tsc -b` sin errores manteniendo `"strict": true`, `"noUncheckedIndexedAccess": true` y `"exactOptionalPropertyTypes": true` (cero parches ni relajación de reglas; los módulos JS/JSX del shell padre se tipan en `src/declarations.d.ts` y `tsconfig.json` no referencia `tsconfig.node.json` inexistente si el `vite.config` vive en la raíz).
- [ ] `src/validations/*` conectados directamente en los servicios de persistencia (`upsert*`, `syncAll*`, `guardar*`, `save*`) para bloquear payloads inválidos antes de escribir en Supabase o `localStorage`.
- [ ] Inventario completo cruzando **menú/router vs. `src/modules/`** (0 módulos omitidos: automatizaciones, tareas, mensajes, etc.), **1 módulo = 1 slug propio en URL** (`/hub/<app>/<modulo>` en `src/config/routes.ts` sincronizado con React Router), nombres uniformes `<modulo>/<Modulo>View.tsx` con subcarpeta `views/` en todo módulo y `viewMode` configurado (mostrando el `ViewSwitcher` a la derecha solo cuando tiene 2+ vistas; oculto cuando tiene 1 sola).
- [ ] `src/tests/moduleCoverage.test.ts` en verde (100% de módulos en `src/modules/` registrados en `MODULE_VALIDATORS`).
- [ ] Cero shims temporales (`from './*'`) apuntando a duplicados de `shared/`.
- [ ] Cero archivos sin consumidores (`0` imports) ni tests duplicados en `src/modules/`.
- [ ] CSS 100% encapsulado bajo prefijo raíz único e importado vía `lazy()` en `src/router/AppRouter.jsx`.
- [ ] Shell, **mismo contenedor padre (`WorkspaceShell`) con sangría/padding idéntico en el 100% de módulos**, cabecera superior del Sidebar (logo + nombre) como botón único de Inicio, tipografía uniforme según los tokens de esa app (`src/shared/`, sin mezclar fuentes fuera de su sistema tipográfico) y **escala CSS universal** alineada a los mínimos de `13-Gestor_Proyectos` (`h1` 24px/800, subtítulo 13.5px, tarjeta `h2` 14.5px/700, subtítulo tarjeta 12px, `.btn` 13px/600, vistas 12.5px/600, `th` 12px/700, celda 12.5px), sin `text-[10px]`/`text-[11px]`.
- [ ] **Respeto de Vistas Web, Panel Interno y Modo Dual:** vistas públicas/web/catálogos/reservas conservan su layout web intacto (sin forzarlas a sidebar/panel administrativo); el panel interno aplica solo en rutas administrativas (`/panel`, `/admin`); si la app aún opera de forma independiente, conserva `index.html`, `src/main.tsx`, `src/App.tsx` y `.env` operativos junto a `*AppPage.jsx` (`lazy()`), con helpers de rutas duales en `src/config/routes.ts` (`/hub/<app>/...` y `/`).
- [ ] Sidebar con atribución oficial `Sistema creado por Qaway Lab · Derechos reservados` bajo `Configuración`, y **el 100% de módulos (incluido Mensajes)** con `ModuleHeader` y `<footer className="footer">` **acoplado dentro de la cápsula del contenido** (no barra suelta pegada abajo, con contador dinámico `Mostrando X–Y de Z registros` + botones de acción como `Ver Detalle`).
- [ ] Cualquier desviación visual, de shell o de tipografía frente a `13-Gestor_Proyectos` fue alertada explícitamente al usuario con plan de unificación progresiva (prohibido reportar `Cumple ✅` si persisten inconsistencias).
- [ ] Tablas en Supabase con prefijo propio (`<app>_<entidad>`, catálogos `<app>_<entidad>_c`), `empresa_id` + `created_at`/`updated_at` (trigger) + `is_deleted`/`activo`, índices `UNIQUE` parciales, `ENABLE ROW LEVEL SECURITY` estricto `TO authenticated` y **cero acceso a `anon`**.
- [ ] Eliminados todos los archivos y carpetas residuales de módulos iniciales/en desuso (conservando solo carpetas con imágenes de modelo visual), habiendo consultado al usuario si existían módulos no incorporados o archivos relevantes con duda.
- [ ] Barrido final de seguridad completado: **0** claves, contraseñas, tokens, `service_role` ni credenciales hardcodeadas en el código o listas para ir a producción (cualquier hallazgo informado al usuario para decidir).
- [ ] `docs/` en `.gitignore`, sin `doc/` ni `doc2/`, y `dist/` libre de `.md` (`find dist -name "*.md"` vacío) y sin rutas absolutas (`grep -al "Users" dist/assets/*.js` vacío).

---

## 3. Evidencia obligatoria de cierre (prohibido decir "ya está" sin pruebas)

Ningún agente puede cerrar un saneamiento o estandarización diciendo solo "ya está". Debe entregar en su respuesta final **verificación real ejecutada en código**:

1. **Tabla de cobertura 100% módulo por módulo** (cruzando Menú/Router ↔ `src/modules/<modulo>/<Modulo>View.tsx` ↔ `routes.ts` ↔ `MODULE_VALIDATORS`).
2. **Verificación real de estilos, tipografía, iconos y tokens desde `src/shared/`:**
   - Resultado de búsqueda (`grep` / `Select-String`) en `src/modules/` y `src/components/` confirmando:
     * **0** declaraciones `font-family` ad-hoc fuera de `src/shared/` (todos heredan la tipografía única definida en `src/shared/`).
     * **0** desviaciones respecto al sistema tipográfico declarado en `src/shared/` de esa app: el `grep` de clases de fuente (`font-mono`, `font-serif`, `font-[...]`, `font-family`) en `src/modules/` y `src/components/` debe confirmar que **todo** uso corresponde intencionalmente a los tokens de esa app (sin residuos accidentales como `font-mono` en teléfonos o fechas cuando la app usa `--font-sans`).
     * **0** iconos UI hechos con `<svg>` sueltos en lugar de la librería estándar (`lucide-react`; `<svg>` inline solo permitido en gráficas/sparklines o logos).
     * **0** archivos CSS con selectores globales sueltos (`body`, `html`, `*`, `h1`, `button`) fuera del prefijo raíz de la app.
     * **0** módulos con estilos/paletas paralelos sin usar los tokens/clases de `src/shared/`.
3. **Verificación de vistas compartidas, código limpio y secretos:**
   - **0** vistas duplicadas entre módulos ni imports cruzados entre módulos hermanos (todo lo compartido en `src/shared/`).
   - **0** carpetas/archivos residuales de módulos iniciales en desuso (solo se conservan carpetas de imágenes de modelo; cualquier módulo no incorporado o archivo dudoso fue consultado al usuario).
   - **0** claves, contraseñas, tokens o credenciales hardcodeadas en el código (resultado del barrido final de seguridad reportado).
4. **Compilación y candado:** `npx tsc -b` (0 errores) y `moduleCoverage.test.ts` en verde.

---

## 4. Checklist adicional obligatorio desde el 2026-12-08 (seguridad de tablas)

> Fuente normativa: `4-Adenda-2026-12-08-seguridad-de-tablas.md`. Aplica a toda app, nueva o existente.

- [ ] Predicado de cada política revisado (no basta `RLS = true`).
- [ ] 0 políticas `USING (true)` / `WITH CHECK (true)` en tablas operativas.
- [ ] Políticas separadas por operación; `ALL` solo para admin.
- [ ] Columnas de privilegio (`role`, `is_admin`, `plan`, `tenant_id`) bloqueadas por trigger.
- [ ] `INSERT` de pagos/órdenes con trigger que sobrescribe monto, moneda y estado.
- [ ] Llaves de idempotencia (`UNIQUE` + `ON CONFLICT`) en inscripción, certificado, pago y webhook.
- [ ] `CHECK` numéricos y de rango además de los enums de estado.
- [ ] `updated_at` + trigger en el 100% de tablas operativas.
- [ ] `src/validations` conectado en el 100% de rutas de escritura.
- [ ] Pruebas negativas ejecutadas y registradas (ataque → rechazo).
- [ ] Desviaciones conscientes (ej. `tenant_id` nullable) documentadas con motivo.

**Prohibido cerrar como `[EJECUTADO Y VALIDADO]` si algún ítem queda sin evidencia.**
