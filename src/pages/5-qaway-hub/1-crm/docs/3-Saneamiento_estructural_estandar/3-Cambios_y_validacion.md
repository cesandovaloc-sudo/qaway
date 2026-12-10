# 3. Cambios y validación — Saneamiento estructural del CRM

**Fecha:** 2026-12-02  
**Estado:** Ejecución parcial aplicada (2026-12-02): R2 (shared propio) + R3 (tipografía unificada). Fases 0-6 completas aún pendientes.

## Cambios aplicados en esta iteración

### R2 — Shared propio (imports cruzados eliminados)
- Creado `shared/components/AppSwitcherDropdown.jsx` (copia del ecosistema, ya no importa de `5-gestor-de-proyectos`).
- Creado `services/supabaseClient.js` (adaptador único propio, ya no importa de `blog-editor`).
- `CRMPage.jsx`: imports actualizados a rutas locales (`./shared/...`, `./services/...`).
- Validación: grep `5-gestor-de-proyectos` y `blog-editor` en CRM = vacío (salvo texto de ruta `/hub/blog-editor`).

### R3 — Tipografía unificada (Inter, marco de referencia 13-Gestor_Proyectos)
- Creado `shared/styles/crm.css` con `@import` de Inter y tokens bajo prefijo raíz `.crm-v1`.
- `CRMPage.jsx`: import del CSS; clase raíz `crm-v1` agregada al contenedor; eliminada la constante muerta `displayFont` (Oswald).
- Validación: grep `Oswald` en CRM = vacío.

### Validación global
- `npm run typecheck` exit 0.
- Sin cambios destruidos; árbol limpio salvo nuevos archivos.

## Checklist por fase

### Fase 0 — Preparación
- [ ] `AGENTS.md` creado en el módulo CRM.
- [ ] Esqueleto `src/` creado (config, validations, shared, services, components, modules, tests).
- [ ] Índices actualizados (raíz y CRM).

### Fase 1 — Config y Services
- [ ] `src/config/routes.ts` y `navigation.ts` con tabs/roles/labels movidos.
- [ ] `src/services/` con supabaseClient, crmAdapter, agents re-export.
- [ ] Eliminados imports cruzados a GP y blog-editor (grep vacío).
- [ ] `npm run typecheck` exit 0.

### Fase 2 — Shell
- [ ] `src/App.tsx` con shell extraído.
- [ ] `CRMPage.jsx` reducido a entrada lazy.
- [ ] `context/CRMContext.jsx` movido a `src/shared/` o `src/modules`.
- [ ] `npm run typecheck` exit 0.

### Fase 3 — Módulos
- [ ] 10 módulos en `src/modules/<modulo>/` con `<Modulo>View.tsx`.
- [ ] `components/` plano eliminado (o solo globales del shell).
- [ ] `npm run typecheck` exit 0.

### Fase 4 — Validaciones y tests
- [ ] `src/validations/` con esquemas por módulo + `MODULE_VALIDATORS`.
- [ ] `src/tests/moduleCoverage.test.ts` (candado 100%).
- [ ] `types.js` migrado a TS y movido.
- [ ] `npm run typecheck` exit 0.

### Fase 5 — CSS scoped y tipografía
- [ ] `src/shared/styles/` con prefijo raíz `.crm-v1`.
- [ ] Oswald mezclado eliminado (grep vacío).
- [ ] `npm run typecheck` exit 0.

### Fase 6 — Limpieza y cierre
- [ ] Carpetas legacy eliminadas (`adapters/`, `context/`, `types.js`).
- [ ] grep imports cruzados vacío.
- [ ] grep Oswald suelto vacío.
- [ ] `npm run typecheck` exit 0.
- [ ] Índices actualizados con estado final.

## Validación global (al cierre)

- `npm run typecheck` exit 0.
- grep `5-gestor-de-proyectos` en CRM = vacío.
- grep `blog-editor` en CRM = vacío.
- grep `Oswald` en CRM = vacío (o solo en shared/styles si se decide mantener).
- `find dist -name "*.md"` vacío (verificado una vez; no repetir sin causa).
- `git diff` revisado completo antes del commit.