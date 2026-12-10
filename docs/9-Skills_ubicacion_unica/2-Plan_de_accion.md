# 2 — Plan de acción: una sola casa de skills

**Estado: NO EJECUTADO.** Las fases B y C requieren autorización explícita ("aplica") del dueño.

---

## 2.0 Decisión del dueño (fijada)

* Todas las skills — oficiales, de la app y **las creadas por el dueño** — viven en el home: `C:\Users\csand\.agents\skills\`.
* No se crea repo, rama ni carpeta contenedora por encima del repo único. El home está fuera de todo repo, por lo que no exige rama.
* Prohibido el nivel `QAWAY LAB\skills\`, `1-QawayLab-Digital\skills\` y `skills-lock.json` en la raíz de la empresa.
* Un skill **no** sube a producción.
* Los reportes que produce una skill se documentan en el `docs/` de la carpeta que la usó, con numeración correlativa.

---

## 2.1 Orden de skills (jerarquía de resolución)

Se resuelve en este orden y se detiene en la primera coincidencia:

| Orden | Nivel | Ruta | Uso |
|---|---|---|---|
| 1 | App | `1-qawaylab-web\.agents\skills\<nombre>\` | Skills específicas del proyecto, legado en retiro |
| 2 | Máquina | `C:\Users\csand\.agents\skills\<nombre>\` | **Casa canónica**: todas las skills del dueño y las globales |
| 3 | Creación | `C:\Users\csand\.agents\skills\<nombre>\` | Si no existe, se crea aquí con `SKILL.md` y nombre en kebab-case |

**Regla de no duplicado:** una skill existe en un solo lugar. Si el mismo nombre está en el repo y en el home, gana el home y la copia del repo se retira.

**Prohibiciones de orden:**
* No crear skills nuevas en `.agents\skills\` (el repo queda como legado hasta la Fase B).
* No crear carpetas de skills en ningún padre del repo.
* No usar `docs\3-skills\` como fuente: es copia zombi que ningún agente lee.

---

## 2.2 Fase A — Orden documental y reglas (segura, sin mover archivos)

**Objetivo:** dejar por escrito la regla antes de tocar el disco.

1. Crear `docs/9-Skills_ubicacion_unica/` con 3 documentos correlativos (este set).
2. Añadir el bloque `## 🧩 Ubicación Única y Uso de Skills` a `AGENTS.md`.
3. Verificar que `docs/` siga ignorado por git y que ningún `.md` llegue a `dist`.

**Riesgo:** ninguno. No mueve archivos ni cambia código.

**Criterio de cierre:** `git check-ignore` confirma el ignore; `find dist -name "*.md"` vacío.

---

## 2.3 Fase B — Retiro de duplicados y del nivel prohibido

**Objetivo:** que no exista más de una casa. **Requiere "aplica"** (mueve 1.4 GB y destrackea 130+ archivos).

1. **Sacar la copia zombi del repo:** mover `docs\3-skills\` a `C:\LEO\EMPRESAS\QAWAY LAB\5-Backups\skills-2026-12-02\` y luego `git rm -r --cached docs/3-skills`.
2. **Destrackear `.agents`:** `git rm -r --cached .agents` + `.agents/` en `.gitignore`. Conserva los archivos en disco y saca 130 archivos del repo.
3. **Reparar el puente:** borrar el symlink roto `.claude\skills\gsap-frameworks`.
4. **Consolidar el home:** dejar en `C:\Users\csand\.agents\skills\` solo skills vivas (incluidas las creadas por el dueño), retirando del repo las que ya existan en el home.
5. **Retirar el nivel prohibido:** mover o eliminar `QAWAY LAB\skills-lock.json`; `QAWAY LAB\0-MOTOR\skills\` no se toca (no son `SKILL.md`).

**Riesgo:** alto en volumen (1.4 GB), nulo en contenido si se usa `mv` y `--cached`; no se borra nada con `rm -rf` del repo.

---

## 2.4 Fase C — Cierre de la fuga de ruta en el artefacto público

**Objetivo:** que `dist` no publique la ruta del home. **Requiere "aplica"** (cambia contenido visible del catálogo).

1. En `skills-matrix.seed.json`: sustituir los 17 `origen` absolutos por la etiqueta lógica `maquina`, y corregir la `nota` de la línea 4.
2. Ajustar el render de `BibliotecaPage.jsx` línea 302 si hace falta para que `maquina` se lea como etiqueta y no como ruta.
3. Alinear el seed con la realidad: quitar `gsap-frameworks` (descartada/inexistente) y agregar `qaway-ia-responsable` y `qaway-mobile-responsive`.

**Riesgo:** el catálogo de Biblioteca muestra hoy la ruta completa en cada tarjeta; al cambiarla por `maquina` cambia ese texto visible. **No se toca el diseño** (clases, layout, colores); solo el valor de un campo de datos. Requiere aprobación porque altera contenido visible.

**Criterio de cierre:** `grep -al "Users" dist/assets/*.js` sin resultados y catálogo legible.

---

## 2.5 Lo que este plan NO hace

* No borra la historia de git ni usa `filter-repo`/BFG (prohibido): `.git` seguirá pesando 1.3 GB.
* No crea repo, rama ni carpeta superior.
* No toca `src/pages/5-qaway-hub/11-gestor-de-proyectos` ni `13-Gestor_Proyectos` (fuera de alcance de esta etapa).
