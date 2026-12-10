# Fase 0 — Línea base verde y shell único

**Fecha:** 2026-12-07
**Alcance:** `src/App.tsx`, `AcademyAppPage.jsx`, nuevos `src/AcademyRoutes.tsx` y `src/AcademyProviders.tsx`, `src/hooks/useAuthGuard.ts`, `src/lib/types.ts`, `src/types/shared-hub-modules.d.ts`, `src/pages/student/Resources.tsx`, `index.html`.
**Validación:** `npm run typecheck` dentro de `3-academy` — **verde (0 errores)**. No se ejecutó `npm run build`.

---

## 0.1 TS2657 de `src/App.tsx`

- **Antes:** `return (<ScrollToTop /><AuthProvider>…)` con dos raíces hermanas.
- **Después:** el archivo se redujo a la entrada standalone; el `ScrollToTop`, `AuthProvider` y `ErrorBoundary` viven en `src/AcademyProviders.tsx`.
- **Efecto:** desaparece TS2657 y, con él, los 14 errores que ocultaba.

## 0.2 Errores que el TS2657 ocultaba

| Error | Corrección aplicada |
|---|---|
| `TS7016` en `config/auth` y `router/sessionCache` | Nuevo `src/types/shared-hub-modules.d.ts` con firmas reales. Sin `any`: `isSuperAdmin`, `logoutUser`, `getSesionCompartida` (devuelve `Session` de Supabase), `consultaCacheada<T>` e invalidadores. |
| `TS7031/TS7006` en `AuthContext.tsx` | Resueltos por la declaración anterior: `nextSession` es `Session \| null` y `error` es `unknown`. |
| `TS2322` en `Login.tsx:32` y `Register.tsx:32` | `useAuthGuard` ahora declara una **unión discriminada** (`loading \| redirect \| allow`) con `target: string` obligatorio en `redirect`. No se tocaron las páginas. |
| `TS2339` de `type`/`description` en `LessonV2.tsx` | `Lesson` declara ambos campos opcionales, documentando que **la tabla `acad_lessons` no tiene esas columnas** (verificado contra Supabase Central). No se agregaron al `select` porque PostgREST fallaría con “column does not exist”. V2 los trata como opcionales y conserva sus fallbacks. |
| `TS2345` en `Resources.tsx:556` | El enlace “Ir al curso” solo se renderiza si `group.course.slug` existe. Sin `!`. |

> **Deuda registrada:** `acad_lessons` no tiene `type` ni `description`. La rama de quiz de V2 (`isQuiz`) queda inactiva hasta que exista el campo o se derive de `acad_quizzes`. Se documenta en la Fase 4 y no se aplicó DDL.

## 0.3 Shell único

- **Nuevo `src/AcademyRoutes.tsx`:** un solo árbol de rutas con `mode: 'hub' | 'standalone'`.
  - `hub`: index → `/academy/app/cursos`, público sin `SimpleLayout` (lo aporta la web), auth delega en el login central (`RedirectToHubAuth`), incluye `explorar`/`rutas`.
  - `standalone`: index → `cursos` (con `basename`), público/auth con `SimpleLayout`, auth propio (`Login`/`Register`/`Recover`).
  - Se conservan las dos variantes de `StudentLessonGate`: el Hub redirige a `/login?redirect=…` y el standalone a `/acceder` + panel por rol.
- **Nuevo `src/AcademyProviders.tsx`:** `AuthProvider` + `ErrorBoundary` + `ScrollToTop` opcional. Un solo lugar para los providers (y base para montar los contextos de datos en la Fase 2).
- **`AcademyAppPage.jsx`:** entrada delgada que monta `AcademyProviders` + `AcademyRoutes mode="hub"` dentro de `.academy-app-root`.
- **`src/App.tsx`:** entrada delgada que monta `BrowserRouter basename={ACADEMY_BASE}` + `AcademyProviders scrollToTop` + `AcademyRoutes mode="standalone"`.
- **`index.html`:** apuntaba a `/src/main.jsx` (inexistente); ahora apunta a `/src/main.tsx`. Sin esto el modo standalone no arrancaba.

**Criterio cumplido:** una sola definición de rutas; agregar una ruta ya no exige editar dos archivos.

## 0.4 Decisión sobre `LessonV2`

Se mantiene (decisión aprobada). No se modificó su diseño ni su árbol visual en esta fase; solo se completaron los tipos que faltaban para que compile. La corrección de su ciclo de vida se hace en la Fase 1 con un stack V2 propio.

## 0.5 Resultado

```text
> qaway-academy@0.0.0 typecheck
> tsc --noEmit
(0 errores)
```

**Archivos nuevos:** `src/AcademyRoutes.tsx`, `src/AcademyProviders.tsx`, `src/types/shared-hub-modules.d.ts`.
**Archivos deliberadamente intactos:** `src/pages/student/Lesson.tsx` (V1), `src/layouts/LessonLayout.tsx`, `src/hooks/useVideoProgress.ts`, `src/lib/services/progress.ts`.
