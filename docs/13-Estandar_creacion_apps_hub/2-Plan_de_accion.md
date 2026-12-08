# 2. Estándar Oficial de Creación de Apps en Qaway Hub (Desde Cero)

**Fecha:** 2026-12-02  
**Aplica a:** Toda app nueva creada dentro de `src/pages/5-qaway-hub/<N>-<Nombre_App>/` y al saneamiento de apps existentes.  
**Marco de referencia oficial:** `src/pages/5-qaway-hub/13-Gestor_Proyectos/` (app modelo en orden de carpetas, shell, tipografía, tokens visuales y cobertura).  
**Regla de alcance para agentes (SOLO LECTURA aquí):** `docs/13-Estandar_creacion_apps_hub/` es únicamente guía de lectura. Ningún agente de una app debe limpiar, mover ni auditar esta carpeta ni otras apps del Hub; cada agente trabaja **exclusivamente dentro de la carpeta de su propia app** y crea/actualiza su propio `docs/` (con diagnóstico y plan antes de ejecutar).  
**Regla de Cero Parches (Planificación y Ejecución):** **Ningún plan se plantea ni se ejecuta con parches** (prohibido proponer o aplicar soluciones temporales, superficiales, shims de transición, `any` / `@ts-ignore` / `@ts-nocheck` nuevos, timeouts inflados, fallbacks que oculten fallos, CSS `!important` de emergencia o arreglos de frontend para tapar datos/esquemas faltantes en BD). Todo diagnóstico, plan y código debe resolver la **causa raíz estructural** desde el primer intento.

---

## 1. Estructura obligatoria de carpetas al nacer

```text
<N>-<Nombre_App>/
├── AGENTS.md                        # Reglas propias, alcance y candado de cobertura 100%
├── <NombreApp>Page.jsx              # Punto de entrada lazy() registrado en AppRouter.jsx
├── docs/                            # ÚNICA carpeta documental (siempre en .gitignore; nunca doc/ ni doc2/)
│   ├── 0-INDICE-Y-BITACORA.md
│   └── 1-Arquitectura_inicial/
│       ├── 1-Diagnostico.md
│       ├── 2-Plan_de_accion.md
│       └── 3-Cambios_y_validacion.md
├── supabase/
│   └── migrations/                  # Solo SQL ya ejecutado y validado (YYYYMMDDHHMMSS_nombre.sql)
└── src/
    ├── App.tsx                      # Shell único: Sidebar + Topbar + Keep-Alive + ErrorBoundary
    ├── config/                      # Slugs canónicos, rutas, navegación y constantes (fuera de App.tsx)
    │   ├── routes.ts
    │   └── navigation.ts
    ├── validations/                 # Esquemas tipados (1 por módulo + MODULE_VALIDATORS)
    │   └── index.ts
    ├── shared/                      # Única fuente de verdad transversal dentro de la app
    │   ├── styles/                  # CSS unificado bajo prefijo raíz único (ej. .mi-app-v1)
    │   ├── shell/                   # Header, Filters, Tabs, SaveHistoryToolbar, useModoSync, FichaShell
    │   └── table-engine/            # Motor único de columnas, filtros y ordenamiento
    ├── services/                    # Clientes Supabase (dedup in-flight, Promise.all, caché por recurso)
    │                                # y adaptadores hacia librerías superiores (14-Librerías / sessionCache)
    ├── components/                  # Componentes globales del shell (Topbar, Sidebar, modales globales)
    ├── modules/                     # 1 carpeta limpia por módulo de negocio (ej. pipeline/, tareas/, mensajes/)
    │   └── <modulo>/                # Nombre en kebab-case igual al slug/menú (ej. pipeline/)
    │       ├── <Modulo>View.tsx     # Orquestador único del módulo (shell + estado viewMode listo)
    │       ├── <modulo>.css         # Opcional: solo estilos propios bajo prefijo raíz
    │       └── views/               # Obligatoria en TODO módulo (aunque hoy tenga 1 sola vista)
    └── tests/                       # Pruebas unitarias + moduleCoverage.test.ts (candado 100%)
```

