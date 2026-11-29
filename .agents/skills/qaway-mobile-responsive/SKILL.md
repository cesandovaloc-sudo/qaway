---
name: qaway-mobile-responsive
description: Convierte aplicaciones y módulos de Qaway Lab (Gestor de Proyectos 2, Hub y web principal) en interfaces 100% funcionales y limpias en móvil (< 768px y < 480px) sin alterar ni destruir el diseño de escritorio (>= 1024px). Úsalo cuando se pida responsive móvil, auditoría móvil, adaptación móvil de dashboards, tablas, Gantt, Kanban o calendario, corregir desbordamiento horizontal o scroll lateral en celular, o validar viewports 375x812 y 768x1024. Triggers: "responsive móvil", "auditoría móvil", "< 768px", "< 480px", "se desborda en el celular", "overflow horizontal", "scroll lateral", "adaptar dashboard a móvil", "Gantt en móvil".
license: Qaway Lab Proprietary
---

# Qaway Lab Mobile Responsive Skill

Protocolo obligatorio para auditar y adaptar interfaces de Qaway Lab a móvil. El objetivo es doble y no negociable: **móvil plenamente usable** y **escritorio intacto**.

> **Principio rector:** en móvil no se "reduce" el diseño de escritorio; se **reorganiza** con reglas aisladas por breakpoint. Ninguna regla nueva puede ejecutarse en `>= 1024px`.

---

## 0. Alcance

Aplica a:

- Módulos del Hub: `src/pages/5-qaway-hub/**`, en especial `13-Gestor_Proyectos2`.
- Web principal: `src/components/layout/{Layout,Navbar,Footer}.jsx` y páginas públicas.
- Cualquier app acoplada que se sirva dentro de la web (ver skill `acoplamiento-web`).

No aplica a: lógica de negocio, consultas Supabase, refactors de estado, rediseño visual de escritorio.

---

## 1. Regla de Candado Desktop (Cero regresiones)

### 1.1 Zona intocable

| Rango | Política |
| :--- | :--- |
| `>= 1024px` | **Intocable.** Cero cambios de layout, tamaños, espaciados, tokens o tipografía. |
| `769px – 1023px` (tablet) | Solo se interviene si existe una falla demostrada; la regla vive en su propio `@media (max-width: 1024px)`. |
| `<= 768px` | Toda regla nueva va dentro de `@media (max-width: 768px)`. |
| `<= 480px` | Toda regla nueva va dentro de `@media (max-width: 480px)`. |

### 1.2 Reglas duras

1. **Prohibido cambiar tokens o variables** (`--blue`, `--line`, `--font-sans`, colores, radios, sombras) para "arreglar" móvil. Si un valor no funciona en móvil, se sobreescribe **solo dentro del media query**, con el selector completo y scoped.
2. **Prohibido editar declaraciones base de escritorio.** No se reescribe `.gantt-v2 .metrics { grid-template-columns: ... }`; se añade la versión móvil al final del archivo dentro del `@media`.
3. **Prohibido cambiar el orden del DOM o el JSX de escritorio** para resolver un problema que es puramente de CSS. Si el JSX debe cambiar (drawer, backdrop), el cambio debe ser neutro en `>= 1024px` y justificarse en el plan.
4. **Prohibido Tailwind con utilidades sin prefijo** para móvil: se usa `sm:`/`md:` o `max-md:`/`max-sm:`, nunca una clase base que también aplique a escritorio. En este repo el patrón dominante es CSS con clase raíz + media query; respétalo.
5. **Aislamiento CSS obligatorio (AGENTS.md):** todo estilo nuevo bajo la clase raíz de la app (`.gantt-v2`, `.rep-analytics-canvas`, `.cfg-v1`, etc.). Prohibidos selectores globales sueltos (`body`, `html`, `*`, `h1`, `button`) fuera del scope.
6. **Un solo lugar por breakpoint.** Si ya existe un bloque `@media (max-width: 768px)` al final de `workspace.css`, la regla nueva entra ahí; no se crea un segundo bloque disperso en medio del archivo.

---

## 2. Mapa real del repositorio (verificado, no supuesto)

Antes de planificar, confirma estos puntos de intervención; son los que hoy concentran el riesgo móvil:

