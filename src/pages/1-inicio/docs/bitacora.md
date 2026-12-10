# Bitácora — 1-inicio

## 2026-12-10 — Migración de la home a la web azul

**Resultado:** `/` sirve la home azul. La naranja queda congelada sin entrar al bundle.

### Qué se hizo

1. `src/pages/14-web-v2/home/HomeV2Page.jsx` se movió a `src/pages/1-inicio/InicioPage.jsx` (con `git mv`, historia preservada) y el componente se renombró de `HomeV2Page` a `InicioPage`.
2. La home naranja anterior se renombró a `InicioPageLegacy.jsx`. Quedó sin importar, por lo que Vite no la incluye ni carga su `inicio.css`.
3. Los 6 imports relativos del archivo azul se reescribieron a alias absoluto contra `@/pages/14-web-v2/...` (shell, tipografía, rutas, testimonios, CSS de landing y el hero `Hero-1.webp` de 80 KB).
4. `V2_ROUTES.home` pasó de `'/v2'` a `'/'`: el logo de `NavbarV2`, `FooterV2` y los headers de landing ya apuntan a la home canónica.
5. En `src/router/AppRouter.jsx`:
   - se eliminó el lazy `HomeV2Page`;
   - `/` se monta como ruta **top-level**, fuera de `<Route element={<Layout />}>`;
   - se quitó el `<Route index>` del grupo `Layout`;
   - `/v2` quedó como `<Navigate to="/" replace />`.

### Por qué top-level y no dentro de `Layout`

`WebV2Layout` ya renderiza `NavbarV2` + `FooterV2`. Si la home se montaba dentro de `<Layout />`, se servían dos navbars y dos footers superpuestos. Es el "doble shell" identificado como bloqueo principal en `docs/17-Rediseno_Web_V2/1-Diagnostico.md`.

### Lo que no hubo que tocar

`publicPathAllowList` ya incluía `/`, `seoByPath['/']` ya existía con canonical correcto y `sitemap.xml` ya listaba la raíz. El checklist SEO se cumple sin cambios.

### Bloqueo de build encontrado y resuelto

`npm run build` fallaba **antes** de esta migración por deuda previa: el escáner de rutas de `src/config/routesRegistry.js` usa `import.meta.glob('/src/pages/**/*.{jsx,tsx}')` y arrastraba al bundle dos carpetas que no son páginas:

- `5-qaway-hub/z-gestor-proyectos-eliminar/` (app retirada, prefijo `z-`): 3 imports apuntan a `5-gestor-de-proyectos/`, ruta que ya no existe.
- `5-qaway-hub/8-inventario/imagen-diseño/` (maquetas visuales): importa `../../../hooks/useDismissOnEscapeOrOutside`, inexistente.

Se añadieron dos exclusiones al glob, con el mismo patrón que ya usaba el archivo para landings y bootcamp. `npm run build` pasa completo (incluido el prerender de 10 artículos).

### Riesgos vivos

- `InicioPageV3.jsx` (variante naranja, 72 KB) sigue servida en `/inicio-v3`. No se tocó.
- `index.css` mantiene la marca global en naranja; la home azul no consume esos tokens, pero otras páginas sí.

### Validación

- `vite build --mode public`: 0 errores atribuidos a `1-inicio`, `AppRouter` o `routes.js`.
- `npm run build` completo: exit 0 + prerender de 10 artículos.
- Dev server: `GET /` → 200; `GET /src/pages/1-inicio/InicioPage.jsx` → 200 (145 KB transformados); `GET /src/router/AppRouter.jsx` → 200.
