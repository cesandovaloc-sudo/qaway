# 1. Diagnóstico — Limpieza profunda carpeta por carpeta (`src/`)

**Fecha:** 2026-12-02  
**Alcance:** Todo `src/` de `13-Gestor_Proyectos` (`components/`, `shared/`, `services/`, `modules/*/`).

---

## 1. Archivos completamente sin uso (`0` imports en `src/`)

| Archivo | Carpeta | Estado |
|---|---|---|
| `src/components/PanelCicloVidaProyecto.tsx` | `components/` | 0 imports |
| `src/shared/equipos/mockData.ts` | `shared/equipos/` | 0 imports |

*(Nota: `src/declarations.d.ts` es archivo de declaraciones globales de TypeScript, se conserva).*

---

## 2. Tests duplicados dentro de `src/modules/`

`src/shared/cronograma-core/scheduleMetrics.test.ts` es la fuente única; existen 3 copias idénticas sobrantes en:
* `src/modules/cronograma/scheduleMetrics.test.ts`
* `src/modules/equipos/scheduleMetrics.test.ts`
* `src/modules/resumen/scheduleMetrics.test.ts`

---

## 3. Shims / puentes redundantes heredados (`< 300 bytes`, re-exportan `../../shared/cronograma-core/*`)

* **`src/modules/agenda/` (5 shims):** `edtPmbokModel.ts`, `regionalCoordinationModel.ts`, `scheduleMetrics.ts`, `sedesCatalogSeeds.ts`, `wbsHierarchy.ts`
* **`src/modules/tareas/` (5 shims):** `edtPmbokModel.ts`, `regionalCoordinationModel.ts`, `scheduleMetrics.ts`, `sedesCatalogSeeds.ts`, `wbsHierarchy.ts`
* **`src/modules/cronograma/` (3 shims):** `edtPmbokModel.ts`, `scheduleMetrics.ts`, `wbsHierarchy.ts`
* **`src/modules/resumen/` (3 shims):** `edtPmbokModel.ts`, `scheduleMetrics.ts`, `wbsHierarchy.ts`
