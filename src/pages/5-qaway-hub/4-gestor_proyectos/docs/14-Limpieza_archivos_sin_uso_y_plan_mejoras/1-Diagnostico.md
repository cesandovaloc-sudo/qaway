# 1. Diagnóstico — Archivos sin uso, nombres heredados (`reuniones2`) y brechas de arquitectura

**Fecha:** 2026-12-02  
**Alcance:** `src/pages/5-qaway-hub/13-Gestor_Proyectos/src/modules/`

---

## 1. Hallazgos de archivos sin consumidores (`0` imports en `src/`)

Tras auditar todos los archivos `.ts`, `.tsx` y `.css` dentro de `src/modules/`, se identificaron **4 archivos completamente muertos** (sin ningún `import` ni referencia activa):

| Archivo | Módulo | Estado | Acción |
|---|---|---|---|
| `src/modules/agenda/ItinerarioView.tsx` | `agenda` | 0 imports | Eliminar |
| `src/modules/equipos/EquipoColumnasModal.tsx` | `equipos` | 0 imports | Eliminar |
| `src/modules/sedes/sedes.css` | `sedes` | 0 imports | Eliminar |
| `src/modules/tareas/EstadoEjecucionCatalogoSelect.tsx` | `tareas` | 0 imports | Eliminar |

---

## 2. Aclaración sobre archivos activos con nombre heredado

* **`src/modules/agenda/reuniones2Calendar.css`:** **Sí está en uso.** Es importado por:
  * `src/modules/agenda/AgendaView.tsx` (línea 16)
  * `src/modules/agenda/CronogramaCalendarioView.tsx` (línea 25)
  * *Diagnóstico:* No se debe eliminar; se renombra a `agendaCalendar.css` para erradicar el nombre heredado `reuniones2`.
* **`src/modules/sedes/SedesGeneralView.tsx`:** **Sí está en uso.** Se carga con `lazy(() => import('./SedesGeneralView'))` desde `SedesView.tsx` (línea 33).

---

## 3. Brechas estructurales identificadas (comparativa de arquitectura)

1. **`src/validations/` inexistente:** las validaciones de formularios y payloads hacia Supabase viven dispersas dentro de vistas y servicios.
2. **`src/config/` inexistente en la app:** slugs de módulos, constantes de navegación y catálogos estáticos residen dentro de `App.tsx` y de los propios `*View.tsx`.
3. **`src/tests/` parcial:** existen pruebas puntuales (`table-engine`, `organigrama`, `organizacionSeguridad`), pero falta cobertura sistemática de servicios críticos (`gpTareasService`, `gestorEquipoService`, `gestorCronogramaService`) y del flujo `useModoSync`.