---

## 2. Reglas de Nomenclatura y Rutas (`src/config/`)

1. **Slug propio obligatorio por módulo (`1 módulo = 1 slug`):**
   * **Cada módulo debe tener su propio slug canónico único en la URL** (`/hub/<app>/<modulo>` y `/hub/<app>/<modulo>/elemento/:id`), sincronizado con React Router y el historial del navegador (para navegación directa, recarga de página y botón Atrás).
   * **Prohibido** dejar módulos solo como estado interno sin URL propia o compartir el mismo slug entre dos módulos distintos.
   * **Slugs de dominio, nunca de librería ni versión:** prohibido incluir nombres técnicos internos o sufijos de clonación en rutas o archivos (`/gantt/`, `tareas2`, `reuniones2`, `ModuloV2`).
2. **Cero rutas hardcodeadas en vistas:**
   * Todas las URLs y helpers (`buildElementDetailUrl`, `resolveModuleFromPath`, `MODULE_LABELS`) viven en `src/config/routes.ts` y `src/config/navigation.ts`.
3. **Uniformidad estricta Módulo ↔ Carpeta ↔ Archivo:**
   * Si un módulo se llama `pipeline` (o `automatizaciones`, `tareas`, `mensajes`), su carpeta es `src/modules/pipeline/` y su archivo principal es `PipelineView.tsx` (`<Modulo>View.tsx` en PascalCase). Prohibido que un módulo se llame distinto en el menú, en la ruta y en el archivo.
   * **Subcarpeta `views/` obligatoria y `viewMode` preparado en todo módulo:**
     * Para mantener orden 100% uniforme, **todo módulo** incluye su subcarpeta `src/modules/<modulo>/views/` (tenga hoy 1 vista o varias) y deja configurado su estado `viewMode` en `<Modulo>View.tsx` para poder sumar nuevas vistas en el futuro sin reestructurar el módulo.
     * **Regla de visibilidad del selector de vistas (`ViewSwitcher` a la derecha de la barra de herramientas):**
       * Si el módulo tiene **1 sola vista**, el selector de vistas **NO se muestra** en pantalla.
       * Si el módulo tiene **2 o más vistas**, las pestañas de vista (ej. `General`, `Lista`, `Kanban`, `Calendario`) **aparecen automáticamente** alineadas a la derecha de la fila de herramientas, siguiendo el patrón visual de `13-Gestor_Proyectos`.
   * **Regla estricta de dónde vive cada vista:**
     * **Vista compartida entre 2 o más módulos** (ej. el mismo Calendario, Kanban o Tabla base): vive **una sola vez en `src/shared/`**. **Prohibido** copiar el mismo archivo en varios módulos o que un módulo importe vistas desde otro módulo hermano.
     * **Vista propia y distinta de un único módulo** (ej. un calendario con franjas horarias exclusivo de Agenda): vive dentro de `src/modules/<modulo>/views/`.
4. **Saneamiento previo en apps existentes sin `src/modules/` uniforme:**
   * Si la app tiene módulos dispersos entre `pages/`, `components/` o `views/` con nombres disparejos, **primero** se inventaría el **100% de las pantallas del menú lateral y del router** (incluyendo automatizaciones, tareas, mensajes, configuración, etc.) y se uniformizan bajo `src/modules/<modulo>/<Modulo>View.tsx` antes de aplicar cambios transversales. Así ningún agente puede "olvidar" módulos ocultos fuera de `src/modules/`.

---

## 3. Aislamiento Visual, Unificación de Diseño y CSS Scoped