| Capa | Archivo / selector real |
| :--- | :--- |
| Hoja maestra GP2 | `13-Gestor_Proyectos2/src/shared/workspace.css` (~14.1k líneas; bloques móviles al final: `1024px` L14134, `768px` L14143, `480px` L14158, todos scoped a `.gantt-v2 .ficha-*`) |
| Espejo del cronograma | `13-Gestor_Proyectos2/src/modules/resumen/gantt.css` (~13k líneas, misma estructura de breakpoints) |
| Analítica | `src/shared/reportesAnalytics.css` → `.rep-analytics-canvas`, `.charts` (3 columnas; 1 columna recién en `1120px`) |
| Tablas | `src/shared/table-engine/tableEngine.css`, `.territorial-table-container` |
| Header de shell | `src/shared/project-shell/ProjectShellHeader.tsx` → `.header > .heading > .heading-icon`, `.head-actions` |
| Sidebar | `src/components/Sidebar.tsx` → `<aside className="sidebar">` |
| Vistas con tabs y switcher | `AgendaView`, `CronogramaView`, `EquipoView`, `ResumenView`, `ReportesView`, `SedesView` → `.app`, `nav.tabs`, `.tabs-list`, `.view-mode-switcher` |
| Drawer de edición | `modules/{agenda,tareas,cronograma,resumen}/GanttEditorDrawer.tsx` → `.editor`, `.editor-backdrop`, `.editor-head`, `.editor-body`, `.editor-tabs` |
| Modal de reporte | `modules/reportes/territory-reporter/ReporteAvanceUgelModal.tsx` (slide 16:9) |
| Web principal | `src/components/layout/{Layout,Navbar,Footer}.jsx`, `src/index.css` |

Riesgos ya presentes que debes tratar como causa raíz, no como síntoma:

- `.gantt-v2 .app:has(>.workspace)` fija `height: calc(100vh - 58px)` + `overflow: hidden`: en móvil produce doble bloqueo de scroll y colapso con el teclado virtual.
- `.territorial-hub-wrapper` fija `max-height: calc(100vh - 210px)`: recorta el canvas en pantallas cortas.
- `.gantt-v2 .header` y `.metrics`: el header es una fila rígida y el grid declara `1fr 1fr 1fr 1fr 1.15fr`, ambos sin versión móvil.
- `src/index.css` ya declara `body { overflow-x: hidden }`: **no lo uses como argumento de que "no hay overflow"**; esa regla oculta la causa. Audita elemento por elemento.

---

## 3. Checklist técnico obligatorio por capas

Marca cada punto con evidencia (selector + archivo + breakpoint). Un punto sin evidencia equivale a no auditado.

### 3.1 Shell y navegación

- [ ] Sidebar (`.sidebar`) se convierte en drawer superpuesto en `<= 768px` (posición fija, `z-index` por encima del contenido, ancho `min(84vw, 320px)`).
- [ ] Backdrop presente con cierre por clic y por `Escape`; `aria-hidden`/`aria-expanded` correctos en el toggle.
- [ ] El drawer se cierra automáticamente al navegar (cambio de ruta), sin dejar el scroll del body bloqueado.
- [ ] Al cerrar, se restaura `document.body.style.overflow` (no dejar `hidden` residual).
- [ ] Topbar: breadcrumbs truncados con `min-width: 0` + `text-overflow: ellipsis`; los botones de acción no empujan el layout ni generan scroll lateral.
- [ ] Ningún elemento del shell usa `100vw` (incluye el ancho de la barra de scroll y provoca desbordamiento).

### 3.2 Headers (`ProjectShellHeader` / `.header`)

- [ ] `h1` y descripción legibles: sin corte de palabras forzado ni `white-space: nowrap`; el bloque `.heading` pasa a `flex-direction: column` o `align-items: flex-start` en `<= 480px`.
- [ ] `.head-actions` con `flex-wrap: wrap` y `gap` consistente; los botones no se salen del viewport.
- [ ] Orden de acciones claro en móvil: acción primaria primero, secundarias después; iconos sin texto conservan `aria-label`.
- [ ] Targets táctiles de **40px–44px** mínimo en botones, iconos y toggles (`min-height`/`min-width`).
- [ ] `.heading-icon` no impone altura fija que rompa el título en dos líneas (reducir dentro del `@media`, no en base).

### 3.3 Barras de filtros y switchers

Selectores: `nav.tabs`, `.tabs-list`, `.filter-card-btn`, `.view-mode-switcher`, `.filters`, `.filter-card-popover`.

