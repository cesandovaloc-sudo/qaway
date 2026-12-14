# Referencia de shell/modelo visual — Inventario (`8-inventario`)

> Snapshot de respaldo (solo lectura/referencia). No se modificó la app Inventario.
> Fuente: `8-inventario/src/index.css` y `8-inventario/src/shared/styles/workspace.css`.
> Fecha: 2026-12-14.

## Qué define este modelo
- Tokens de marca: brand naranja `#ff4b0b` (hover `#e03f06`), ink/surface/muted slate, fuente Inter.
- Modos del hub (shell): `blanco/claro`, `grises`, `contraste`, `oscuro` (variables `--hub-*` y reglas por modo).
- Modelo de shell/contenedor: `.inv-workspace` (max-width 1800, padding), `.inv-capsule`, `.inv-capsule-body`.
- Escala tipográfica/estructura: header (h1 24px/800, subtítulo 13.5px), títulos de tarjeta 14.5px, tabla 12/12.5px, badge 11.5px.
- Componentes base: botones `.btn`/`.btn.primary`, `.inv-view-switcher/.inv-view-tab`, toolbar sync, footer de cápsula.
- Sistema PXP (paneles): métricas, toolbar, tabla, botones, responsive.

## Archivo 1: `src/index.css`

```css
@import "./shared/styles/workspace.css";

@theme {
  /* ── Colors: Qaway Design System ── */
  --color-brand: #ff4b0b;
  --color-brand-light: #ff7a45;
  --color-brand-bright: #ff9b73;
  /* Fila 11 plan v3: hover único de marca, decidido y ejecutado en el Hub (#e03f06) */
  --color-brand-hover: #e03f06;

  --color-ink: #111111;
  --color-ink-2: #18181b;
  --color-ink-3: #1f1f23;
  --color-ink-4: #27272a;

  --color-muted: #71717a;
  --color-muted-light: #a1a1aa;

  --color-surface: #f5f5f5;
  --color-surface-muted: #f2f1ef;

  --color-warm: #efede8;
  --color-warm-muted: #e5e3dd;
  --color-warm-dark: #dcd9cf;

  /* ── Typography (unificada bajo --font-sans) ── */
  --font-display: "Inter", system-ui, sans-serif;
  --font-body: "Inter", system-ui, sans-serif;
  --font-mono: "Inter", system-ui, sans-serif;

  /* ── Spacing ── */
  --spacing-sidebar: 260px;
  --spacing-sidebar-collapsed: 72px;

  /* ── Radius ── */
  --radius-sm: 0.25rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;
  --radius-xl: 0.75rem;

  /* ── Shadows ── */
  --shadow-card: 0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06);
  --shadow-card-hover: 0 20px 40px rgba(0, 0, 0, 0.08), 0 6px 12px rgba(0, 0, 0, 0.06);
  --shadow-elevated: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

/* ── Base (encapsulado bajo .qaway-inventario-root) ── */
.qaway-inventario-root {
  color-scheme: light;
  font-family: var(--font-body);
  background: var(--color-surface);
  color: var(--color-ink);
}


/* ── Themes ── */
.qaway-inventario-root[data-theme='dark'] {
  color-scheme: dark;
  --color-surface: #09090b;
  --color-surface-muted: #18181b;
  --color-ink: #f4f4f5;
  --color-muted: #a1a1aa;
}

.qaway-inventario-root[data-theme='contraste'] {
  color-scheme: dark;
  --color-surface: #f4f4f5;
  --color-surface-muted: #e4e4e7;
  --color-ink: #09090b;
  --color-muted: #71717a;
}

/* ── 1. MODO BLANCO PURO (Inventi Pro) ── */
.hub-shell[data-mode='blanco'],
.hub-shell[data-mode='claro'] {
  --hub-bg: #ffffff;
  --hub-surface: #ffffff;
  --hub-surface-strong: #f8fafc;
  --hub-pop: #ffffff;
  --hub-chip: #f8fafc;
  --hub-hover: #f1f5f9;
  --hub-hover-strong: #e2e8f0;
  --hub-border: #eef0f4;
  --hub-border-soft: #f4f5f8;
  --hub-text: #0f172a;
  --hub-text-soft: #475569;
  --hub-dim: #64748b;
  --hub-faint: #94a3b8;
  --hub-footer: #f8fafc;
  --hub-nav-active-bg: #eaf2ff;
  --hub-nav-active-text: #1763ed;
  --hub-nav-active-icon: #1763ed;
}
.hub-shell[data-mode='blanco'] main,
.hub-shell[data-mode='claro'] main {
  background-color: #f8fafc !important;
  color: #0f172a !important;
}

/* ── 2. MODO ESCALA DE GRISES ── */
.hub-shell[data-mode='grises'] {
  --hub-bg: #f6f6f7;
  --hub-surface: #ffffff;
  --hub-surface-strong: #f0f0f2;
  --hub-pop: #ffffff;
  --hub-chip: rgba(0, 0, 0, 0.04);
  --hub-hover: rgba(0, 0, 0, 0.05);
  --hub-hover-strong: rgba(0, 0, 0, 0.09);
  --hub-border: rgba(0, 0, 0, 0.10);
  --hub-border-soft: rgba(0, 0, 0, 0.06);
  --hub-text: #18181b;
  --hub-text-soft: rgba(0, 0, 0, 0.65);
  --hub-dim: rgba(0, 0, 0, 0.55);
  --hub-faint: rgba(0, 0, 0, 0.42);
  --hub-footer: rgba(0, 0, 0, 0.03);
  --hub-nav-active-bg: rgba(0, 0, 0, 0.08);
  --hub-nav-active-text: #18181b;
  --hub-nav-active-icon: var(--color-brand);
}
.hub-shell[data-mode='grises'] main {
  background-color: #fafafa !important;
  color: #18181b !important;
}

/* En modos claros/grises, asegurar legibilidad del chrome */
.hub-shell[data-mode='blanco'] .hub-chrome *,
.hub-shell[data-mode='claro'] .hub-chrome *,
.hub-shell[data-mode='grises'] .hub-chrome * {
  color: var(--hub-text);
}
.hub-shell[data-mode='blanco'] .hub-chrome .bg-brand *,
.hub-shell[data-mode='claro'] .hub-chrome .bg-brand *,
.hub-shell[data-mode='grises'] .hub-chrome .bg-brand * {
  color: #ffffff !important;
}

/* ── 3. MODO CONTRASTE (Original) ── */
.hub-shell[data-mode='contraste'] main {
  background-color: #fafafa !important;
  color: #18181b !important;
}

/* ── 4. MODO OSCURO INTEGRAL ── */
.hub-shell[data-mode='oscuro'] main {
  background-color: #09090b !important;
  color: #f4f4f5 !important;
}

.hub-shell[data-mode='oscuro'] main .bg-white {
  background-color: #121215 !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
  color: #f4f4f5 !important;
}

.hub-shell[data-mode='oscuro'] main input,
.hub-shell[data-mode='oscuro'] main select,
.hub-shell[data-mode='oscuro'] main textarea {
  background-color: #18181b !important;
  border-color: rgba(255, 255, 255, 0.15) !important;
  color: #ffffff !important;
}

.hub-shell[data-mode='oscuro'] main h1,
.hub-shell[data-mode='oscuro'] main h2,
.hub-shell[data-mode='oscuro'] main h3,
.hub-shell[data-mode='oscuro'] main label {
  color: #f4f4f5 !important;
}

.hub-shell[data-mode='oscuro'] main p {
  color: #a1a1aa !important;
}

.hub-shell[data-mode='oscuro'] main .text-ink {
  color: #f4f4f5 !important;
}

.hub-shell[data-mode='oscuro'] main .border-surface-muted {
  border-color: rgba(255, 255, 255, 0.1) !important;
}

/* Reglas globales de scrollbar, box-sizing, focus-visible y reduced-motion
   viven encapsuladas en src/shared/styles/workspace.css bajo .qaway-inventario-root */


/* ═══════════════════════════════════════════════════════════════ */
/* MASTER PXP DESIGN SYSTEM (Basado en 2-ProductosPanel.jsx)        */
/* ═══════════════════════════════════════════════════════════════ */
.pxp-root {
  --blue: #ff4b0b;
  --ink: #17233b;
  --muted: #71809e;
  --line: #e5ebf4;
  --soft: #f5f8fc;
  --green: #059669;
  --red: #e11d48;
  --amber: #d97706;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--ink);
  background: #f7f9fc;
  min-height: 100%;
  font-size: 14px;
}
.pxp-root * { box-sizing: border-box; }
.pxp-layout { display: flex; min-height: 100%; }
.pxp-main { min-width: 0; flex: 1; }
.pxp-content { padding: 22px 20px; max-width: 1800px; margin: auto; }
.pxp-heading { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-bottom: 22px; flex-wrap: wrap; }
.pxp-heading-icon { width: 38px; height: 38px; border-radius: 10px; background: #f4f4f5; border: 1px solid #e4e4e7; color: #18181b; display: grid; place-items: center; font-size: 21px; flex-shrink: 0; }
.pxp-heading h1 { font-size: 28px; letter-spacing: -0.8px; margin: 0 0 2px; color: #111b2d; font-weight: 800; line-height: 1.15; }
.pxp-heading p { margin: 2px 0 0; color: var(--muted); font-size: 13px; }
.pxp-heading-actions { margin-left: auto; display: flex; gap: 10px; align-items: center; flex-wrap: nowrap; flex-shrink: 0; }
.pxp-btn { border: 1px solid var(--line); background: #fff; color: #34415b; border-radius: 8px; padding: 10px 14px; display: inline-flex; align-items: center; gap: 8px; font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; white-space: nowrap; height: 38px; transition: all .15s ease; }
.pxp-btn:hover { border-color: #b8c9e6; background: #f9fbff; }
.pxp-btn.primary { background: #ff4b0b; border-color: #ff4b0b; color: #fff; font-weight: 650; box-shadow: 0 2px 8px rgba(255,75,11,0.25); }
.pxp-btn.primary:hover { background: #ea3e00; border-color: #ea3e00; color: #fff; }
.pxp-btn.dark { background: #1e293b; border-color: #1e293b; color: #fff; }
.pxp-btn.small { padding: 7px 10px; font-size: 12px; height: 32px; }
.pxp-metrics { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.pxp-metric { background: #fff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 14px 16px; min-width: 0; box-shadow: 0 4px 20px rgba(0,0,0,0.03); display: flex; flex-direction: column; transition: transform .2s cubic-bezier(.16,1,.3,1), box-shadow .2s ease; cursor: default; }
.pxp-metric:hover { transform: translateY(-2px); box-shadow: 0 10px 25px rgba(0,0,0,0.06); }
.pxp-metric-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.pxp-metric-label { font-size: 12px; font-weight: 600; color: #52525b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pxp-metric-icon { width: 28px; height: 28px; flex-shrink: 0; border-radius: 8px; display: grid; place-items: center; background: #f4f4f5; color: #52525b; }
.pxp-metric-value { font-size: 26px; font-weight: 800; letter-spacing: -0.6px; color: #0f172a; margin-top: 2px; white-space: nowrap; line-height: 1.15; }
.pxp-metric-note { font-size: 11px; font-weight: 500; color: #71717a; margin-top: 6px; display: flex; align-items: center; gap: 5px; }
.pxp-toolbar { position: sticky; top: 0; z-index: 20; background: rgba(255,255,255,0.96); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px solid var(--line); border-radius: 11px; margin-bottom: 14px; flex-wrap: wrap; box-shadow: 0 2px 10px rgba(0,0,0,0.03); }
.pxp-search { display: flex; align-items: center; gap: 9px; flex: 1; min-width: 220px; max-width: 480px; border: 1px solid var(--line); background: #f9fbfd; border-radius: 8px; padding: 0 12px; height: 38px; color: #7b8aa5; }
.pxp-search input { border: 0; outline: 0; background: transparent; flex: 1; min-width: 0; font: inherit; font-size: 13.5px; color: #0f172a; }
.pxp-select-wrap { position: relative; display: inline-flex; align-items: center; }
.pxp-select { height: 38px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; padding: 0 34px 0 12px; color: #334155; font: inherit; font-size: 13px; font-weight: 500; appearance: none; -webkit-appearance: none; cursor: pointer; outline: none; transition: border-color .15s ease; }
.pxp-select:hover { border-color: #cbd5e1; }
.pxp-select:focus { border-color: #ff4b0b; box-shadow: 0 0 0 3px rgba(255,75,11,0.1); }
.pxp-select-chevron { position: absolute; right: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; color: #64748b; }
.pxp-table-wrap { background: #fff; border: 1px solid var(--line); border-radius: 12px; overflow: visible; box-shadow: 0 2px 10px rgba(0,0,0,0.02); }
@media(max-width:1150px){ .pxp-metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media(max-width:800px){ .pxp-content { padding: 16px 12px; } .pxp-heading h1 { font-size: 24px; } .pxp-heading-actions { width: 100%; margin-left: 0; } .pxp-heading-actions .pxp-btn { flex: 1; justify-content: center; } .pxp-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media(max-width:480px){ .pxp-metrics { grid-template-columns: 1fr; } .pxp-heading-actions { flex-wrap: wrap; } .pxp-heading-actions .pxp-btn { flex: auto; } }
```

