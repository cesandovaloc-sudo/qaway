# 0. Índice y bitácora — `2-Agentes`

Esta carpeta es la **única** documentación operativa de la app. `docs/13-Estandar_creacion_apps_hub/` es solo un manual de lectura: no se edita, no se mueve y no se audita desde aquí.

## Estructura

```
docs/
├── 0-INDICE-Y-BITACORA.md
├── 1-Arquitectura_inicial/
│   ├── 1-Diagnostico.md
│   ├── 2-Plan_de_accion.md
│   ├── 3-Cambios_y_validacion.md
│   └── evidencias/
│       ├── 1-diagnostico-inicial.txt
│       └── 2-rutas-1-3.txt
└── 2-Historicos/
    ├── .gitignore
    ├── creacion_app_implementacion.md
    ├── marco_maestro_agentes_ia_responsable.md
    ├── REPORTE_ESTADO_VALIDADOR.md
    └── SUPABASE_MIGRATION.md
```

En la raíz de la app solo quedan `AgentesHubPage.tsx` (el archivo de la página) y `AGENTS.md` (instrucciones activas para agentes). `docs/13-Estandar_creacion_apps_hub/` sigue siendo solo manual de lectura.

## Bitácora

| Fecha | Hito | Estado |
|---|---|---|
| 02-dic-2026 | Diagnóstico inicial de la app (ruta 4100, tests, BD, deuda). | ✅ Documentado en `1-Diagnostico.md`. |
| 02-dic-2026 | Plan de saneamiento redactado **antes** de ejecutar cualquier cambio posterior. | ✅ Documentado en `2-Plan_de_accion.md`. |
| 02-dic-2026 | Fix de `User` en `AgentesHubPage.tsx`. | ⚠️ Aplicado con anterioridad a este documento; se conserva y se registra en `3-Cambios_y_validacion.md`. No se revierte sin instrucción. |
| — | Ejecución de los puntos 1-6 del plan. | ⏳ **Pendiente de aprobación del usuario.** |
| 03-dic-2026 | Decisión: sin commit y sin ejecución; solo documentar deuda. `AppRouter.jsx` y `routesRegistry.js` tienen cambios ajenos sin commitear; no se tocan. | ✅ Registrado. |
| 03-dic-2026 | Orden de raíz: `_docs/` renombrado y movido a `docs/2-Historicos/`, junto con los 4 `.md` antiguos sueltos. No se borró ningún archivo. | ✅ Hecho. |
| 03-dic-2026 | Commit total `e2a3d0f5` de todo el working tree (CRM, rutas y docs). Sin amend/reset/force. | ✅ Hecho. |
| 03-dic-2026 | Paso 1: ruta única `/hub/agentes` en `AppRouter.jsx`. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 2: tarjeta manual en `routesRegistry.js` + exclusión `2-Agentes`. | ✅ Registry 17/260/143. |
| 03-dic-2026 | Paso 3: ruta falsa `/agentesia` fuera del registry. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 6: revisión de `_privado` solo lectura; sin mover ni versionar privados. | 🔎 Documentado. |
| 03-dic-2026 | Paso 4: `HubAccessGuard` aplicado a `/hub/agentes` (requiere sesión); sin sesión redirige a `/login`. | ✅ Validado en 4100. |
| 03-dic-2026 | Paso 5: `agentConfig.ts` / `tools.ts` se quedan donde están por decisión del usuario. | ✅ Registrado como deuda. |
| — | Paso 7: renombrado/numeración final. | ⏳ Reorden final del Hub. |