- [ ] Sin compresión ni texto cortado: `white-space: nowrap` en tabs + contenedor con scroll horizontal limpio, o apilado por filas.
- [ ] El scroll horizontal vive en el contenedor (`overflow-x: auto`, `-webkit-overflow-scrolling: touch`, `scrollbar-width: none`), nunca en `body`.
- [ ] `.view-mode-switcher` con `margin-left: auto` inline en escritorio: en móvil se neutraliza (`margin-left: 0`, `width: 100%`) para que no empuje fuera del viewport.
- [ ] `.filter-card-popover`: ancho `min(92vw, 340px)`, `max-height: 60dvh`, `overflow-y: auto`, y posicionamiento seguro (izquierda o derecha según espacio disponible) para que no se salga de pantalla.
- [ ] Popovers y menús con `z-index` superior al drawer pero inferior a modales bloqueantes; sin recortes por `overflow: hidden` de un ancestro.

### 3.4 Tarjetas KPI y gráficos

Selectores: `.metrics`, `.metric`, `.rep-analytics-canvas`, `.charts`, `.panel`, Recharts.

- [ ] `.metrics`: **1 columna en `< 480px`** y **2 columnas en `< 768px`** (`grid-template-columns: repeat(2, minmax(0, 1fr))`).
- [ ] `.metric` mantiene `min-width: 0` y el texto usa ellipsis; el número no se parte.
- [ ] `.rep-analytics-canvas .charts`: 1 columna en `<= 768px` (hoy solo baja a 1 columna en `1120px`).
- [ ] Gráficos Recharts dentro de `ResponsiveContainer` con altura explícita por breakpoint (nunca `height: 100%` de un padre sin altura, que colapsa a 0).
- [ ] Sin etiquetas superpuestas: en móvil, ejes con `interval="preserveStartEnd"`, `tick` corto o leyenda debajo.
- [ ] Padding del canvas reducido en móvil (`16px`), sin `overflow-x` propio que duplique scroll.

### 3.5 Tablas, Gantt, Kanban y calendario

- [ ] Contenedor con `overflow-x: auto` **controlado** y `-webkit-overflow-scrolling: touch`; el scroll es del contenedor, no del documento.
- [ ] Columnas fijas reducidas (`.fixed-cols`, `.territorial-table`, `.table-engine`) o convertidas a tarjeta apilada cuando la tabla es de lectura, no de edición masiva.
- [ ] Cero `100vw` y cero `min-width` fijos heredados de escritorio que excedan `100%` del contenedor.
- [ ] Gantt: la barra temporal conserva scroll horizontal propio; la columna de concepto no colapsa a ancho 0.
- [ ] Kanban: columnas con `scroll-snap-type: x mandatory` o apilado vertical; sin `flex` que comprima tarjetas a menos de ~260px.
- [ ] Calendario: vista mensual legible (celdas mínimo ~40px de alto), sin cortar el número de día; en `<= 480px` evaluar vista semanal/lista.
- [ ] Encabezados sticky no tapan filas al hacer scroll interno (ajustar `top` al header real).

### 3.6 Modales y drawers

Componentes: `GanttEditorDrawer`, `ReporteAvanceUgelModal`, modales de confirmación.

- [ ] Ancho `100%` o `96vw` en móvil; sin `width: 480px` fijo.
- [ ] Altura `max-height: 90dvh` con scroll interno vertical (`overflow-y: auto` en el cuerpo, no en el contenedor raíz).
- [ ] Botón de cierre siempre visible (header sticky) y pie de acciones accesible sin quedar detrás del teclado o del `safe-area-inset-bottom`.
- [ ] `.editor-backdrop` cubre todo el viewport y cierra al tocar, respetando el flujo de "cambios sin guardar" ya existente.
- [ ] El bloqueo de scroll del body se aplica al abrir y **se libera al cerrar** (hoy lo hace `GanttEditorDrawer` por efecto: no duplicarlo).
- [ ] `ReporteAvanceUgelModal` (slide 16:9): en móvil se muestra escalado horizontal con scroll controlado, sin deformar el aspecto ni romper la exportación PDF/PNG.

### 3.7 Tipografía y ergonomía móvil

