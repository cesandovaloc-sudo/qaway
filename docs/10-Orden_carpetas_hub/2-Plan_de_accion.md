# 2. Plan de acción — Orden de carpetas del Hub

**Fecha:** 02-dic-2026
**Regla de trabajo:** una carpeta por vez, verificando en vivo antes de avanzar. No se toca una carpeta que no esté en revisión.

---

## 1. Criterios aplicados

1. **No borrar** imágenes, mockups, CSS ni documentación de diseño.
2. **No romper apps funcionales.** Lo dudoso se deja como deuda.
3. **El código importable no vive en `pages/`.** Las librerías compartidas van a `components/` o `styles/`.
4. **Las landings viven en `8-landings/`.** Las de apps del Hub, separadas en `8-landings/0-hub/<slug>/`.
5. **El orden de apps no se duplica en nombres de carpeta** cuando ese orden ya vive en `INITIAL_APPS` / `app_catalog`.
6. **La documentación de incidentes va a `docs/`**, no dentro de `src/pages`.

---

## 2. Acciones ejecutadas, en orden

### 2.1 Eliminar `_shared`

- Motivo: 0 imports reales, solo re-exports y un `.md`.
- Acción: borrar la carpeta y corregir la referencia colgante en `src/components/ui/icons/app_implementación.md`.

### 2.2 Reestructurar `14-Librerías`

- Crear `14-Librerías/1-Notificaciones/` y mover allí la página, sus 4 tabs, el CSS y los 15 documentos.
- Dejar `14-Librerías/services/` en la raíz del paraguas porque lo importan 4 apps externas.
- Reescribir los imports afectados (6 archivos, 13 líneas) y verificar `/hub/notificaciones`.

### 2.3 Mover la landing de inventario a `8-landings`

- Destino: `src/pages/8-landings/0-hub/3-inventario/`.
- Mantener las dos URLs (`/landings/inventario` y `/hub/landings/inventario`) sin cambiar rutas de URL.
- Añadir la entrada "Landing: Inventario ERP & Comercial" (`tag: 'App Hub'`) al grupo `landings` de `routesRegistry.js`.
- Excluir `8-landings/0-hub/**` del auto-escaneo para que no genere una ruta falsa `/landings/hub/inventario`.

### 2.4 Sacar `0-SOLUCIONES` de `src/pages`

- Destino: `docs/11-Soluciones_incidentes_hub/`.
- Renombrar a `.md` y renumerar sin duplicados.
- Actualizar las 5 referencias de código y las 2 instrucciones de agentes que apuntaban a la carpeta vieja.
- No reescribir la bitácora histórica que menciona la carpeta antigua: es un registro de lo que había en esa fecha.

### 2.5 Verificación única de `docs/` en `dist`

- Comprobar una sola vez que `dist/` no contiene documentación.
- Dejar el resultado escrito para no repetir la comprobación en cada corrida.

---

### 2.6 Archivos sueltos de la raíz del Hub

- Agrupar los 10 módulos internos del panel en `5-qaway-hub/panel/`.
- Mover `HubOnboardingPage.jsx` + `CanvaPlanSelector.jsx` a `5-qaway-hub/onboarding/`.
- Mover `HubInviteUserModule.jsx` a `5-qaway-hub/invitar/`.
- Mover los 4 `PLAN-DISENO-POR-FASES-*` a `docs/12-Plan_diseno_por_fases/` y `AISLAMIENTO_CSS_HUB.md` a `docs/1-core/`.
- Excluir del auto-escaneo la raíz del Hub, `panel/**`, `onboarding/**` y el módulo de invitación, para que no generen tarjetas `Auto-detectado`.

## 3. Lo que deliberadamente NO se hizo

| Tema | Motivo |
|---|---|
| Quitar números de `0-hub/3-inventario` | Renombrar obliga a editar `AppRouter.jsx` y `routesRegistry.js`; se hará cuando terminen de ordenarse las carpetas. |
| Renombrar `MondayInventarioLandingPage.jsx` | Cambio de nombre de componente fuera del alcance. |
| Borrar `0-hub/3-inventario/index.js` | Nadie lo importa, pero es inocuo; queda como deuda. |
| Arreglar las tarjetas `path: '#'` de `/landings` | Es una mejora funcional, no de ordenamiento. |
| Consolidar duplicados de `/hub/notificaciones` | Requiere revisar el router completo, otra corrida. |
| Tocar `dist/` o `supabase/migrations/` | Sin cambios de build ni SQL en esta iniciativa. |
