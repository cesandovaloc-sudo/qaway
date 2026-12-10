# 1. Diagnóstico — Estandarización CSS, Tokens y Ubicación de Academy

**Fecha:** 2026-12-06  
**Alcance:** `src/pages/5-qaway-hub/3-academy/`

---

## Hallazgos iniciales

1. **Ubicación previa fuera del Hub:** La app vivía anidada dentro de la web estática (`src/pages/4-academy/2-qawaylab-app-academy-real/`). Fue reubicada a `src/pages/5-qaway-hub/3-academy/`.
2. **Documentación no estándar:** Existía `_docs/` con archivos sueltos en lugar de una única carpeta `docs/` ignorada por `.gitignore` con subcarpetas correlativas.
3. **CSS sin `src/shared/styles/` y con fugas globales:**
   - `AcademyAppPage.jsx` no importaba su propio CSS scoped; dependía de reglas incrustadas en `src/index.css` de la web principal.
   - `src/index.css` interno definía selectores globales sin prefijo `.academy-app-root` (`html`, `body`, `*`, `h1`, `h2`, `h3`, `p`, `button`, `input`, etc.), `html { font-size: 17px; }` y `--font-display` (`Arial Narrow`).
4. **Tipografía, tamaños y colores fuera de estándar GP:**
   - 6 ocurrencias de `font-mono` en `StudentPreviewPanel.tsx`, `LessonLayout.tsx` y `Checkout.tsx`.
   - 83 ocurrencias de tamaños fuera de escala (`text-[10px]`, `text-[11px]`, `text-3xl`, `text-4xl`), 14 estilos inline y 73 colores hexadecimales directos.
   - Falta de adopción de los tokens oficiales de `4-gestor_proyectos` (`--bg-canvas: #f4f7fb`, `--bg-surface: #ffffff`, `--text-main: #0f172a`, `--text-muted: #64748b`, `--border-light: #e2e8f0`, `--blue: #0066ff`, `--font-sans: "Inter"...` y escala universal GP).
