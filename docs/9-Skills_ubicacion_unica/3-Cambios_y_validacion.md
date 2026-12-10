# 3 — Cambios y validación

**Estado:** Fases A, B, C y D **EJECUTADAS** (2026-12-02). Skills cerradas en una sola casa (`C:\Users\csand\.agents\skills`).

---

## 3.1 Ejecutado en esta fase (solo documentación y reglas, cero código)

| # | Cambio | Archivo |
|---|---|---|
| 1 | Carpeta correlativa nueva (siguiente a `8-modulos`) | `docs/9-Skills_ubicacion_unica/` |
| 2 | Documento de diagnóstico con evidencia | `docs/9-Skills_ubicacion_unica/1-Diagnostico.md` |
| 3 | Plan por 3 fases + orden de skills | `docs/9-Skills_ubicacion_unica/2-Plan_de_accion.md` |
| 4 | Este documento de cierre | `docs/9-Skills_ubicacion_unica/3-Cambios_y_validacion.md` |
| 5 | Bloque de reglas de skills | `AGENTS.md` → `## 🧩 Ubicación Única y Uso de Skills` |

**No se modificó** ningún archivo de `src/`, ningún CSS, ningún JSON de seed y no se movió ni borró ninguna skill. No se ejecutó `build` ni se regeneró `dist`.

---

## 3.2 Verificación de la regla de reportes (¿genera problemas?)

Se comprobó antes de fijar la regla:

| Pregunta | Resultado | Evidencia |
|---|---|---|
| ¿Un reporte `.md` en `docs/` se empaqueta en el bundle? | **No** | No hay `import` de `.md` ni `?raw` en `src/pages/5-qaway-hub` ni en `src/router` |
| ¿Un reporte llega a `dist/`? | **No** | `find dist -name "*.md"` → 0 resultados; Vite solo copia `public/`, y `public/` no tiene `.md` |
| ¿Un reporte en el `docs/` de un módulo dentro de `src/` se sube al repo? | **No, si es archivo nuevo** | El patrón `docs/` de `.gitignore:24` aplica a cualquier profundidad: `git check-ignore` lo confirma sobre `10-qawaylab-inventario/docs` y `13-Gestor_Proyectos/docs` |
| ¿Queda algún caso que sí viaje al repo? | **Sí, uno heredado** | `src/pages/5-qaway-hub/10-qawaylab-inventario/docs` tiene **5 archivos ya trackeados**; gitignore no aplica a lo ya trackeado |

**Conclusión:** escribir reportes de skills en `docs/` no genera problemas de publicación. Se refuerza en `AGENTS.md` la condición de que, si se usa el `docs/` de un módulo, ese archivo no debe estar ya trackeado.

---

## 3.3 Verificación de la fuga de ruta (problema abierto hasta Fase C)

Comprobado en el artefacto actual, sin regenerarlo:

```
grep -ao "C:\\\\Users\\\\csand" dist/assets/BibliotecaPage-lPX2FPrH.js   → 17 coincidencias
grep -ao "csand" dist/assets/GestorProyectosAppPage-FfNSZDYj.js           → csandoval@minedu.gob.pe (dato demo, no es ruta)
find dist -name "*.md"                                                    → 0
```

**Estado:** sigue publicándose el texto de la ruta absoluta del home. No se corrigió porque implica cambiar un campo visible del catálogo de Biblioteca (`BibliotecaPage.jsx`, línea 302) y requiere "aplica" según `2-Plan_de_accion.md`, Fase C.

---

## 3.4 Pendiente (requiere "aplica")

1. **Fase B** — mover `docs/3-skills` (1.4 GB) a `5-Backups`, `git rm -r --cached docs/3-skills` y `.agents`, `.agents/` a `.gitignore`, borrar el symlink roto `.claude/skills/gsap-frameworks`, consolidar el home, retirar `QAWAY LAB/skills-lock.json`.
2. **Fase C** — sustituir las 17 rutas absolutas del seed por `maquina`, alinear el seed (quitar `gsap-frameworks`, agregar `qaway-ia-responsable` y `qaway-mobile-responsive`).
3. **Pendiente heredado** — destrackear los 5 `.md` de `10-qawaylab-inventario/docs`.

---

## 3.5 Bitácora

