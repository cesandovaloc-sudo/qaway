# 2. Plan de Acción — Adopción de Tokens de Gestor de Proyectos y CSS Scoped

**Fecha:** 2026-12-06  
**Regla de ejecución:** Cero parches (`!important` eliminado, cero selectores globales sueltos).

---

## Pasos a ejecutar

1. **Documentación única (`docs/`):**
   - Migrar `_docs/*.md` a `docs/0-Historico/` y eliminar `_docs/`.
   - Registrar diagnóstico, plan y validación en `docs/1-Estandarizacion_css_y_ubicacion/`.
2. **Crear `src/shared/styles/academy.css`:**
   - Encapsular el 100% de tokens y utilidades bajo `.academy-app-root`.
   - Adoptar literalmente los tokens de `4-gestor_proyectos` (`src/styles.css` + `src/shared/workspace.css`): `--bg-canvas`, `--bg-surface`, `--bg-surface-subtle`, `--text-main`, `--text-body`, `--text-muted`, `--border-light`, `--border-card`, `--blue: #0066ff`, semáforo `--status-*`, `--shadow-card`, `--radius-card`, `--font-sans` (`Inter`), y mapear `--color-primary-*` y `--color-surface-*` a dicha paleta dentro de `.academy-app-root`.
   - Aplicar la escala tipográfica universal de Gestor de Proyectos (`h1` 24px/800, subtítulo 13.5px, tarjeta `h2` 14.5px/700, subtítulo tarjeta 12px, `.btn` 13px/600, vistas 12.5px/600, `th` 12px/700, celdas 12.5px, badges 11.5px/700).
3. **Conectar CSS scoped y limpiar `src/index.css`:**
   - Importar `./src/shared/styles/academy.css` en `AcademyAppPage.jsx` para carga perezosa (`lazy()`).
   - Limpiar `src/index.css` (modo standalone) importando `./shared/styles/academy.css`, quitando `--font-display`, `html { font-size: 17px }` y selectores globales sueltos.
4. **Limpieza tipográfica inicial:**
   - Retirar los 6 usos de `font-mono` en `StudentPreviewPanel.tsx`, `LessonLayout.tsx` y `Checkout.tsx`, heredando `--font-sans`.
   - Sustituir colores hex hardcodeados en `AcademyAppPage.jsx` por tokens CSS de `academy.css`.
5. **Validación:**
   - Ejecutar `npm run typecheck` y verificación `Select-String` (0 selectores globales sueltos, 0 `font-mono`, 0 `!important`, 0 `_docs`).