1. **Marco de referencia visual oficial (`13-Gestor_Proyectos`):**
   * Toda app del Hub toma como referencia de diseño, shell (Sidebar + Topbar + barra de herramientas), densidad de tablas/tarjetas y jerarquía visual a `src/pages/5-qaway-hub/13-Gestor_Proyectos/` (`src/App.tsx`, `src/components/Sidebar.tsx`, `src/components/Topbar.tsx`, `src/shared/project-shell/`, `src/shared/workspace.css`).
   * **Aislamiento no significa diseño libre:** encapsular CSS evita colisiones técnicas, pero **no autoriza** a que cada app invente un shell, paleta o tipografía incompatibles con el resto del Hub.
   * **Contenedor único de módulo (`WorkspaceShell`) y sangrías idénticas al 100%:**
     * **Prohibido** que cada módulo defina su propio `padding`, `max-width` o `mx-auto` (que provoca que un módulo quede centrado con sangría gigante y otro pegado al borde). Todos los módulos deben renderizarse dentro del **mismo contenedor padre en `src/shared/`**, garantizando sangría izquierda/derecha, ancho útil y espaciado vertical idénticos.
     * **Cabecera y footer en el 100% de los módulos (sin excepciones):** todos los módulos —incluyendo bandejas como Mensajes— usan el `ModuleHeader` uniforme y el `<footer className="footer">` oficial.
   * **Cabecera superior del Sidebar como botón único de Inicio:** toda el área superior del Sidebar (logo + nombre de la app, ej. `qaway · GESTOR DE PROYECTOS`) se comporta como un único botón/enlace clicable que navega al módulo de inicio de la app.
   * **Pie obligatorio del Sidebar (atribución Qaway Lab):** debajo del acceso fijo a `Configuración` en `Sidebar.tsx` (en modo expandido), toda app debe incluir la leyenda institucional: `Sistema creado por Qaway Lab · Derechos reservados`.
   * **Footer funcional acoplado a la cápsula del workspace (`<footer className="footer">`):**
     * **Integrado dentro de la cápsula blanca principal del módulo** (bajo la tabla, tablero o gráficos, con `border-top` sutil y esquinas inferiores integradas al contenedor), **NO** como una barra rectangular suelta pegada al borde inferior de la ventana.
     * **Izquierda:** contador dinámico de registros visibles vs. totales (`Mostrando X–Y de Z registros`).
     * **Derecha:** acciones rápidas del módulo (ej. botón `Ver Detalle` para abrir/cerrar el drawer/ficha del registro seleccionado y, cuando aplique, acción de cierre/publicación del módulo), dejando resguardo visual frente al botón flotante del asistente/Copilot.
2. **Unificación tipográfica y escala universal desde CSS (`src/shared/styles/`):**
   * **Definición única por CSS (prohibido ajustar vista por vista):** toda la jerarquía de tamaños, pesos y line-height se define **una sola vez** como tokens y clases base en `src/shared/` bajo el prefijo raíz de la app. Ningún módulo puede poner `text-[10px]`, `text-[11px]`, `text-3xl` ni `font-size` inline sueltos para romper la escala.
   * **Si una app usa otra fuente (`font-family`):** solo cambia la variable raíz `--font-sans` en `src/shared/`, pero **mantiene como mínimo visual obligatorio** la escala y pesos oficiales de `13-Gestor_Proyectos`:
     | Elemento | Tamaño (`font-size`) | Peso (`font-weight`) | Referencia GP |
     |---|---|---|---|
     | Título de módulo (`h1`) | `24px` | `800` | `Resumen · ...` / `Cronograma · ...` |
     | Párrafo / subtítulo de módulo (`p`) | `13.5px` | `400` | `Visión ejecutiva consolidada...` |
     | Título de tarjeta / panel (`h2`) | `14.5px` | `700` | `Avance por componente` |
     | Párrafo / subtítulo de tarjeta (`p`) | `12px` (mín. legible) | `400` | `Porcentaje de cumplimiento real...` |
     | Botones principales y secundarios (`.btn`) | `13px` | `600` | `Exportar`, `Agregar Componente` |
     | Botones de cambio de vista | `12.5px` | `600` (`700` activo) | `General`, `Lista`, `Kanban`, `Calendario` |
     | Encabezados de columna de tabla | `12px` | `700` | `COMPONENTE / PRODUCTO` |
     | Contenido / celdas de tabla | `12.5px` | `400–500` | Filas de tabla (`11.5px` / `700` solo badges) |
   * **Consistencia con la tipografía elegida por la app:** cada app respeta la(s) familia(s) tipográfica(s) definida(s) en sus tokens (`src/shared/`, ej. `--font-sans` con `Inter`), aplicándola de forma **uniforme** en todas sus vistas y datos de negocio (sin mezclar fuentes secundarias ad-hoc en celdas, teléfonos o títulos donde no corresponda al sistema tipográfico de esa app). Tampoco dejar `ModuleHeader` con tamaños mayores a `24px` si la escala de la app sigue el estándar GP.
