# 2. Plan de Acción — Limpieza inmediata y las 3 mejoras estructurales

**Fecha:** 2026-12-02

---

## Parte A — Limpieza inmediata (ejecución directa)

1. **Eliminar 4 archivos sin consumidores:**
   - `src/modules/agenda/ItinerarioView.tsx`
   - `src/modules/equipos/EquipoColumnasModal.tsx`
   - `src/modules/sedes/sedes.css`
   - `src/modules/tareas/EstadoEjecucionCatalogoSelect.tsx`
2. **Erradicar el nombre legado `reuniones2`:**
   - Renombrar `src/modules/agenda/reuniones2Calendar.css` → `src/modules/agenda/agendaCalendar.css`.
   - Actualizar los 2 imports en `AgendaView.tsx` y `CronogramaCalendarioView.tsx`.
3. **Validar:** `npx tsc --noEmit` con `0` errores y `0` referencias residuales a `reuniones2Calendar.css`.

---

## Parte B — Plan de las 3 mejoras arquitectónicas (para ejecutar por fases)

### Mejora 1: `src/validations/` (esquemas Zod centralizados)
* **Objetivo:** Validar payloads de formularios, drawers y fichas antes de persistir en Supabase.
* **Estructura propuesta:**
  * `src/validations/cronograma.schema.ts`
  * `src/validations/tareas.schema.ts`
  * `src/validations/equipo.schema.ts`
* **Implicaciones positivas:** Detecta errores de tipo/campo antes de enviar a Postgres; elimina validaciones duplicadas entre UI y servicios; reduce errores `400` / `CHECK` en producción.
* **Implicaciones negativas / cuidados:** Requiere mantener sincronizados los esquemas con los `CHECK` constraints de Supabase para no generar doble fuente de verdad.

### Mejora 2: `src/config/` (configuración y slugs centralizados)
* **Objetivo:** Sacar rutas, slugs canónicos, etiquetas de módulos y parámetros estáticos fuera de `App.tsx` y de los `*View.tsx`.
* **Estructura propuesta:**
  * `src/config/routes.ts` (`MODULE_SLUGS`, `ELEMENT_DETAIL_BASE`, helpers de rutas canónicas)
  * `src/config/navigation.ts` (ítems de Sidebar y Topbar)
* **Implicaciones positivas:** Elimina rutas hardcodeadas en múltiples archivos (como ocurrió con `/gantt/elemento/`); `App.tsx` queda limpio como shell puro.
* **Implicaciones negativas / cuidados:** Ninguna relevante, siempre que no se mezcle lógica de negocio ni secretos dentro de `config/`.

### Mejora 3: `src/tests/` (cobertura sistemática por servicio y flujo)
* **Objetivo:** Cubrir con Vitest las reglas críticas de sincronización manual, permisos y servicios Supabase.
* **Estructura propuesta:**
  * `src/tests/useModoSync.test.ts`
  * `src/tests/gestorEquipoService.test.ts`
  * `src/tests/gpTareasService.test.ts`
* **Implicaciones positivas:** Permite refactorizar nombres, mover carpetas y cortar legado con red de seguridad automática; evita regresiones de permisos o pérdida de cambios.
* **Implicaciones negativas / cuidados:** Requiere disciplina para actualizar mocks cuando cambie el esquema de BD; evitar mocks irreales que oculten fallos de RLS.
