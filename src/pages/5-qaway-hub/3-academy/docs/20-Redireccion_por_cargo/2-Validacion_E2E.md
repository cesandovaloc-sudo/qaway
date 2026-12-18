# 20. Validación E2E — redirección por cargo

**Fecha:** 2026-12-18
**Servidor:** `http://localhost:4100`
**Herramienta:** `npx -y @playwright/cli@latest`

Las credenciales se leyeron desde `C:\Users\csand\.qaway-e2e\credentials.env`, fuera del repositorio. **No se copiaron valores al repositorio ni a esta documentación**; en los comandos se usaron las variables `ACADEMY_ADMIN_TENANT_*`, `ACADEMY_TEACHER_*` y `ACADEMY_STUDENT_*`. Las sesiones del navegador (`qaway-teacher`, `qaway-admin2`, `qaway-student`, `qaway-public`) se cerraron al terminar.

---

## Caso 1 — Docente desde `/academy/app/cursos` (bug reportado)

| Paso | Resultado |
| --- | --- |
| Login docente con `redirect=/academy/app/docente` | `/academy/app/docente` |
| Navegar a `/academy/app/cursos` y hacer hover en `Academy` | submenú con `Mi panel` → `/url: /academy/app` |
| Clic en `Mi panel` | pestaña nueva en `/academy/app`, resuelve a **`/academy/app/docente`** |
| Snapshot final | shell `qaway ACADEMY · Docente`, menú `DOCENCIA`, control `Vista: Docente`, usuario `Docente Dos E2E · Docente`, encabezado `Panel Docente` |

Antes del fix, el mismo recorrido terminaba en `/academy/app/panel` con `Vista: Estudiante`.

## Caso 2 — Admin tenant

| Paso | Resultado |
| --- | --- |
| Login con `redirect=/academy/app` (enlace genérico) | **`/academy/app/admin`** |
| Navegación directa a `/academy/app` con la sesión activa | **`/academy/app/admin`** |

Shell verificado en el recorrido anterior: `qaway ACADEMY · Administrador`, sección `ADMINISTRACIÓN`, control `Vista: Administrador`. No aparece `/panel` ni `/docente`.

## Caso 3 — Alumno

| Paso | Resultado |
| --- | --- |
| Login con `redirect=/academy/app` | **`/academy/app/panel`** |
| Navegación directa a `/academy/app` con la sesión activa | **`/academy/app/panel`** |

Snapshot final: shell `qaway ACADEMY · Estudiante`, menú `APRENDIZAJE`, usuario `Alumno Uno E2E · Estudiante`.

## Caso 4 — Sin sesión y enlace público

| Paso | Resultado |
| --- | --- |
| Abrir `/academy/app` sin sesión | **`/academy/app/cursos`** (catálogo público, 15 cursos) |
| Hover en `Academy` | `Acceder` → `/url: /login?redirect=/academy/app` |

## Deep links comprobados como no modificados

- El enlace de primer acceso de `NewTenantModal` sigue siendo `/login?redirect=/academy/app/admin` (verificado en el caso 18 y conservado en este cambio).
- Las credenciales copiadas desde la vista global de tenants siguen usando `/academy/app/admin` (`isGlobalTenantsView`).
- Los enlaces a cursos públicos `/academy/app/cursos/:slug` y a secciones internas `/docente/...`, `/admin/...` no se alteraron.

## Consola

Los cuatro recorridos terminaron con **0 errores de consola**. Se observaron únicamente warnings preexistentes: `Multiple GoTrueClient instances detected in the same browser context` y avisos de `recharts` por contenedores sin dimensiones. Ninguno fue introducido por este cambio.

## Conclusión

La entrada neutral `/academy/app` resuelve correctamente los tres cargos y el caso sin sesión. El flujo reportado (docente que hacía clic en `Acceder`/`Mi panel` desde `/academy/app/cursos`) ahora abre el panel docente. El enlace de primer acceso del tenant permanece en `/academy/app/admin`.
