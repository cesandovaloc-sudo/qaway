# 6. ADENDA 2026-12-09 — Puerta obligatoria de arranque, datos y rendimiento

> **Estado:** vigente desde el **2026-12-09**.
> **Aplica a:** toda app del Hub, nueva o existente, y a todo módulo que consulte Supabase.
> **Revisión obligatoria:** cualquier agente que cree, sane, audite o cierre una app debe ejecutar estas dos skills antes de declarar `[EJECUTADO Y VALIDADO]`.

---

## 0. Por qué existe esta adenda

El 2026-12-09 la vista Cronograma del Gestor de Proyectos tardaba **18.382 ms** con 6.704 filas. La política RLS llamaba a una función **por fila**, y cuatro vistas descargaban las 6.704 filas al navegador solo para mostrar agregados. El estándar de este documento recomendaba literalmente `gp_is_empresa_member(empresa_id)` en el predicado y no exigía medir con `EXPLAIN ANALYZE`.

Corregido a **6.583 ms** con paridad exacta de filas (6704 = 6704). La lección: **una norma escrita no se cumple sola**. Se convierte en skill ejecutable.

---

## 1. Skills obligatorias (viven en el home, nunca en el repo)

| Skill | Cuándo se ejecuta | Qué garantiza |
|---|---|---|
| `qaway-app-bootstrap` | Al crear o sanear una app. Se activa sola con "deja la app presentable", "unifica diseño", "revisa el estándar" | Estructura, shell, tipografía, CSS scoped, modo web/panel/dual, `shared/`, carrito, tablas, RLS, cierre con evidencia |
| `qaway-validation-gate` | Antes de escribir cualquier consulta, filtro, agregado o política RLS | RLS en forma de conjunto, presupuesto de consultas y filas, cero N+1, medición real y carga con k6 |
| `supabase-postgres-best-practices` (oficial Supabase) | Al escribir o diagnosticar SQL, siempre | Lista de contraste sobre el caso real (RLS lento, índices, N+1, paginación, pooling). No reemplaza la medición con `EXPLAIN` |
| `realistic-load-test` (tercera) | Solo si se pregunta "¿cuántos usuarios soporta?", antes de publicar con tráfico real, o si cambió pooling/agregados/RLS. **Nunca automática**: gasta máquinas, tráfico y dinero | Usuarios virtuales sobre recorrido real, cifra de capacidad y qué se rompe primero |
| `security-audit` | En cada cierre, en **modo guía** sobre lo tocado (secretos, `anon`, `USING (true)`, pruebas negativas) | Revisión con evidencia, sin artefactos |
| `security-audit` completo (`REPORT.md`, `findings.json`) | Solo con pedido explícito del dueño ("auditoría completa", "pentest", "informe") | Informe formal, guardado en `docs/N-Seguridad_<app>/` |

