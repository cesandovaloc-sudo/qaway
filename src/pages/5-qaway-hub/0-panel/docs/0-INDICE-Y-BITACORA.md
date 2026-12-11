# DOC · Índice maestro y bitácora del Panel Hub

**Este es el archivo que se abre primero.** Dice qué es cada documento, en qué orden se leen,
en qué etapa estamos y cuál es el siguiente archivo a crear.

Última actualización: **11-12-2026** (saneamiento estructural con `qaway-app-bootstrap`: Fases 1–3 y mecánicos cerrados; Fase 4 y shell monolítico documentados como desviaciones).

---

## 1. Regla de nomenclatura

```
docs/
  0-INDICE-Y-BITACORA.md            ← este archivo
  N-<Nombre-de-la-carpeta>/         ← bloque temático, en orden de lectura
     1-Diagnostico.md
     2-Plan_de_accion.md
     3-Cambios_y_validacion.md
```

- **El número manda.** El próximo bloque es el número mayor creado + 1.
- **Un bloque terminado no se renumera.** Se agrega `N+1`.
- **Documento nuevo = número nuevo.** Nunca sobrescribir un documento cerrado: se marca `[SUPERADO]`.

## 2. Mapa actual

| Orden | Carpeta | Qué es | Estado |
|---|---|---|---|
| 0 | `0-INDICE-Y-BITACORA.md` | Este archivo: mapa, estado y siguiente paso. | ✅ vigente |
| 1 | `1-Bootstrap_panel_hub/` | Saneamiento estructural del Panel Hub con el skill `qaway-app-bootstrap`. Diagnóstico, plan y cambios. | 🟡 en curso |

## 3. Dónde estamos

| Etapa | Contenido | Estado |
|---|---|---|
| Inventario | `node scripts/inventory.mjs src/pages/5-qaway-hub/0-panel` → 457 hallazgos, 25 archivos, modo panel | ✅ ejecutado 11-12-2026 |
| Documentación | Creación de `docs/` + diagnóstico + plan | 🟡 en curso |
| Fase 1 (estructura y rutas) | Parcial: scaffold + 10 módulos movidos + config + services + shared tokens + AGENTS + validations + tests | 🟡 |
| Fase 2 (visual, shell, tipografía) | Mecánicos: text-[10/11]px → text-xs; 28px→24px, 13px→13.5px; emojis eliminados | 🟡 |
| Fase 3 (modo web/panel/dual) | Panel-only (sin web) — clasificado | ✅ |
| Fase 4 (datos, RLS, seguridad) | Pendiente `qaway-validation-gate` | ⬜ |
| Fase 5 (shared, puentes, carrito) | Pendiente | ⬜ |
| Fase 6 (cierre: docs, commit, evidencia) | En curso (este documento) | 🟡 |

## 4. Reglas de la casa

1. **No ejecutar migraciones, DDL, `DROP` ni `TRUNCATE`** sin la palabra "aplica" del responsable.
2. **No modificar infraestructura compartida** del Hub (`auth`, `users`, `tenants`, `app_catalog`, `user_app_roles`) sin aprobación explícita.
3. **Commit solo cuando el cambio lo amerita**, con Conventional Commits.
4. **Validación normal:** `npm run typecheck` + búsquedas. Prohibido `build`/`build:dev` sin autorización.
5. **No hacer `push`.**

## 5. Siguiente acción concreta

> Documentación creada. Pendiente de aprobación del responsable para iniciar la Fase 1 (estructura y rutas) del skill `qaway-app-bootstrap` sobre `src/pages/5-qaway-hub/0-panel`.