- [ ] Texto base `14px–16px` en contenido; nada por debajo de `12px` en texto portador de información.
- [ ] `<input>`, `<select>`, `<textarea>` con `font-size: 16px` en `<= 768px` para evitar el zoom automático de iOS.
- [ ] Espaciados consistentes: escala de `4/8/12/16/24`; sin `margin` negativos compensatorios como solución.
- [ ] Áreas táctiles separadas por al menos `8px`; sin controles solapados.
- [ ] `line-height` mínimo `1.4` en párrafos; títulos con `text-wrap: balance` solo si no altera escritorio.
- [ ] Respeto a `prefers-reduced-motion` en cualquier animación añadida.

---

## 4. Flujo de ejecución obligatorio

### Paso 1 — Inspección real (sin suposiciones)

1. Leer `AGENTS.md` y confirmarlo en el chat.
2. Buscar el caso ya documentado en `src/pages/5-qaway-hub/0-SOLUCIONES` y en `13-Gestor_Proyectos2/AUDITORIA`. Si existe solución, **reutilizarla**; no reinventar.
3. Leer el CSS real del módulo (`workspace.css`, `gantt.css`, `reportesAnalytics.css`, `tableEngine.css`, el CSS propio) y el JSX de layout (`ProjectShellHeader.tsx`, `Sidebar.tsx`, la `*View.tsx` afectada, el drawer/modal).
4. Localizar los `@media` existentes y su posición exacta (número de línea) para saber dónde insertar sin duplicar bloques.
5. Identificar el **elemento que desborda** con evidencia: `scrollWidth > clientWidth` en ese nodo, no en `body`.

### Paso 2 — Plan y confirmación

Listar en el chat, de forma explícita:

- Archivos exactos a intervenir (ruta completa).
- Breakpoints exactos por archivo y selector que se sobreescribe.
- Qué queda demostrablemente intacto en `>= 1024px`.
- Riesgo de regresión y cómo se verifica.

Si el cambio es amplio (más de un archivo o más de ~40 líneas), **detenerse y esperar la confirmación explícita del usuario ("aplica")** antes de editar. Instrucción puntual y acotada: aplicar directo.

### Paso 3 — Aplicación y validación

1. Aplicar media queries limpias, al final del bloque correspondiente, con selectores completos y scoped.
2. Ejecutar `npx tsc --noEmit` (typecheck). `build`/`build:dev` están prohibidos salvo autorización explícita.
3. Inspección visual real en **`375x812`** y **`768x1024`**.
4. Comprobar en consola del navegador, en cada viewport:

```js
// Debe devolver listas vacías (o solo nodos con scroll intencional documentado)
[...document.querySelectorAll('*')]
  .filter(el => el.scrollWidth - el.clientWidth > 1 && getComputedStyle(el).overflowX !== 'auto' && getComputedStyle(el).overflowX !== 'scroll')
  .map(el => el.className || el.tagName);
document.documentElement.scrollWidth <= document.documentElement.clientWidth;
```

5. Verificar que `document.documentElement` no tiene `overflow-x` aplicado por CSS (solo quejas legítimas del documento) y que **no se añadió** ninguna regla nueva de `overflow-x: hidden` en `html`/`body`.
6. Revisar escritorio a `1280px` y `1440px` para confirmar cero desplazamientos de píxeles respecto al estado previo.

### Paso 4 — Evidencia de cierre

Reportar: archivos tocados, breakpoints añadidos, resultado de `tsc`, viewports probados, elementos que desbordaban y su causa raíz, y cualquier punto no verificable (por ejemplo, sin dispositivo iOS real).

---

## 5. Prohibiciones absolutas

1. **`overflow-x: hidden` en `html` o `body` como parche.** Si el documento desborda, se corrige el elemento culpable (ancho fijo, `100vw`, `min-width`, posición absoluta sin contención, padding no incluido en el box model).
2. Añadir `overflow-x: hidden` a un ancestro para "tapar" un hijo desbordado: oculta el síntoma y rompe `position: sticky`.
3. `!important` para ganar la cascada en móvil. Se usa especificidad correcta y orden de archivo.
4. `scale()` o `zoom` global para "que quepa".
5. `display: none` de funcionalidad real en móvil (si una acción se oculta, debe existir una vía equivalente accesible).
6. Cambiar tokens, tipografías o el layout base de escritorio.
7. Timeouts, fallbacks o "arreglos" que oculten un problema de layout (regla de AGENTS.md).
8. Selectores globales nuevos (`button {}`, `input {}`, `h2 {}`) fuera del scope de la app.
9. Instalar dependencias nuevas para resolver CSS.
10. Tocar `dist/` o regenerarlo.

