# 4-herramientas-publicas

Carpeta unificada para **herramientas públicas y utilidades de captación de leads** de Qaway Lab (descargadores, optimizadores, etc.). Son herramientas puntuales orientadas a tráfico abierto / lead-magnet, distintas a las apps SaaS multi-módulo del Hub.

## Contenido actual

| Subcarpeta | Entrada | Ruta(s) en `AppRouter.jsx` | Estado |
| :--- | :--- | :--- | :--- |
| `1-descargador-ig/` | `InstagramExtractorPage.jsx` | `/hub/descargador-ig` | Borrador (`published: false`), consume `/api/tools/instagram/extract` |
| `2-optimizador-webp/` | `OptimizadorWebpHubPage.jsx` | `/hub/optimizador-webp` (y redirect desde `/recursos/optimizador-webp`) | Activa (pública) |
| `3.1-app_capturador/` | `index.jsx` | `/hub/capturador-previews` | Activa (solo dev): UI + motor Puppeteer/Sharp en `server/` |

## Deuda frente a `docs/13-Estandar_creacion_apps_hub`

Estas herramientas **no** implementan el estándar completo de apps del Hub (`docs/13-Estandar_creacion_apps_hub/3-Cambios_y_validacion.md`) porque hoy son utilidades simples de una sola vista:

- **Estructura:** Son páginas `.jsx` sueltas (sin `src/modules/<modulo>/<Modulo>View.tsx`, `src/config/routes.ts`, `src/validations/*` ni `src/tests/moduleCoverage.test.ts`).
- **UI / Shell:** No usan `WorkspaceShell`, `ModuleHeader`, `ModuleFooter` ni CSS scoped bajo prefijo raíz único de app.
- **Tipado:** Están en `.jsx` (no bajo `tsconfig` estricto con `npx tsc -b` propio).

**Criterio:** Mientras sigan siendo utilidades públicas de una sola pantalla, esta deuda es aceptable. Si alguna evoluciona a app SaaS multi-módulo del Hub o requiere persistencia en Supabase por empresa (`empresa_id` + RLS), aplicar el checklist completo de `docs/13-Estandar_creacion_apps_hub/`.
