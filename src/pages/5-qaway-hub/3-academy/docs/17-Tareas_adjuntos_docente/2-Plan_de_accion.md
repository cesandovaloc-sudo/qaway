# 2 · Plan de acción — adjuntos y edición de tareas docentes

**Fecha:** 2026-12-18 · **Estado:** Ejecutado (ver `3-Cambios_y_validacion.md`)

## Modo y alcance confirmados por el usuario

- **Visual:** conservar el estilo actual; la app ya está creada. No se crea ni modifica el diseño, solo mejoras puntuales.
- **Flujo:** docente adjunta archivos al crear/editar la tarea y puede editar la tarea ya creada. La subida por alumno queda fuera de esta ronda.

## Compuerta previa

`qaway-validation-gate` detectó que `acad_tasks` no tenía columna de adjunto. Como eso cambia el modelo de datos, se propuso el plan mínimo y se esperó aprobación. El usuario eligió **“Aprobar plan mínimo”**.

## Fases

| Fase | Acción | Criterio de aceptación |
|---|---|---|
| 0 · Inventario | Ejecutar `inventory.mjs` sobre `3-academy` y leer referencias del bootstrap | Inventario obtenido (179 archivos, modo `dual`); sin cambios de shell ni de ruta |
| 1 · BD compartida | Agregar `attachment_path` y `attachment_name` nullable a `public.acad_tasks` con `COMMENT ON COLUMN` | Columnas existentes y visibles en `information_schema`; sin bucket ni política nueva |
| 2 · Servicio | Extender `tasks.ts`: selección de columnas, URL firmada en lote, upload con límite de 20 MB, create/edit/remove/delete con rollback de archivo | `npm run typecheck` sin errores; una sola escritura de BD al editar con archivo nuevo |
| 3 · Pantalla docente | Pasar `courseId` a `TaskEditor` desde `CourseManage`; agregar botón `Editar`, input `file`, quitar/reemplazar adjunto y mostrar enlace firmado | Misma apariencia y tokens; sin cambios de layout global |
| 4 · Pantalla alumno | Mostrar el archivo adjunto de la tarea como enlace firmado en `TaskSubmitter` | Solo lectura; sin nuevo formulario de subida |
| 5 · Cierre | `qaway-validation-gate` → `security-audit` guiado → docs → commit | Medición antes/después, pruebas negativas, docs y commit Conventional Commits |

## Decisiones técnicas

1. **Ruta interna, nunca URL pública.** Se guarda `${courseId}/tasks/${taskId}/<timestamp>-<nombre>.<ext>` en `attachment_path`. La UI recibe `attachment_url` calculado en memoria con `createSignedUrls` (3600 s).
2. **Una sola consulta de firma por carga.** `getLessonTasks` junta todas las rutas en un lote; no hay `await` dentro de `map`/`for` para resolución de URLs.
3. **Edición atómica.** `updateLessonTaskWithAttachment` sube el archivo primero y hace un único `UPDATE` con título, descripción y adjunto; si falla la BD, retira el archivo subido. El archivo anterior se borra solo después del `UPDATE` exitoso.
4. **Creación compensada.** Si falla el adjunto al crear, se elimina la tarea recién creada para no dejar registros incompletos.
5. **Límite de 20 MB en cliente**, por debajo del límite de 50 MB del bucket, alineado con `uploadResource`.
6. **Sin `anon`, sin `USING (true)` y sin `SECURITY DEFINER` nuevo.** Se conservan las políticas existentes.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Escribir `attachment_path` de otro curso | La ruta se genera en cliente con `courseId` cargado desde `course`; la política de Storage rechaza prefijos de cursos ajenos (verificado con `42501`) |
| Firma expirada en pantallas abiertas mucho tiempo | URL de 1 hora; se recalcula al recargar la vista, mismo criterio que `resources.ts` |
| Huérfanos de Storage | Rollback en fallos de BD, limpieza al quitar/reemplazar/eliminar desde la UI; se documenta el caso de borrado externo como deuda |
| Cambio visual no deseado | Se reutilizan `input-field`, `label-field`, `btn-primary`, `btn-secondary`, `badge-primary`, iconos `lucide-react` y el modal existente |

## Criterios de no ejecución

Se habría detenido si el plan exigiera tabla nueva, tocar datos de producción o relajar seguridad. Ninguna de esas condiciones se presentó: la migrate es aditiva y los permisos no se modificaron.
