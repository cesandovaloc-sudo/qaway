# 3. Cambios y validación — `2-Agentes`

**Fecha:** 02-dic-2026

---

## 1. Estado del plan

Los pasos 1-7 de `2-Plan_de_accion.md` **no se han ejecutado**. Esta sección queda abierta hasta que el usuario apruebe.

**Decisión del usuario (03-dic-2026):** no hacer commit todavía y **solo documentar la deuda**. No se tocó `src/router/AppRouter.jsx` ni `src/config/routesRegistry.js`: tienen cambios sin commitear de otro agente, y la regla es no pisar su trabajo. Tampoco se hizo `git add`, `git commit`, `amend`, `reset`, `force` ni ningún comando destructivo.

## 2. Cambio único aplicado (preexistente a este documento)

Archivo: `src/pages/5-qaway-hub/2-Agentes/AgentesHubPage.tsx`

```diff
   CheckCircle2,
-  BarChart2
+  BarChart2,
+  User
 } from 'lucide-react'
```

Motivo: `icon: User` en la pestaña «Entrenamiento en Vivo» sin import → `ReferenceError: User is not defined`.

## 3. Validación real ejecutada

| Comprobación | Resultado |
|---|---|
| `http://localhost:4100/hub/agentes` | HTTP 200, h1 `Agentes Studio`, 23 botones. |
| 10 pestañas | Clicables, sin crash. |
| Errores JS propios | 0. Única señal: HTTP 401 de `/rest/v1/tenants` sin sesión. |
| Móvil 375 × 812 | `scrollWidth === clientWidth`, sin overflow. |
| `npx vitest run src/tests/agents` | 3 archivos, 23/23 passed. |
| Git | Único cambio propio: `AgentesHubPage.tsx`. Dos archivos ajenos sin tocar. |

## 4. Pendiente de verificación tras aprobación

- [ ] Paso 1 — ruta única en `AppRouter.jsx`.
- [ ] Paso 2 — tarjeta curada en `routesRegistry.js` (`access: 'pro'`).
- [ ] Paso 3 — ruta falsa eliminada/redirigida.
- [ ] Paso 4 — decisión de guard vs. demo.
- [ ] Paso 5 — destino de `agentConfig.ts` / `tools.ts`.
- [ ] Paso 6 — revisión de `_docs` / `_privado`.
- [ ] Paso 7 — renombrado final (fuera de esta pasada).