| Fecha | Acción | Resultado |
|---|---|---|
| 2026-12-02 | Creación de la carpeta `9-` y sus 3 documentos | OK |
| 2026-12-02 | Bloque `🧩 Ubicación Única y Uso de Skills` en `AGENTS.md` | OK |
| 2026-12-02 | Verificación de publicación (`.md` y rutas) | `.md` limpio; 17 rutas absolutas aún publicadas |
| 2026-12-02 | Pisada de otro agente: `e6ba446c` borró 139 archivos de `13-Gestor_Proyectos/doc` y `doc2` sin moverlos a `docs/` | Repuestos desde `57075ee1` con `git archive` (52 + 87 archivos); commit `fix(gp): repone la documentacion...` |
| 2026-12-02 | Copias muertas de `_shared/icons`, `_shared/themes` y `_shared/app_implementación.md` | Se dejan eliminadas: 0 referencias en `src`, sustituidas por `@/components/ui/icons` y `src/styles/hub` |

---

## Fase B y C ejecutadas (2026-12-02, sobre `c3611274`)

Base: HEAD `c3611274 chore(hub): retira doc y doc2 consolidados en docs y reorganiza 1-Notificaciones`.
No se hizo reset/revert/checkout/clean; no se borro contenido de otros agentes (todo se movio o se copio).

### Fase B — retirar duplicados
| Accion | Resultado |
|---|---|
| `mv docs/3-skills` -> `5-Backups\skills-2026-12-02\3-skills` | 16 entradas, mismo contenido; 0 archivos modificados por otros agentes desde `57075ee1` (verificado antes de mover) |
| `git rm -r --cached docs/3-skills` | 1148 entradas fuera del indice; siguen en backup |
| `git rm -r --cached .agents` | 130 entradas fuera del indice; 21 skills siguen en disco (los symlinks de `.claude/skills` dependen de ellas) |
| `.agents/` en `.gitignore` | agregado con comentario |
| symlink roto `.claude/skills/gsap-frameworks` | eliminado el enlace (0 bytes de contenido); quedan 17 symlinks validos |
| `mv "QAWAY LAB\skills-lock.json"` -> backup | retirado de la raiz de empresa |
| Consolidacion del home | 21 skills copiadas a `C:\Users\csand\.agents\skills` (copia, no borrado). Home: 39 skills, 39 `SKILL.md`. Sin colisiones de nombre entre repo y home |

`.claude/` no esta trackeado en git (0 entradas), por eso no requirio `rm --cached`.

### Fase C — sacar la ruta local del artefacto publico
* 16 `"origen"` con `C:\Users\csand\.agents\skills\...` -> `"origen": "maquina"` (0 absolutos restantes, verificado con `node`).
* `"nota"` reescrita sin ruta absoluta.
* Seed alineado: agregadas `qaway-ia-responsable` y `qaway-mobile-responsive` (SKL-040/041). `gsap-frameworks` se conserva porque ya estaba marcada `estado: "descartada"` (no se borro dato ajeno).
* `"total"` corregido de 39 a 41 (coincide con las entradas reales; antes estaba desfasado).
* `BibliotecaPage.jsx` L302: `maquina` se muestra como `maquina (home)`. Solo texto, sin cambios de layout, clases ni colores.

### Pendiente / observaciones
1. `find dist -name "*.md"` y `grep -al "Users" dist/assets/*.js` no se pueden verificar sin `build` (prohibido sin autorizacion). El seed ya no contiene rutas absolutas, que era la causa.
2. Las 20 skills de nivel `repo` siguen declaradas asi en el seed, pero `.agents` ya no viaja con git: el badge "repo" describe el origen historico, no el transporte. Revisar si pasan a `nivel: "global"` (cambio visual del badge, requiere aprobacion).
3. `design-taste-frontend-v1` esta en el seed pero no existe en el home (solo `design-taste-frontend`).
4. Las copias de skills en `.agents/skills` quedan en disco sin trackear: hoy sostienen los symlinks de `.claude/skills`. No borrarlas.
5. Los 5 `.md` sueltos de `src/pages/5-qaway-hub/10-qawaylab-inventario/docs` siguen trackeados (fuera de alcance de esta fase).

---

## Fase D — cierre en disco (2026-12-02, sobre `4f87c1e3`)

El dueño confirmó que **no usa Claude**, así que se autorizó eliminar `.claude/` y, con ello, las copias del repo que solo existían para sostener sus symlinks.