3. **Prefijo único raíz por app (CSS Scoped):** todo el CSS de la app va encapsulado bajo su propia clase raíz (ej. `.crm-v1`, `.inv-v1`, `.gp-v1`). **Prohibido** usar selectores globales sueltos (`body`, `html`, `*`, `h1`, `button`).
4. **Carga perezosa (`lazy()`):** toda app se importa con `lazy()` en `src/router/AppRouter.jsx` para que su CSS y JS solo carguen al entrar a su ruta.
5. **Sin dependencias visuales cruzadas:** prohibido importar CSS de la web pública o de otra app del Hub; los tokens visuales del marco de referencia se adoptan/replican dentro de `src/shared/` de la propia app bajo su prefijo raíz.
6. **Obligación de alerta proactiva para agentes (prohibido decir "todo está bien" ante desviaciones):**
   * Si una app o módulo presenta un shell distinto al marco de referencia, tipografías mezcladas, falta de CSS encapsulado o estilos inline dispares, **el agente debe reportarlo explícitamente como hallazgo/desviación** (nunca marcar `Cumple ✅`) y proponer un plan de unificación progresiva para aprobación del usuario.

### 🧩 Respeto de Vistas Web, Panel Interno y Modo Dual (Apps del Hub)

* **Vistas tipo web intactas (no forzar web a panel):** Las pantallas públicas, portadas, flujos de reserva, catálogos o vistas tipo web mantienen su diseño y layout web original. **Prohibido** encerrarlas en un sidebar lateral, topbar administrativo o cápsula de módulos cuando la app no sea un panel en esas vistas.
* **Panel interno únicamente donde corresponde:** Solo los módulos o rutas administrativas internas (ej. `/panel`, `/admin`) usan estructura de panel de control, respetando el diseño propio de la app.
* **Modo independiente intacto (cuando la app aún vive como app separada):** Conservar `index.html`, `src/main.tsx`, `src/App.tsx` y `.env` operativos para poder usar o vender la app por separado (`npm run dev`), además de su punto de montaje en el Hub (`*AppPage.jsx` vía `lazy()` en `AppRouter.jsx`). No eliminar estos archivos sin autorización explícita.
* **Rutas duales:** Toda navegación interna debe usar helpers en `src/config/routes.ts` que soporten tanto el prefijo del Hub (`/hub/<app>/...`) como la raíz independiente (`/`).

---

## 4. Composición, `shared/` y Capa Superior (`14-Librerías` / Hub)

1. **Prohibido duplicar JSX o clonar módulos:**
   * Si una tabla, Kanban, calendario o ficha se usa en más de un módulo, se extrae a `src/shared/` o se inyecta mediante **composición por `render prop`** (`renderEmbeddedTable={() => ...}`).
   * Prohibido crear shims temporales de re-exportación dentro de `src/modules/*`; los imports apuntan directo a `src/shared/`.
