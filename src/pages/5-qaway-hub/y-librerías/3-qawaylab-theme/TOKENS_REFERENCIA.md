# Tokens preservados — Qaway Lab Theme (snapshot de referencia)

> Propósito: preservar los tokens/reglas actuales de `3-qawaylab-theme` antes de unificar con la línea oficial del **Gestor de Proyectos** (`4-gestor_proyectos`).
> Fuente: `src/index.css`, `src/theme/types.ts`, `src/theme/data/brandPresets.ts`.
> Fecha de snapshot: 2026-12-14.

## 1) Tokens base de la app (CSS real — `src/index.css`)

```css
@theme {
  --color-primary: #0f172a;
  --color-surface: #f8fafc;
  --color-accent: #ff4b0b;
  --color-accent-dark: #dc3d00;
  --color-line: #e2e8f0;
  --color-success: #16a34a;
  --font-sans: 'Outfit', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

Base layer: `body` usa `--font-sans`, fondo `--color-surface`, texto `--color-primary`; `:focus-visible` outline `--color-accent`; respeta `prefers-reduced-motion`.

## 2) Modelo de tokens (3 capas — `src/theme/types.ts`)

- **Primitivos (`PrimitiveTokens`)**: paletas tonales (50–950) para `brand/neutral/success/warning/danger`, escalas `radii` (`none/sm/md/lg/xl/full`) y `spacing` (`1/2/3/4/6/8/12`).
- **Semánticos (`SemanticTokens`)**: `bgPage/bgSurface/bgSurfaceRaised/bgSurfaceOverlay`, acciones (`actionPrimary*`, `actionSecondary*`), texto (`textPrimary/Secondary/Muted/OnAccent`), bordes (`borderDefault/Subtle/Strong`), feedback (`feedbackSuccess/Warning/Danger`), `radiusDefault`, `buttonStyle`.
- **Tema completo (`DesignSystemTheme`)**: `mode (light|dark)`, `brandHex`, `neutralHex`, tipografía (`fontDisplay/fontBody/headingSize/bodySize`), `radiusValue`, `buttonStyle`, `gradient {angle,from,via?,to}`, `primitives`, `semantics.light` y `semantics.dark`.
- **Tokens de preset (`ThemeTokens`)**: accent/accentLight/accentDark/neutral, background/surface/ink/muted/border, fontDisplay/fontBody, headingSize/bodySize, radius, buttonStyle (`solid|outline|pill`), spacing, gradient.

## 3) Preset oficial Qaway (conservar como referencia de marca)

`id: qaway-official` — "Qaway Lab" (Digital Agency)
- accent `#ff4b0b` · accentLight `#ff7844` · accentDark `#dc3d00`
- background `#ffffff` · surface `#f8fafc` · ink `#0f172a` · muted `#64748b` · border `#e2e8f0`
- fontDisplay/fontBody `'Outfit', system-ui, sans-serif` · heading `2.6rem` · body `1rem`
- radius `12` · buttonStyle `solid` · spacing `24`
- gradient `135deg, #ff4b0b → #ea580c → #0f172a`

## 4) Otros presets preservados (catálogo completo en `brandPresets.ts`)

| id | Nombre | Categoría | accent | ink | background | surface | font |
|---|---|---|---|---|---|---|---|
| qaway-official | Qaway Lab | Oficial | #ff4b0b | #0f172a | #ffffff | #f8fafc | Outfit |
| burger-street | Smash & Co. Burgers | Gastronomía | #f59e0b | #fafaf9 | #0c0a09 | #1c1917 | Space Grotesk |
| accounting-legal | Silva & Asociados | Corporativo | #1e3a8a | #0f172a | #f8fafc | #ffffff | Inter |
| tech-saas | CloudFlow Platform | Tecnología | #6366f1 | #f9fafb | #090d16 | #111827 | Outfit/Inter |
| eco-wellness | BioBotanics Lab | Salud | #059669 | #064e3b | #f0fdf4 | #ffffff | Outfit |
| artisan-cafe | Origen Tostadores | Artesanal | #c2410c | #451a03 | #fffbeb | #fef3c7 | Georgia/Outfit |
| agentes-obsidian-indigo | Agentes Studio · Obsidian Índigo | Agentes Studio | #5B4EF0 | #14142B | #F6F7FB | #FFFFFF | Inter |
| agentes-indigo-clasico | Agentes Studio · Índigo Clásico | Agentes Studio | #3B49DF | #0F172A | #F8FAFC | #FFFFFF | Inter |

> Nota: los presets incluyen además `content` (copy/metrics) y `gradient`; el detalle completo sigue en `src/theme/data/brandPresets.ts` (fuente de verdad).

## 5) Línea oficial de referencia a unificar (Gestor de Proyectos — `4-gestor_proyectos/src/styles.css`)

Tokens corporativos v4.0 (scope `.qm-root/.gantt-element-page/...`, referencia "oficial" indicada por el equipo):
- canvas `#f4f7fb` · surface `#ffffff` · surface-subtle `#f8fafc`
- text main `#0f172a` · text body `#334155` · text muted `#64748b`
- border light `#e2e8f0` · border card `#e9eef5`
- azul proyecto/acción `#3b82f6` (bg `#eff6ff`, text `#1d4ed8`); azul acción Gantt `#0066ff`
- semáforo: green `#10b981` / yellow `#f59e0b` / red `#ef4444` / gray `#94a3b8` (+ bg/text/dot por estado)
- hoy/violeta `#6254ec`; sidebar navy `#19283b`
- font Inter (`--font-sans`) · escala `h1 23px / h2 18px / h3 15.5px / metric 24px / body 14.5px / body-sm 14px / meta 12.5px / meta-sm 12px`
- radius card `10px` · sombras card/hover definidas

## 6) Observaciones para la unificación (no aplicado, solo registro)

- **Coinciden (base neutra):** ink/main `#0f172a`, surface/canvas suave `#f8fafc`, muted `#64748b`, border `#e2e8f0`, fuente de trabajo Inter en gestor/inventario.
- **Difieren (decisión de marca):** acento de marca Qaway `#ff4b0b` (theme/inventario) vs. azul de acción/producto `#3b82f6/#0066ff` (gestor). El gestor usa Inter; el preset oficial del theme usa Outfit.
- **Inventario (`8-inventario`)** ya alinea brand `#ff4b0b`, ink `#0f172a`, surface `#f8fafc` y modos hub (`blanco/grises/contraste/oscuro`) con Inter; conviene tomarlo como referencia de implementación ya migrada.
- Al unificar, definir una sola fuente de verdad: ¿acento de marca naranja vs. azul de UI?, ¿Outfit o Inter como display?, y centralizar en un set de tokens compartido (este theme o un paquete común).