Ruta canónica: `C:\Users\csand\.agents\skills\`. Prohibido crear copias en el repo o en carpetas padre.

### Cómo se invoca cada skill (nombre literal)

Se pide con el nombre de la skill y la app. No hay comando.

| Lo que se quiere | Frase literal | Skill |
|---|---|---|
| Sanear una app con todo el estándar | "Ejecuta el skill `qaway-app-bootstrap` para la aplicación <app>" | `qaway-app-bootstrap` |
| Revisar consultas, RLS o rendimiento | "Ejecuta el skill `qaway-validation-gate` para la aplicación <app>" | `qaway-validation-gate` |
| Saber cuántos usuarios soporta | "Ejecuta el skill `realistic-load-test` para la aplicación <app>" | `realistic-load-test` |
| Revisión de seguridad con informe | "Ejecuta el skill `security-audit` en modo auditoría completa para la aplicación <app>" | `security-audit` |
| Revisar SQL o esquema | "Ejecuta el skill `supabase-postgres-best-practices` para la aplicación <app>" | `supabase-postgres-best-practices` |

Solo la primera incluye el arranque completo: `qaway-app-bootstrap` ya ejecuta la puerta de datos y la revisión de seguridad acotada dentro de su §8. Las demás se piden por su nombre y no se lanzan solas.

---

## 2. Regla de marcha: no se detiene por corrección

Las correcciones mecánicas se aplican sin pedir permiso: tokens, tipografía, emojis, sangrías, `shared/`, nombres, rutas, índices, políticas, paginación.

**Solo se detiene** ante: riesgo real de datos o seguridad, decisión de diseño sin norma, contradicción entre normas, borrado dudoso (`§8.1`) o secreto encontrado (`§8.2`).

Detenerse por un ítem mecánico es un error de ejecución del agente.

---

## 3. Cobertura contada, no declarada

Antes de tocar una app, el agente corre el inventario:

```bash
node "C:\Users\csand\.agents\skills\qaway-app-bootstrap\scripts\inventory.mjs" "<carpeta de la app>"
```

Cuenta y clasifica: páginas/módulos, vistas, fichas, modales/popups, drawers/paneles, tablas/listados, formularios, estados vacíos/error, servicios, tests y estilos. Y marca desviaciones (emojis, `text-[10px]`, `font-mono`, `!important`, SVG suelto, secretos, `localStorage`, consultas crudas, posibles N+1).

El informe de cierre debe traer la tabla **encontrados / revisados / corregidos / sin cambio** por tipo. Si los números no cuadran, **no se cierra**. Queda prohibido reportar "revisé la app" tras mirar una sola página.

---

## 4. Reglas de rendimiento que se suman al §5.3

1. **RLS de conjunto:** el predicado no llama una función por fila. Se usan helpers `STABLE`/`SECURITY DEFINER` que devuelven conjuntos, con `in (select …)`, o `(select auth.uid())`.
2. **Evidencia obligatoria:** todo listado nuevo se mide con `EXPLAIN (ANALYZE, BUFFERS)` bajo rol `authenticated`. El plan debe mostrar `InitPlan` o `hashed SubPlan`, no función dentro de un `Seq Scan`.
3. **Paridad de filas:** el número de filas antes y después debe ser idéntico. Si cambia, se relajó o se rompió el permiso.
4. **Presupuesto al navegador:** menos de 5.000 filas por vista. Agregados y conteos se resuelven en la BD.
5. **Sin N+1:** prohibido `await` en `map`, `for` o `forEach`; `Promise.all` o promesa compartida.
6. **Sin `select('*')` sin `limit`/`range`.**
7. **Prohibido** subir timeouts, agregar reintentos, cachear datos de negocio en `localStorage` u ocultar el error. La causa se elimina.

---

## 5. Checklist que se agrega al cierre (`3-Cambios_y_validacion.md` §2)

- [ ] `qaway-app-bootstrap` ejecutada con su tabla de cobertura del 100% por tipo.
- [ ] Modo web / panel / dual respetado: ninguna vista pública convertida en panel.
- [ ] Cero emojis, `text-[10px]`/`[11px]`, `font-mono` residual, SVG suelto o `!important` nuevo.
- [ ] Escala tipográfica oficial y `WorkspaceShell` único con `ModuleHeader` y footer en el 100% de módulos.
- [ ] `qaway-validation-gate` ejecutada: consultas por interacción dentro de presupuesto y filas al navegador bajo el límite.
- [ ] Política RLS en forma de conjunto, con `EXPLAIN (ANALYZE, BUFFERS)` registrado y paridad de filas.
- [ ] Los 12 puntos de `4-Adenda-2026-12-08-seguridad-de-tablas.md` (R-01 a R-12) con evidencia.
- [ ] Commit con nomenclatura de `AGENTS.md` y documentación en `docs/N-…/`.

**Prohibido escribir `Cumple ✅` sin la evidencia de cada ítem.**

---

## 6. Dónde se agrega una regla nueva (2026-12-09)

Una regla nueva, un hallazgo o una condición nueva se registra siempre en **tres lugares**. Prohibido dejarla solo en el chat o en el `docs/` de una app.

| # | Lugar | Qué se escribe |
|---|---|---|
| 1 | `docs/13-Estandar_creacion_apps_hub/6-Adenda…` o adenda nueva `7-Adenda-YYYY-MM-DD-<tema>.md` | La norma: número de regla, fecha, origen real, riesgo y evidencia exigida |
| 2 | `C:\Users\csand\.agents\skills\qaway-app-bootstrap\references\0N-…md` | La instrucción que el agente ejecuta, con la cita al documento |
| 3 | Tabla de trazabilidad de `SKILL.md` §4 y Fase F de `docs/9-Skills_ubicacion_unica/3-Cambios_y_validacion.md` | La fila que une documento y referencia, y el cambio de la skill |

- La numeración de reglas no se recicla: sigue `R-13`, `C-08` o el número que corresponda.
- Regla de una sola tabla o de una sola app vive en `docs/15`, `docs/16` o en el `docs/` de esa app; la adenda global queda para lo que aplica a todo el Hub.
- La skill se actualiza en el mismo cambio que la norma. Norma sin referencia es norma que no se ejecuta.
- Toda regla se escribe como **principio general**. El caso real (app, carpeta, tabla) se cita como prueba, nunca como destino. Si la app cambia de carpeta o de proyecto, la regla sigue igual.

---

## 7. Orden de cierre entre skills (2026-12-09)

El cierre de una app no termina en el saneamiento visual. Se ejecuta en este orden, sin que el usuario lo pida paso por paso:

| # | Paso | Skill | Criterio de salida |
|---|---|---|---|
| 1 | Arranque y saneamiento | `qaway-app-bootstrap` | tabla de cobertura del 100% por tipo, modo web/panel/dual y slugs verificados |
| 2 | Pase de datos y rendimiento | `qaway-validation-gate` | `EXPLAIN (ANALYZE, BUFFERS)` registrado, menos de 5.000 filas al navegador, paridad de filas |
| 3 | Cierre de seguridad | `security-audit` | cero secretos, cero `anon`, cero `USING (true)`, pruebas negativas |
| 4 | Cierre documental | — (regla de este documento y `AGENTS.md`) | `docs/N-…/` escrito, `typecheck` en verde, commit |

- Una skill **no** inicia a otra: el agente lee el nombre y la ejecuta en la misma sesión.
- El usuario revisa al final. Entre pasos solo se detiene por los cinco casos del §2.
- Si el paso 2 o 3 abre un problema estructural, se vuelve a la fase de datos, se corrige y se repiten 2 y 3. No se cierra con el hallazgo abierto.