## Archivo 2: `src/shared/styles/workspace.css`

```css
/* ═══════════════════════════════════════════════════════════════════════════
 * QawayLab Inventario — Design System & Workspace Shell (CSS Scoped)
 * Prefijo raíz único: .qaway-inventario-root
 * Escala tipográfica alineada al estándar oficial (13-Gestor_Proyectos).
 * ═══════════════════════════════════════════════════════════════════════════ */

.qaway-inventario-root {
  --font-sans: "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --inv-brand: #ff4b0b;
  --inv-brand-hover: #e03f06;
  --inv-ink: #0f172a;
  --inv-muted: #64748b;
  --inv-border: #e5ebf4;
  --inv-surface: #ffffff;
  --inv-bg: #f8fafc;

  font-family: var(--font-sans);
  color-scheme: light;
  color: var(--inv-ink);
  min-height: 100%;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.qaway-inventario-root *,
.qaway-inventario-root *::before,
.qaway-inventario-root *::after {
  box-sizing: border-box;
}

.qaway-inventario-root :focus-visible {
  outline: 2px solid var(--inv-brand);
  outline-offset: 2px;
}

.qaway-inventario-root ::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.qaway-inventario-root ::-webkit-scrollbar-track {
  background: transparent;
}

.qaway-inventario-root ::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 3px;
}

.qaway-inventario-root ::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}

@media (prefers-reduced-motion: reduce) {
  .qaway-inventario-root *,
  .qaway-inventario-root *::before,
  .qaway-inventario-root *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}

/* ── Contenedor único de módulo (WorkspaceShell) — sangrías idénticas al 100% ── */
.qaway-inventario-root .inv-workspace {
  width: 100%;
  max-width: 1800px;
  margin: 0 auto;
  padding: 20px 24px;
}

.qaway-inventario-root .inv-workspace.is-fullscreen {
  max-width: none;
  padding: 16px 20px;
}

.qaway-inventario-root .inv-capsule {
  background: var(--hub-surface, var(--inv-surface));
  border: 1px solid var(--hub-border, var(--inv-border));
  border-radius: 14px;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.03);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.qaway-inventario-root .inv-capsule-body {
  padding: 20px;
  flex: 1 1 auto;
  min-width: 0;
}

/* ── Escala tipográfica universal (mínimos oficiales GP) ── */
.qaway-inventario-root .inv-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.qaway-inventario-root .inv-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.qaway-inventario-root .inv-heading-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--hub-chip, #f4f4f5);
  border: 1px solid var(--hub-border, #e4e4e7);
  color: var(--hub-text, #18181b);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.qaway-inventario-root .inv-header h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.02em;
  color: var(--hub-text, var(--inv-ink));
}

.qaway-inventario-root .inv-header p {
  margin: 3px 0 0;
  font-size: 13.5px;
  font-weight: 400;
  line-height: 1.4;
  color: var(--hub-dim, var(--inv-muted));
}

.qaway-inventario-root .inv-head-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qaway-inventario-root .inv-card-title,
.qaway-inventario-root .inv-capsule h2 {
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--hub-text, var(--inv-ink));
}

.qaway-inventario-root .inv-card-subtitle {
  font-size: 12px;
  font-weight: 400;
  line-height: 1.4;
  color: var(--hub-dim, var(--inv-muted));
}

/* ── Botones y ViewSwitcher ── */
.qaway-inventario-root .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  height: 36px;
  padding: 0 13px;
  border-radius: 8px;
  border: 1px solid var(--hub-border, var(--inv-border));
  background: var(--hub-surface, #ffffff);
  color: var(--hub-text, var(--inv-ink));
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.qaway-inventario-root .btn:hover:not(:disabled) {
  background: var(--hub-hover, #f1f5f9);
}

.qaway-inventario-root .btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.qaway-inventario-root .btn.primary {
  background: var(--inv-brand);
  border-color: var(--inv-brand);
  color: #ffffff;
}

.qaway-inventario-root .btn.primary:hover:not(:disabled) {
  background: var(--inv-brand-hover);
  border-color: var(--inv-brand-hover);
}

.qaway-inventario-root .inv-view-switcher {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: var(--hub-chip, #f1f5f9);
  border: 1px solid var(--hub-border, var(--inv-border));
}

.qaway-inventario-root .inv-view-tab {
  height: 30px;
  padding: 0 11px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--hub-text-soft, #475569);
  font-family: var(--font-sans);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.qaway-inventario-root .inv-view-tab.is-active {
  background: var(--hub-surface, #ffffff);
  color: var(--hub-text, var(--inv-ink));
  font-weight: 700;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

/* ── Tablas estándar ── */
.qaway-inventario-root .inv-table th {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--hub-dim, var(--inv-muted));
}

.qaway-inventario-root .inv-table td {
  font-size: 12.5px;
  font-weight: 400;
  color: var(--hub-text, var(--inv-ink));
}

.qaway-inventario-root .inv-badge {
  font-size: 11.5px;
  font-weight: 700;
}

/* ── Toolbar de guardado / Undo-Redo ── */
.qaway-inventario-root .inv-sync-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 10px 14px;
  margin-bottom: 14px;
  border-radius: 10px;
  border: 1px solid var(--hub-border, var(--inv-border));
  background: var(--hub-surface-strong, #f8fafc);
}

/* ── Footer acoplado dentro de la cápsula del contenido ── */
.qaway-inventario-root .inv-capsule > footer.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 20px;
  border-top: 1px solid var(--hub-border, var(--inv-border));
  background: var(--hub-footer, #f8fafc);
  font-size: 12.5px;
  color: var(--hub-dim, var(--inv-muted));
}

.qaway-inventario-root .inv-footer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-right: 52px; /* resguardo visual frente al botón flotante del asistente */
}

@media (max-width: 768px) {
  .qaway-inventario-root .inv-workspace {
    padding: 14px 12px;
  }
  .qaway-inventario-root .inv-capsule-body {
    padding: 14px;
  }
  .qaway-inventario-root .inv-footer-actions {
    padding-right: 0;
  }
}
```
