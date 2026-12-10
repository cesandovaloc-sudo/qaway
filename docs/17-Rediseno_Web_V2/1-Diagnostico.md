# 1. Diagnóstico — Rediseño Web v2 (Aislamiento CSS Scoped y Tokens)

**Fecha:** 2026-12-06  
**Alcance:** Carpeta aislada `src/pages/14-web-v2/` (sin alterar originales ni `siteVisibility.js`).

## Hallazgos iniciales
1. `src/pages/8-landings/8-desarollo web/styles/qaway-landing.css` definía `:root` global con tokens naranja (`#ff4b0b`, `#fd5605`, `#cc3c09`, `#fff2eb`) y `ExitIntentModal.jsx` repetía `#ff4b0b` / `#fd5605` inline.
2. `src/pages/8-landings/0-hub/3-inventario/MondayInventarioLandingPage.jsx` usaba acentos `#6161ff`, `#4b4be8` y `#a25ddc` directos en clases Tailwind.
3. Era necesario aislar las copias v2 bajo un prefijo raíz único (`.qw-v2`) y una única fuente de tokens (`shared/tokens.css`) sin modificar las páginas originales ni contaminar la web actual.
