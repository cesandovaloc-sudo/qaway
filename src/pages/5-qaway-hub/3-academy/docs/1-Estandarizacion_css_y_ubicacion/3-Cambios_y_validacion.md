# 3. Cambios y Validación — Estandarización CSS, Shell y Tokens de Academy

**Fecha:** 2026-12-06  
**Alcance:** `src/pages/5-qaway-hub/3-academy/`

---

## 1. Cambios aplicados

1. **Documentación única (`docs/`):**
   - Migrado `_docs/*.md` → `docs/0-Historico/` y eliminada `_docs/`.
   - Creado `docs/0-INDICE-Y-BITACORA.md` y `docs/1-Estandarizacion_css_y_ubicacion/`.
2. **CSS Scoped con tokens de Gestor de Proyectos (`src/shared/styles/academy.css`):**
   - Encapsulado 100% bajo `.academy-app-root` con tokens oficiales de `4-gestor_proyectos` (`--bg-canvas: #f4f7fb`, `--bg-surface: #ffffff`, `--text-main: #0f172a`, `--text-muted: #64748b`, `--border-light: #e2e8f0`, `--blue: #0066ff`, semáforo `--status-*`, `--shadow-card`, `--radius-card: 10px`, `--font-sans: "Inter"...`) y mapeo de `--color-primary-*` / `--color-surface-*`.
   - Escala tipográfica GP aplicada (`h1`/`.section-title` 24px/800, `.section-subtitle` 13.5px, `h2` 14.5px/700, `.card-subtitle` 12px, `.btn-*` 13px/600, `th` 12px/700, `td` 12.5px, `.badge-*` 11.5px/700).
   - Limpiado `src/index.css` (modo standalone) e importado `./src/shared/styles/academy.css` en `AcademyAppPage.jsx`.
3. **Shell único (`src/shared/shell/AcademyShell.tsx`) aplicado a los 3 paneles:**
   - Migrados `StudentLayout.tsx`, `TeacherLayout.tsx` y `AdminLayout.tsx` a `AcademyShell` con sidebar oscuro `#19283b`, insignia **`Q`** + `qaway · ACADEMY`, ítem activo `#0066ff` y pie `Sistema creado por Qaway Lab · Derechos reservados`.
   - Reemplazados todos los emojis de menús, tarjetas y vistas por iconos `lucide-react` (incluyendo `ResourceTypeIcon.tsx`).
   - Topbar unificado con botón colapsar sidebar, breadcrumb del módulo activo, `GlobalSearch`, `NotificationsDropdown` y `UserMenu`.
   - Contenedor único de workspace (`.acad-workspace-card`) con `<footer className="footer">` acoplado.
4. **Limpieza transversal final:**
   - Reemplazadas las 94 ocurrencias de `rounded-none` por `rounded-lg` en 25 archivos.
   - Alineados todos los `<h1>` de vistas internas y auth a `.section-title` (`24px / 800`), conservando intacto solo el hero público de `CourseDetail.tsx`.
   - Normalizados los colores antiguos (`#ff4b0b`, `#df3900`, `#e0430a`, `#c63300`, `#0c1a30`), clases sub-12px (`text-[8|9|10|11px]`), `font-mono` y placeholders vacíos.

---

## 2. Validación ejecutada (después de la última edición)

* `rounded-none` en `src/`: **0** ocurrencias.
* `<h1>` sin `.section-title` en `src/pages/`: **1** (únicamente hero público de `CourseDetail.tsx`).
* Clases sub-12px (`text-[8|9|10|11px]`) en `src/`: **0** ocurrencias.
* Emojis en `src/`: **0** ocurrencias.
* Overrides tipográficos (`font-mono|font-serif|font-display|font-[|fontFamily|font-family`) en `src/`: **0** ocurrencias.
* `!important` en `src/**/*.css`: **0** ocurrencias.
* `npm run typecheck` (raíz): **0 errores** (`tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.crm.json`).