2. **Frontera con utilitarios superiores (`14-Librerías`, sesión, catálogo del Hub):**
   * Ningún módulo (`src/modules/*`) importa directo de `../../../../../` ni de `14-Librerías`.
   * Toda conexión hacia servicios o librerías compartidas del Hub entra **exclusivamente por `src/services/`** (adaptador único).

---

## 5. Datos, Supabase, Guardado Manual y Undo/Redo

1. **Patrón único de sincronización (`useModoSync` + `SaveHistoryToolbar`):**
   * Toda mutación en vistas principales, subvistas, drawers y fichas de detalle (`FichaElementoView`) respeta `useModoSync()`.
   * En modo `manual`, **nada sube a Supabase hasta pulsar Guardar** (excepto eliminaciones con confirmación explícita).
   * Toda vista editable incluye **Undo/Redo real** y la primera fila estándar:
     `[Fullscreen] | [Undo] [Redo] | [Save] | [Filtros] [Reset] ... [ViewSwitcher]`
2. **Rendimiento y sesión:**
   * Una sola resolución de sesión (`getSession`/`getUser`) en el shell.
   * Consultas independientes siempre con `Promise.all` o promesa compartida *in-flight*.
   * `localStorage` solo guarda preferencias visuales de UI (ancho de columnas, sidebar), **nunca** es fuente de verdad de negocio.
3. **Tablas, catálogos, seguridad RLS y rol `anon` (Postgres/Supabase):**
   * **Nomenclatura estricta de tablas:**
     * **Prefijo único por app** (ej. `gp_` en Gestor de Proyectos, `inv_` en Inventario, `crm_` en CRM).
     * **Tablas operativas / transaccionales:** `<app>_<entidad>` (ej. `gp_proyectos`, `gp_sedes`, `gp_nodos_edt`, `gp_tareas`, `gp_eventos_auditoria`).
     * **Tablas catálogo (`_c`):** `<app>_<entidad>_c` (ej. `gp_estados_reunion_c`, `gp_estados_entregable_c`, `gp_tipos_entregable_c`, `gp_categorias_entregable_c`). Almacenan listas cerradas y opciones oficiales.
     * **Tablas puente / relación:** `<app>_<entidad>_<relacion>` (ej. `gp_sede_miembros`).
   * **Columnas estándar obligatorias:**
     * **Identidad y multi-tenant:** `id uuid PRIMARY KEY DEFAULT gen_random_uuid()` y `empresa_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE` en toda tabla de negocio (aislamiento por empresa).
     * **Auditoría temporal y trigger:** `created_at timestamptz NOT NULL DEFAULT now()` y `updated_at timestamptz NOT NULL DEFAULT now()`, con trigger automático `BEFORE UPDATE` (`trg_<tabla>_updated_at` → `gp_set_updated_at()`).
     * **Autoría y borrado lógico:** `created_by` / `updated_by` y `is_deleted boolean NOT NULL DEFAULT false` en tablas operativas; `activo boolean NOT NULL DEFAULT true`, `codigo` y `orden` en catálogos `_c`.
     * **Integridad:** restricciones `CHECK` en estados/tipos y `metadata jsonb NOT NULL DEFAULT '{}'::jsonb`.
   * **Índices y unicidad (`UNIQUE`):**
     * Índices obligatorios sobre `empresa_id` y llaves foráneas frecuentes (`proyecto_id`, `sede_id`, jerarquías `(empresa_id, sede_padre_id, orden)`).
     * Índices `UNIQUE` parciales para evitar colisiones con soft-delete o nulos (ej. `ON gp_sede_miembros(sede_id, user_id) WHERE user_id IS NOT NULL`, o unicidad por `(empresa_id, codigo) WHERE is_deleted = false`).
   * **¿Qué es `anon` y cómo se protege cada tabla?**
     * **`anon`** es el rol público de Supabase para **cualquier visitante sin sesión iniciada** (peticiones usando la `anon key` pública del navegador).
     * En apps privadas del Hub, **`anon` debe tener CERO acceso**: sin `GRANT` ni políticas `TO anon` (solo `authenticated` puede consultar).
     * **RLS obligatorio desde la creación:** `ALTER TABLE public.<tabla> ENABLE ROW LEVEL SECURITY;` con políticas separadas (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) `TO authenticated`:
       * `SELECT`: valida `gp_is_platform_admin()` o pertenencia a la empresa (`gp_is_empresa_member(empresa_id)` / `tenant_id = get_auth_tenant_id()`).
       * `INSERT` / `UPDATE` / `DELETE`: exige rol autorizado (`gp_empresa_has_role(empresa_id, ARRAY['admin', 'editor'])`) y `WITH CHECK` con `EXISTS (...)` sobre las FKs para impedir cruzar datos entre empresas.
       * **Catálogos `_c`:** lectura `TO authenticated` (filtrando `activo = true`) y escritura bloqueada para usuarios comunes (solo plataforma / `service_role`).
       * **Prohibido:** políticas abiertas `USING (true)` o `WITH CHECK (true)` en tablas operativas.

   * **Vistas (`VIEW`) y funciones `SECURITY DEFINER` (obligatorio desde su creación):**
     * **Vistas con `security_invoker = true`:** toda vista nueva en `public` debe declararse con `WITH (security_invoker = true)` (o `ALTER VIEW ... SET (security_invoker = true)`) para respetar el RLS del usuario que consulta y evitar alertas `security_definer_view`.
     * **Funciones `SECURITY DEFINER` cerradas a `anon`:** siempre ejecutar `REVOKE ALL ON FUNCTION public.<fn>(...) FROM PUBLIC, anon;` y otorgar `GRANT EXECUTE ... TO authenticated;` (o `service_role` si es solo backend), dejando `search_path = public, pg_temp` fijo.

