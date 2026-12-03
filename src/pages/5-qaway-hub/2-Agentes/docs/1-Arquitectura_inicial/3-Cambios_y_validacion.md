# 3. Cambios y validación — `2-Agentes`

**Fecha:** 02-dic-2026 · **Actualizado:** 03-dic-2026

---

## 1. Estado del plan

| Paso | Estado |
|---|---|
| 1. Ruta única `/hub/agentes` | ✅ Hecho |
| 2. Tarjeta curada en `routesRegistry.js` | ✅ Hecho |
| 3. Ruta falsa `/agentesia` fuera del registry | ✅ Hecho |
| 4. Guard vs. demo | ⏳ Pendiente de decisión del usuario |
| 5. Destino de `agentConfig.ts` / `tools.ts` | ⏳ Pendiente de decisión del usuario |
| 6. Revisión de `_privado` | 🔎 Revisado, sin cambios destructivos |
| 7. Renombrado/numeración final | ⏳ Fuera de esta pasada (reorden del Hub) |

**Decisión del usuario (03-dic-2026):** avanzar con el plan y **commit total** al terminar. Reglas: no pisar trabajo de otros agentes, no usar comandos destructivos y no tocar commits anteriores.

## 2. Cambio previo conservado — import de `User`

Archivo: `src/pages/5-qaway-hub/2-Agentes/AgentesHubPage.tsx`

```diff
   CheckCircle2,
-  BarChart2
+  BarChart2,
+  User
 } from 'lucide-react'
```

Motivo: `icon: User` en la pestaña «Entrenamiento en Vivo» sin import → `ReferenceError: User is not defined`. Este fix ya estaba incluido por otro agente en el commit `4b2c5ab8`; no se revierte.

## 3. Pasos 1-3 aplicados

### Paso 1 — Ruta única en `AppRouter.jsx`

Se eliminó la `<Route path="hub/agentes">` duplicada. Queda solo la forma canónica con slash inicial:

```diff
-        <Route
-          path="hub/agentes"
-          element={renderRoute('hub', <AgentesHubPage />)}
-        />
         <Route
           path="/hub/agentes"
           element={renderRoute('hub', <AgentesHubPage />)}
         />
```

React Router ya resolvía con la primera coincidencia; el cambio no altera el comportamiento visible y deja una sola fuente de verdad.

### Paso 2 — Tarjeta curada en `routesRegistry.js`

Se añadió la entrada manual en el grupo `Qaway Hub`, junto al CRM:

```js
{
  title: 'Agentes de IA Responsable',
  path: '/hub/agentes',
  description: 'Configuración, entrenamiento, simulación y despliegue de agentes de IA consultivos conforme a la Ley 31814 y Google PAIR.',
  tag: 'Agentes IA',
},
```

Y se excluyó la carpeta de la app del escáner automático para evitar duplicados `Auto-detectado`:

```js
'!/src/pages/5-qaway-hub/2-Agentes/**',
```

### Paso 3 — Ruta falsa `/agentesia` fuera del registry

El escáner generaba `/sistemas-digitales/agentes-ia/agentesia` porque el archivo `AgentesIAPage.jsx` vive dentro de la carpeta de la portada pública. Se excluyó ese archivo:

```js
'!/src/pages/3-sistemas-digitales/5-agentes-ia/AgentesIAPage.jsx',
```

La portada pública real `/sistemas-digitales/agentes-ia` se conserva.

## 4. Validación real ejecutada (03-dic-2026)

| Comprobación | Resultado |
|---|---|
| `http://localhost:4100/hub/agentes` | HTTP 200, h1 `Agentes Studio`, 0 errores JS propios. |
| `http://localhost:4100/sistemas-digitales/agentes-ia` | HTTP 200, h1 `Asistentes inteligentes para tu equipo.` |
| `http://localhost:4100/sistemas-digitales/agentes-ia/agentesia` | Ya no está en el registry; la URL cae en la pantalla SPA 404 genérica («Ups, un enlace fuera del workflow»). |
| `http://localhost:4100/hub` | HTTP 200, h1 `Qaway Hub.` |
| Registry | 17 grupos, 260 rutas planas, 143 auto-detectadas. Coincidencias de «agente»: solo `/hub/agentes` y `/sistemas-digitales/agentes-ia`. Sin `/agentesia`. |
| 10 pestañas de la app | Clicables, sin crash. |
| Errores JS propios | 0. Única señal: HTTP 401 de `/rest/v1/tenants` sin sesión. |
| Móvil 375 × 812 | `scrollWidth === clientWidth`, sin overflow. |
| `npx vitest run src/tests/agents` | 3 archivos, 23/23 passed. |

Evidencia completa: `docs/1-Arquitectura_inicial/evidencias/2-rutas-1-3.txt`.

## 5. Paso 6 — Revisión de `_privado` (solo lectura)

| Sub-agente | Contenido real | En git |
|---|---|---|
| `1-agente-supabase/_privado` | `.gitignore`, `creacion_app_implementacion.md` (41.4 KB), `README.md` (1.2 KB) | Solo `.gitignore` |
| `2-agente-consultor-ventas/_privado` | `.gitignore` | Solo `.gitignore` |
| `3-agente-agendamiento-citas/_privado` | `.gitignore` | Solo `.gitignore` |
| `4-agente-soporte-triaje/_privado` | `.gitignore` | Solo `.gitignore` |
| `5-agente-supervisor-auditor/_privado` | `.gitignore` | Solo `.gitignore` |

No se movió, borró ni versionó ningún archivo privado. Queda como deuda: esos documentos viven fuera del control de versiones por diseño del `.gitignore`.

## 6. Pendiente de decisión del usuario

- **Paso 4 — acceso:** aplicar `HubAccessGuard` a `/hub/agentes` (la tarjeta dice `access: 'pro'`) **o** dejar explícito el modo demo cuando no hay sesión.
- **Paso 5 — `agentConfig.ts` / `tools.ts`:** viven en `1-agente-supabase/`, importan `@qaway/agent-kit` (paquete ausente) y no tienen import de runtime. Decidir si se mueven a `docs/` como referencia o se eliminan si no se reinstala el paquete.
- **Paso 7 — renombrado/numeración:** se hará en el reorden final de todo el Hub.