---

## 6. Plantillas de referencia

### 6.1 Bloque scoped al final de la hoja

```css
/* ── Responsive móvil: solo <= 768px. Escritorio intacto. ── */
@media (max-width: 768px) {
  .gantt-v2 .header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  .gantt-v2 .head-actions {
    flex-wrap: wrap;
    gap: 8px;
  }
  .gantt-v2 .head-actions .btn {
    min-height: 44px;
  }
  .gantt-v2 .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .gantt-v2 .tabs {
    gap: 14px;
    padding: 0 12px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
}

@media (max-width: 480px) {
  .gantt-v2 .metrics {
    grid-template-columns: 1fr;
  }
  .gantt-v2 .heading h1 {
    font-size: 19px;
  }
}
```

### 6.2 Popover de filtros dentro del viewport

```css
@media (max-width: 768px) {
  .gantt-v2 .filter-card-popover {
    width: min(92vw, 340px);
    max-width: calc(100vw - 24px);
    max-height: 60dvh;
    overflow-y: auto;
  }
  .gantt-v2 .filter-dropdown-wrap:last-child .filter-card-popover {
    left: auto;
    right: 0;
  }
}
```

### 6.3 Drawer a pantalla completa con scroll interno

```css
@media (max-width: 768px) {
  .gantt-v2 .editor {
    width: 100%;
    max-width: none;
    height: 100dvh;
    max-height: 90dvh;
    border-radius: 16px 16px 0 0;
    display: flex;
    flex-direction: column;
  }
  .gantt-v2 .editor-head {
    position: sticky;
    top: 0;
    z-index: 2;
  }
  .gantt-v2 .editor-body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-bottom: calc(16px + env(safe-area-inset-bottom));
  }
}
```

### 6.4 Tabla con scroll contenido

```css
@media (max-width: 768px) {
  .gantt-v2 .table-scroll,
  .gantt-v2 .territorial-table-container {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior-x: contain;
  }
  .gantt-v2 .table-scroll table {
    min-width: 640px; /* ancho mínimo de legibilidad, no de viewport */
  }
}
```

### 6.5 Desbloqueo de alturas fijas

```css
@media (max-width: 768px) {
  .gantt-v2 .app:has(>.workspace) {
    height: auto;
    min-height: 0;
    max-height: none;
    overflow: visible;
  }
  .gantt-v2 .territorial-hub-wrapper {
    max-height: none;
  }
}
```

---

## 7. Criterios de aceptación (Definition of Done)

Se considera terminado solo si todo lo siguiente es verdadero y fue reportado:

- [ ] `document.documentElement.scrollWidth <= document.documentElement.clientWidth` en `375x812` y `768x1024`.
- [ ] Cero nodos con desbordamiento no intencional (el script del Paso 3 devuelve lista vacía o justificada).
- [ ] Ningún texto cortado, solapado ni botón fuera de pantalla en las 7 capas del checklist.
- [ ] Targets táctiles `>= 40px` en acciones principales.
- [ ] `npx tsc --noEmit` sin errores nuevos.
- [ ] Escritorio `1280px` y `1440px` sin cambios visuales respecto al estado previo.
- [ ] `git diff` revisado completo; solo se tocaron las hojas y componentes declarados en el plan.
- [ ] Ninguna regla nueva de `overflow-x: hidden` en `html`/`body`, y ninguna regla nueva fuera de `@media (max-width: 768px)` o `(max-width: 480px)`.
- [ ] Si el caso era nuevo, queda registrado en `13-Gestor_Proyectos2/AUDITORIA` (o `0-SOLUCIONES`) con causa raíz y solución, reutilizable por otros agentes.

---

## 8. Alertas de competencia

- Si la tarea deriva en **consulta de datos, RLS, sesión o rendimiento de Supabase**: detente e indica que este agente está especializado en responsive móvil.
- Si la tarea deriva en **acoplar una app al Hub** (rutas, storageKey, alias): usa el skill `acoplamiento-web`.
- Si la tarea deriva en **rediseño de escritorio**: detente y consulta; este skill no autoriza cambios en `>= 1024px`.