### Verificación previa (antes de borrar)
| Comprobación | Resultado |
|---|---|
| `.claude/` contenido | solo `skills/` con 17 symlinks a `../../.agents/skills/*`; nada más (sin settings, comandos ni hooks) |
| Referencias a `.agents`/`.claude` en archivos trackeados | solo `.gitignore` (líneas 5 y 29) y `.htaccess` (bloqueo de `.agents` en el servidor); ningún script, config de app ni `package.json` los lee |
| Referencias en `.codex`, `.gemini`, `.freebuff` | 0 |
| Copias repo vs home | `diff -rq` de las 21 carpetas: **sin diferencias** byte a byte |

### Acciones
| Acción | Resultado |
|---|---|
| `rm` de los 17 symlinks + `rmdir .claude/skills` y `.claude` | `.claude/` ya no existe (nunca estuvo trackeado) |
| `rm -rf .agents/skills` | 21 skills retiradas del disco; el home conserva las 39 con su `SKILL.md` |
| `.agents/AGENTS.md` y `.agents/BEHAVIOR_RULES.md` | **conservados** (no son skills ni se pidió borrarlos) |
| Seed: 20 `"origen": ".agents/skills/<x>"` → `"maquina"` | incluida `gsap-frameworks` (`estado: "descartada"`), que apuntaba a una carpeta ya inexistente |
| `AGENTS.md` → bloque `🧩 Ubicación Única y Uso de Skills` | fila de repo pasa a "retirado y eliminado del disco"; orden de resolución queda en 2 pasos (home → crear en el home) |

### Estado final del seed
* 41 entradas, `total: 41`, JSON válido.
* `origen`: 38 `maquina` + 3 `biblioteca/BIB-007|013|014`; **0** referencias a `.agents`.
* 0 rutas absolutas (`Users`) en todo el archivo.

### Checks ejecutados
| Check | Resultado |
|---|---|
| `npm run typecheck` | exit 0 |
| `node -e` JSON.parse del seed | OK, 41 entradas |
| `grep -c "\.agents"` en el seed | 0 |
| `git ls-files .claude .agents` | 0 |

**No ejecutado:** `build` / regeneración de `dist` (prohibido sin autorización); `find dist -name "*.md"` y `grep -al "Users" dist/assets/*.js` quedan como verificación previa al despliegue.

---

## Fase E — skills de autoría y oficiales (2026-12-09)

Origen: el Cronograma del Gestor de Proyectos tardaba 18.382 ms con RLS por fila. Se ordenó que ningún módulo repita ese fallo y que el estándar de `docs/13`, `docs/15` y `docs/16` se ejecute solo.

### Skills agregadas

| Skill | Origen | Ruta | Contenido |
|---|---|---|---|
| `qaway-app-bootstrap` | Autoría propia (capa 0) | `~/.agents/skills/qaway-app-bootstrap/` | `SKILL.md` + 5 referencias (estructura, visual, datos/RLS, shared/carrito, cierre) + `scripts/inventory.mjs` |
| `qaway-validation-gate` | Autoría propia (capa 0) | `~/.agents/skills/qaway-validation-gate/` | `SKILL.md` + caso real medido de RLS por fila |
| `supabase-postgres-best-practices` | Oficial Supabase 1.1.1 (MIT) | `~/.agents/skills/supabase-postgres-best-practices/` | `SKILL.md` + 34 referencias |
| `realistic-load-test` | Tercero (`arjaythedev`) | `~/.agents/skills/realistic-load-test/` | `SKILL.md` + `references/`, `scripts/`, `templates/` |

### Regla de marcha adoptada

Las correcciones mecánicas se ejecutan sin parar. La skill solo se detiene ante: riesgo real de datos o seguridad, decisión de diseño sin norma, contradicción entre normas, borrado dudoso o secreto encontrado. Se descartó el modelo de "pausa por ítem": producía trabajo a medias.

### Regla de cobertura adoptada

Ningún cierre dice "revisé la app". Se corre el inventario y se reporta la tabla por tipo (páginas, vistas, fichas, modales, drawers, tablas, formularios, estados) con encontrados/revisados/corregidos. Si los números no cuadran, no se cierra.

### Herramientas

