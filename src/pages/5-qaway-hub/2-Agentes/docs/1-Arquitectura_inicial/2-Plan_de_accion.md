# 2. Plan de acción — `2-Agentes`

**Fecha:** 02-dic-2026 · **Actualizado:** 03-dic-2026
**Estado:** Pasos 1, 2, 3 y 6 ejecutados y validados. Pasos 4, 5 y 7 pendientes. Este plan se escribió **antes** de ejecutar los cambios que propone; el resultado real está en `3-Cambios_y_validacion.md`.

---

## Orden de ejecución propuesto

| Paso | Acción | Archivos | Riesgo / decisión |
|---|---|---|---|
| 1 | Unificar `/hub/agentes` en una sola `<Route>` con slash inicial. | `src/router/AppRouter.jsx:635-642` | ✅ Hecho. React Router ya usaba la primera; no cambió comportamiento. |
| 2 | Excluir `2-Agentes` del glob de `routesRegistry.js` y añadir entrada manual (`tag: 'Agentes IA'`). | `src/config/routesRegistry.js` | ✅ Hecho. Tarjeta curada en el grupo Qaway Hub. |
| 3 | Eliminar o redirigir la ruta falsa `/sistemas-digitales/agentes-ia/agentesia`. | `src/config/routesRegistry.js` | ✅ Hecho. Excluida del escáner; la portada pública se conserva. |
| 4 | Decidir acceso: aplicar `HubAccessGuard` a `/hub/agentes` **o** dejar demo explícita con aviso en UI. | `AppRouter.jsx`, `HubAccessGuard.jsx` | ✅ Hecho. La ruta ahora exige sesión; sin sesión redirige a `/login`. Falta suscripción `pro` cuando exista la app en `app_catalog`. |
| 5 | Trasladar `agentConfig.ts` / `tools.ts` de `1-agente-supabase` a esta `docs/` como referencia, o eliminarlos si no se reinstala `@qaway/agent-kit`. | `1-agente-supabase/` | ✅ Decidido: se quedan donde están, como deuda. No se borra nada. |
| 6 | Revisar `_docs` / `_privado` antes de cualquier versionado; conservar en disco. | 5 sub-agentes | ✅ Revisado. Solo `.gitignore` versionados; privados sin mover ni versionar. |
| 7 | Renombrado/numeración de carpetas (`2-Agentes`, `1-agente-…`). | raíz de la app | Queda para el reorden final de todo el Hub. |

## Verificación posterior obligatoria

Tras cada paso ejecutado:

1. Recargar http://localhost:4100/hub/agentes y comprobar HTTP 200 + h1 `Agentes Studio`.
2. Comprobar 0 errores JS de la app (el 401 anónimo de `/rest/v1/tenants` es esperado mientras no haya guard).
3. Móvil 375 px sin overflow.
4. `npx vitest run src/tests/agents` en verde (23 tests).
5. Registrar resultado real en `3-Cambios_y_validacion.md` con evidencia en `evidencias/`.

## Regla aplicada

No se edita, mueve ni audita `docs/13-Estandar_creacion_apps_hub/`: es manual de lectura. Todo el trabajo y su documentación viven dentro de `src/pages/5-qaway-hub/2-Agentes/`.