---

## 6. Validaciones (`src/validations/`), Cobertura 100% y Candado Automático (`src/tests/`)

1. **Esquemas antes de persistir:** cada entidad de módulo tiene su esquema en `src/validations/<modulo>.schema.ts` y se registra en `MODULE_VALIDATORS` (`src/validations/index.ts`).
2. **Prohibido trabajar por muestras o "los módulos principales":** cualquier regla o capa transversal (`validations/`, `config/`, `shared/`, `tests/`, `SaveHistoryToolbar`, `useModoSync`, rutas o CSS) aplica al **100% de los módulos reales de la app** (todo lo que aparezca en el menú/router y en `src/modules/`, excepto plantillas explícitas en `VALIDATION_EXEMPT_MODULES`).
3. **Inventario doble obligatorio antes de editar:** el agente debe cruzar **(a) todas las rutas/tabs del menú y router** contra **(b) todas las carpetas en `src/modules/`**. Si un ítem del menú no tiene su carpeta uniforme en `src/modules/<modulo>/<Modulo>View.tsx`, se normaliza antes de continuar.
4. **Test candado obligatorio (`src/tests/moduleCoverage.test.ts`):** lee `src/modules/` desde disco y falla automáticamente si algún módulo de negocio no está registrado en `MODULE_VALIDATORS` (`src/validations/index.ts`).

---

## 7. Documentación (`docs/`), Imágenes de Referencia Visual y Skills

