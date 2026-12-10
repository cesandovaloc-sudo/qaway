# 3. Cambios y Validación — Limpieza de archivos sin uso y mejoras estructurales

**Fecha:** 2026-12-02

---

## 1. Cambios aplicados (Parte A — Limpieza inmediata)

* **Archivos eliminados (`0` consumidores en `src/`):**
  - `src/modules/agenda/ItinerarioView.tsx`
  - `src/modules/equipos/EquipoColumnasModal.tsx`
  - `src/modules/sedes/sedes.css`
  - `src/modules/tareas/EstadoEjecucionCatalogoSelect.tsx`
* **Renombrado de legado `reuniones2`:**
  - `src/modules/agenda/reuniones2Calendar.css` → `src/modules/agenda/agendaCalendar.css`
  - Actualizados los imports en `src/modules/agenda/AgendaView.tsx` y `src/modules/agenda/CronogramaCalendarioView.tsx`.

---

## 2. Cambios aplicados (Parte B — 3 mejoras estructurales)

* **`src/config/`**
  - `src/config/routes.ts`: centraliza `PROJECT_BASE_ROUTE`, `ELEMENT_DETAIL_BASE`, `buildElementDetailUrl`, `isElementDetailPath`, `readStoredModule` y `resolveModuleFromPath`.
  - `src/config/navigation.ts`: centraliza `MODULE_LABELS`.
  - Conectados `src/App.tsx` y `src/components/Topbar.tsx` a `src/config/`.
* **`src/validations/` (cobertura 100% de módulos)**
  - `src/validations/cronograma.schema.ts` (`validateCronogramaItem`)
  - `src/validations/tareas.schema.ts` (`validateTareaPayload`)
  - `src/validations/equipo.schema.ts` (`validateIntegrantePayload`)
  - `src/validations/agenda.schema.ts` (`validateAgendaItem`)
  - `src/validations/sedes.schema.ts` (`validateSedePayload`)
  - `src/validations/reportes.schema.ts` (`validateReporteSedePayload`)
  - `src/validations/configuracion.schema.ts` (`validateConfiguracionCronograma`)
  - `src/validations/index.ts` (registro maestro `MODULE_VALIDATORS` + `VALIDATION_EXEMPT_MODULES`)
* **`src/tests/`**
  - `src/tests/validations.test.ts`
  - `src/tests/routesConfig.test.ts`
  - `src/tests/gestorEquipoService.test.ts`
  - `src/tests/moduleCoverage.test.ts` (verifica automáticamente por filesystem que ningún módulo en `src/modules/` quede fuera de `MODULE_VALIDATORS`)
* **`AGENTS.md` (`13-Gestor_Proyectos/AGENTS.md`)**
  - Agregada la regla `🔒 Regla de Cobertura Transversal Obligatoria (100% de Módulos)`.

---

## 3. Validación

* **`npx tsc --noEmit`:** ejecutado en `13-Gestor_Proyectos` tras los cambios finales, código de salida `0` (sin errores).
* **Búsqueda de referencias residuales:** `0` coincidencias para `reuniones2Calendar`, `ItinerarioView`, `EquipoColumnasModal`, `sedes.css` y `EstadoEjecucionCatalogoSelect` en `src/`.
* **`npx vitest run src/tests`:** en esta sesión el sandbox de `13-Gestor_Proyectos` bloquea la escritura temporal de Vite en `1-qawaylab-web/node_modules/.vite-temp` (`EPERM`); pendiente de correr desde la raíz `1-qawaylab-web`.
