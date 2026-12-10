# Diagnóstico — retiro de catálogos semilla de cliente

Fecha: 2026-12-08
Alcance: app específica `4-gestor_proyectos` (`src/pages/5-qaway-hub/4-gestor_proyectos`).

## Punto de partida

La app ya persistía y leía sus datos por tenant desde tablas `gp_*`:

| Tabla | Consultas en `src` |
|---|---|
| `gp_sedes` | 16 |
| `gp_tareas` | 7 |
| `gp_proyectos` | 7 |
| `gp_nodos_edt` | 5 |
| `gp_config_gestion_proyectos` | 5 |
| `gp_sede_miembros` | 4 |
| `gp_eventos_auditoria` | 1 |

Fuera de `gp_*`, la única dependencia propia de la app era
`territory_ugel_monitoring` (5 lecturas), usada solo por la pestaña
«Reporte de Avance UGEL» (`src/modules/reportes/territory-reporter/`).

## De dónde venía el vocabulario de cliente

1. `Bases de Datos/geocoding/New/mineduUnidades.ts` — 2.040 líneas con DRE/UGEL de todo el Perú.
2. `sedesCatalogSeeds.ts` (dos copias) — generaba `ALL_SEDES_EDT_ITEMS` (11 componentes × cada
   región/unidad) y se inyectaba como estado inicial en Sedes, Cronograma, Equipo y Módulo Modelo.
3. `edtPmbokModel.ts` — `DRE_JUNIN_DOTACION_2027_EDT`: 900 líneas de EDT oficial con nombres de
   entidad, regiones y fechas del piloto.
4. `regionalCoordinationModel.ts` (tres copias) — `MACROREGIONES`, `REGIONES_PROYECTO`,
   `REGIONAL_NODE_SEEDS`, `MACROREGIONES_NACIONAL` con coordinadores y regiones fijas.
5. `ReportesAnalyticsCanvas.tsx` — hitos de reporte fijos y activados solo para el tenant MINEDU;
   `gestorTareasLocalService.ts` — UUID del tenant MINEDU y clave global legada;
   `AsignarTareaDrawer` — responsables fijos; seis vistas — `GESTOR_OPTIONS`/`GESTOR_COLORS` y
   `getPersonInstitutionalRole` con personas y cargos demo.

Total medido al inicio: 1.249 referencias a `territorial|macrorregi|DRE|UGEL` en `src`.

## Distinción clave

- **Semilla de código**: se elimina. No debe existir en el repositorio.
- **Contrato de datos ya persistido**: `tipo_codigo` / `unitType` con valores `'dre'` y `'ugel'`
  en `gp_sedes` (269 filas cargadas en el cutover del 2026-12-02) y los nombres de sede que
  llegan de la base. Renombrarlos exige migración de datos y no forma parte de este retiro.