1. **Una sola carpeta `docs/`** en la raíz de la app, incluida en `.gitignore`, organizada con subcarpetas correlativas `N-Nombre_corto/` y tres archivos ordenados: `1-Diagnostico.md`, `2-Plan_de_accion.md`, `3-Cambios_y_validacion.md`.
2. **Imágenes de referencia visual (NO se eliminan, NO van a producción):** las carpetas con capturas o mockups de referencia visual (ej. `DISEÑO FRONT IMAGENES/`, `Imagen-diseño/`) **se conservan siempre** en el workspace como referencia de diseño, pero **nunca** se importan desde `src/` ni se colocan en `public/` para que no se empaqueten en `dist/`.
3. **SQL gobernado:** todo borrador SQL nace en `docs/` y solo pasa a `supabase/migrations/` tras ejecutarse y validarse (`[EJECUTADO Y VALIDADO]`).
4. **Skills solo en el home (`C:\Users\csand\.agents\skills\`):** nunca dentro del repo ni referenciadas con rutas absolutas desde `src/`.

---

## 8. Limpieza Post-Corrección, Barrido de Secretos y Saneamiento

1. **Eliminación obligatoria de módulos iniciales y archivos en desuso:**
   * Luego de aplicar las correcciones, eliminar toda carpeta o archivo sin uso que haya quedado de módulos incorporados inicialmente, prototipos, copias o migraciones previas.
   * **Única excepción:** conservar las carpetas que contienen **imágenes de modelo / referencia visual** (y verificar que no se importen desde `src/` ni viajen a `dist/`).
   * **Regla de consulta ante duda:** si el agente detecta **módulos no incorporados** al menú/router que puedan ser importantes, o archivos relevantes cuya eliminación genere duda, **NO los borra por cuenta propia**: informa al usuario para que decida.
2. **Barrido obligatorio de claves, contraseñas y secretos antes de finalizar:**
   * Al concluir, ejecutar un barrido en todo el código de la app para detectar claves, contraseñas, tokens, `service_role`, API keys hardcodeadas o credenciales escritas en código.
   * **Nada delicado debe vivir en el código ni viajar a producción (`dist/`).** Si aparece cualquier secreto o dato sensible, el agente debe **detenerse e informar al usuario** para decidir su retiro o traslado a Edge Functions / variables de entorno seguras.
3. **Aplicación como guía de saneamiento en apps existentes:**
   * Este mismo estándar y su checklist en `3-Cambios_y_validacion.md` aplican para auditar y unificar progresivamente las apps ya existentes del Hub (como `1-qawayLab-CRM`, `10-qawaylab-inventario`, `2-Agentes` o `panel/`) tomando a `13-Gestor_Proyectos` como marco de referencia oficial antes de pasar a producción.

---

## 9. ADENDA OBLIGATORIA 2026-12-08 — Seguridad de tablas (revisión de agentes)

> **Vigente desde el 2026-12-08.** Todo agente debe leerla antes de crear o auditar tablas. El detalle normativo completo está en `4-Adenda-2026-12-08-seguridad-de-tablas.md`.

El RLS activo es el mínimo, no el cierre. Un barrido de tablas solo se considera terminado si además se verifica:

1. **Predicado de cada política**, no solo `relrowsecurity = true`.
2. **Cero `USING (true)` / `WITH CHECK (true)`** en tablas operativas; en catálogos, predicado por `activo` o rol.
3. **Políticas separadas** por operación; `ALL` solo para admin.
4. **Dinero y estado decididos por la BD**: trigger `BEFORE INSERT` que sobrescribe monto/moneda/estado desde la tabla de origen.
5. **Columnas de privilegio inmutables** (`role`, `is_admin`, `plan`, `tenant_id`): trigger que impide que el propio usuario las cambie.
6. **`SECURITY DEFINER`** con `search_path` fijo, sin `anon`, y sin aceptar autorización desde parámetros del cliente.
7. **Idempotencia explícita**: `UNIQUE` + `ON CONFLICT` en inscripción, certificado, pago de proveedor y webhook.
8. **`CHECK` numéricos** (`amount >= 0`, `total >= 0`, `score 0..100`, `price >= 0`).
9. **`updated_at` + trigger** en el 100% de tablas operativas.
10. **Validación de esquema** en el borde (`src/validations`) para el 100% de escrituras.
11. **Pruebas negativas ejecutadas** (intentar el ataque y verificar el rechazo), registradas en `3-Cambios_y_validacion.md`.

**Regla de cierre:** si falta cualquiera de los 11 puntos, el estado es `Parcial`, nunca `[EJECUTADO Y VALIDADO]`.
