# 1. Índice — Soluciones de incidentes del Hub

**Fecha de traslado:** 02-dic-2026
**Origen:** `src/pages/5-qaway-hub/0-SOLUCIONES/` (documentación que vivía dentro del código).
**Motivo:** la documentación de casos resueltos no es código, no se importa y no debe viajar dentro de `pages/`. Se trasladó a `docs/` conservando el contenido original; solo se corrigieron las rutas internas y los nombres de archivo.

---

## 1. Contenido

| # | Documento | Caso | Fecha del caso | Alcance | Estado |
|---|---|---|---|---|---|
| 2 | `2-Popup_y_alta_tenant.md` | Lentitud del modal de tenant, colisión `tenants_slug_key`, popup obligatorio de cambio de contraseña y proyectos vacíos de DIGERE MINEDU | 20-nov-2026 | Web + app Hub (frontend) | Resuelto |
| 3 | `3-Destello_carga_inicial.md` | Destello de interfaz vacía al entrar al Gestor de Proyectos 2 y unificación de la vista de carga | 20-nov-2026 | App específica `13-Gestor_Proyectos` | Resuelto |
| 4 | `4-Reset_password_tenant.md` | El enlace de recuperación cae en `/hub/panel` y el tenant ve el panel antes del F5 | 20-nov-2026 | Web compartida (auth, router, guard) | Resuelto; pendiente verificar Redirect URLs en el Dashboard de Supabase |

---

## 2. Renombrado aplicado

| Antes | Después |
|---|---|
| `0-SOLUCIONES/1-Pop Up.txt` | `docs/11-Soluciones_incidentes_hub/2-Popup_y_alta_tenant.md` |
| `0-SOLUCIONES/2-Destello-carga-inicial.md` | `docs/11-Soluciones_incidentes_hub/3-Destello_carga_inicial.md` |
| `0-SOLUCIONES/2-Email_correo.txt` | `docs/11-Soluciones_incidentes_hub/4-Reset_password_tenant.md` |

Se eliminó la numeración duplicada (`2-Destello` y `2-Email`) y se pasó todo a `.md` (el contenido ya era Markdown).

---

## 3. Referencias actualizadas

- 5 comentarios de código en `13-Gestor_Proyectos` (`CronogramaView`, `EquipoView`, `ResumenView`, `SedesView`, `perfilVisibleService`) ahora apuntan a `docs/11-Soluciones_incidentes_hub/2-Popup_y_alta_tenant.md`.
- 2 instrucciones de agentes (`15-qaway-tienda/doc/AGENTS.md` y `Nueva carpeta (2)/doc/AGENTS.md`) ahora indican buscar casos en `docs/11-Soluciones_incidentes_hub`.
- Enlaces internos entre los tres documentos corregidos.

**No se modificó** la bitácora histórica `13-Gestor_Proyectos/docs/9-Credenciales-y-auditoria/9.2-Ejecucion-y-verificacion.md:87`, que menciona `0-SOLUCIONES/` como parte del estado de una fecha pasada. Alterarla falsearía el registro.

---

## 4. Cómo agregar un caso nuevo

1. Crear el siguiente número correlativo en esta carpeta: `5-<Caso_corto>.md`.
2. Usar la plantilla que ya trae el documento `4-Reset_password_tenant.md` (síntoma, causa raíz con `archivo:línea`, solución, verificación sin `dist`, "no repetir", pendiente externo).
3. Añadir la fila correspondiente a la tabla de la sección 1.
4. Si el caso toca base de datos, seguir la norma de `docs/`:
   - preparar el SQL como borrador dentro de `docs/`,
   - al ejecutarlo y validarlo, moverlo a `supabase/migrations/` con formato `YYYYMMDDHHMMSS_nombre.sql`,
   - marcarlo **[EJECUTADO Y VALIDADO]** con fecha y resultado.