| Herramienta | Versión | Estado |
|---|---|---|
| k6 | v2.4.0 (windows/amd64) | instalado vía zip en `~/.k6` (winget no lo tiene) |
| `npx skills add` | — | descartado: se colgó 5 minutos sin salida; se instaló por descarga directa del repo |

### Checks ejecutados

| Check | Resultado |
|---|---|
| `node scripts/inventory.mjs "src/pages/5-qaway-hub/4-gestor_proyectos"` | exit 0 · 305 archivos · 19 páginas/módulos, 17 vistas, 8 modales, 7 paneles, 11 listados · modo `panel` · 20 rutas · 9/9 módulos con slug |
| `node scripts/inventory.mjs "src/pages/5-qaway-hub/6-clinicas"` | exit 0 · **7 pantallas web** (`src/clinica/pages`) + **6 pantallas de panel** (`src/modules`) · dual real: sí · 3 selectores globales en `src/index.css` |
| `node scripts/inventory.mjs "src/pages/5-qaway-hub/3-academy"` | exit 0 · modo `dual` · avisa "rutas no detectadas" y obliga a contarlas a mano |
| `node scripts/inventory.mjs "src/pages/5-qaway-hub/9-qaway-tienda"` | exit 0 · 27 archivos · avisa "rutas no detectadas" |
| `node scripts/inventory.mjs` con resumen por regla | exit 0 |
| Cero archivos de `src/` modificados | confirmado; `typecheck` no aplica |

### Pendiente

1. Seed `biblioteca/skills-matrix.seed.json`: dice 41, el home tiene 48. Cambiarlo altera el catálogo visible; requiere aprobación.
2. Las dos skills de autoría no están en `skills-lock.json`.
3. El arreglo de `SedesView` (agregados en BD) y el modelo `nodo × sede` siguen abiertos como trabajo aparte.

---

## Fase F — trazabilidad completa y alta de reglas (2026-12-09)

Objetivo: garantizar que **todo** lo escrito en `docs/13`, `docs/15` y `docs/16` llega a la skill de arranque, y fijar dónde se agrega una regla nueva.

### Cambios aplicados

| # | Cambio | Archivo |
|---|---|---|
| 1 | Tabla de trazabilidad documento → referencia (13 filas) | `~/.agents/skills/qaway-app-bootstrap/SKILL.md` §4 |
| 2 | Procedimiento "dónde va una regla nueva" en 3 capas | `SKILL.md` §7 y `docs/13/6-Adenda` §6 |
| 3 | Reglas de `docs/15/4` (tenant inmutable, autoría de servidor, idempotencia, borrado lógico, normalización, 3 pruebas negativas) | `references/03-datos-y-seguridad.md` §5.1 |
| 4 | Reglas de `docs/16/4` (contrato de columnas, nota por RPC, `updated_at` 100%, deuda declarada) | `references/03-datos-y-seguridad.md` §5.2 |
| 5 | Reglas de `docs/16/3` (login central `/login?redirect=`, un solo cliente, consultas por lote, cero alias y `VITE_*` viejas) | `references/04-shared-y-puentes.md` §2 |

### Cobertura verificada

Se leyó el contenido completo de los 16 archivos de las tres carpetas y se cruzó con las 5 referencias. Quedaron cubiertos `docs/13` §1 a §9, las tres adendas de `docs/13`, `docs/15/3` y `docs/15/4`, y `docs/16/3` y `docs/16/4`. Los dos `.sql` de `docs/16` se cubren por sus reglas (§5.2), no por copia literal del script.

---

## Fase G — el caso del Cronograma entra a la skill de arranque, y el paso entre skills queda escrito (2026-12-09)

Objetivo: que el arreglo de rendimiento del Gestor de Proyectos no viva solo en la skill de validación, y que el orden entre skills sea explícito (una skill no lanza a otra sola).

### Cambios aplicados

| # | Cambio | Archivo |
|---|---|---|
| 1 | Nueva subsección "Qué skill entra entre fases": la fase 4 no empieza sin `qaway-validation-gate`; el cierre no arranca nada más; una skill no lanza a otra sola | `~/.agents/skills/qaway-app-bootstrap/SKILL.md` §4 |
| 2 | Tres reglas nuevas en RLS: forma de conjunto (18.382 ms → 6.583 ms, 6704 = 6704), evidencia con `EXPLAIN (ANALYZE, BUFFERS)` y presupuesto de 5.000 filas al navegador | `references/03-datos-y-seguridad.md` §3 |

Fuente de la norma: `docs/13/6-Adenda-2026-12-09-skills-y-gate-de-datos.md` §4 y la skill `qaway-validation-gate` (`references/rls-por-fila-caso-real.md`). No se creó regla nueva de numeración: son los puntos 1, 2 y 4 del §4 de la adenda, que ya existían, ahora ejecutables dentro de la skill de arranque.

---

## Fase H — orden de cierre explícito y skill general (2026-12-09)

Objetivo: que la skill de arranque diga su propio nombre, siga sirviendo cuando la app cambie de carpeta o de proyecto, y declare al final el orden de cierre completo.

### Cambios aplicados

| # | Cambio | Archivo |
|---|---|---|
| 1 | §0 nuevo: nombre de la skill, frases de arranque, qué app se trabaja y **los ejemplos no fijan la ruta** | `~/.agents/skills/qaway-app-bootstrap/SKILL.md` |
| 2 | §8 nuevo: orden de cierre en 5 pasos (saneamiento → `qaway-validation-gate` → `security-audit` → cierre documental → informe), con criterio de salida por paso y regreso a la fase de datos si hay hallazgo estructural | `SKILL.md` §8 |
| 3 | Mismo orden al final de la referencia de cierre | `references/05-cierre-y-commit.md` §6 |
| 4 | Aviso de generalidad: el ejemplo prueba la regla, la tabla y la carpeta pueden cambiar; el marco GP se copia, no se edita | `references/02` §introducción y `references/03` §3 |
| 5 | Rutas citadas son la ubicación actual; si el proyecto se mueve, se busca por nombre | `references/04` §4 |
| 6 | Norma del orden de cierre y de la regla escrita como principio | `docs/13/6-Adenda-2026-12-09-skills-y-gate-de-datos.md` §7 |

Verificado por lectura de los seis archivos. No se ejecutó app, `build` ni SQL: el cambio es de redacción de la norma y su skill.

---

## Fase I — momento exacto de las skills externas: Supabase, k6 y auditoría de seguridad (2026-12-09)

Hallazgo: las tres skills estaban **mencionadas** pero sin momento ni condición. `security-audit` funciona en modo guía salvo pedido explícito de auditoría completa; `realistic-load-test` exige autorización por costo y tráfico; la auditoría real de la BD exige acceso SQL que el agente no tiene.

### Cambios aplicados

| # | Cambio | Archivo |
|---|---|---|
| 1 | Tabla "cuándo entra cada skill externa (y cuándo no)" con momento, condición, salida y límites declarados | `~/.agents/skills/qaway-app-bootstrap/SKILL.md` §8 |
| 2 | §3 reescrito: qué se hace con cada skill de respaldo y límite sin acceso SQL | `~/.agents/skills/qaway-validation-gate/SKILL.md` |
| 3 | Tabla de skills obligatorias con el momento real: guía vs informe completo, k6 nunca automática | `docs/13/6-Adenda-2026-12-09-skills-y-gate-de-datos.md` §1 |

### Reglas fijadas

1. `supabase-postgres-best-practices` entra en **cada** revisión de SQL/RLS como lista de contraste; la medición la hace `qaway-validation-gate` con `EXPLAIN`.
2. `realistic-load-test` (k6) **no** es parte del cierre: corre solo si se pregunta capacidad, antes de producción con tráfico, o si cambió pooling/agregados/RLS, y siempre con autorización.
3. `security-audit` en modo guía en cada cierre; el informe completo con `REPORT.md` es un pedido aparte y se guarda en `docs/N-Seguridad_<app>/`.
4. Sin `DATABASE_URL` o service key no hay medición ni auditoría real de la BD: se entrega el script para el SQL Editor y se marca como no ejecutado.
5. Toda skill se pide con su **nombre literal**, no con una frase coloquial: "Ejecuta el skill `<nombre>` para la aplicación <app>". Tabla de nombre ↔ tarea en `qaway-app-bootstrap` §8 y en `docs/13/6` §1. Solo `qaway-app-bootstrap` arrastra la cadena completa; `qaway-validation-gate`, `realistic-load-test`, `security-audit` y `supabase-postgres-best-practices` se piden aparte.
