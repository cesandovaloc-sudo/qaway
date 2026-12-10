# 1 — Diagnóstico: ubicación única de skills

**Estado:** diagnóstico verificado en código y en artefacto, 2026-12-02.
**Alcance:** organización de skills a nivel computadora + verificación de fuga al artefacto publicado.

---

## 1.1 Respuesta directa a la pregunta central

**¿Un skill debe subir a producción? No.**

Un skill no es contenido de runtime: es una instrucción para el agente. No se importa desde `src/`, no se sirve al navegador y no tiene por qué viajar en el despliegue.

**Pero la premisa del dueño es correcta y estaba mal diagnosticada antes:**

> "Si vive en `C:\Users\csand\...` con ruta absoluta — eso es lo que se publica."

Se verificó y **sí ocurre**, pero conviene separar dos cosas que antes se mezclaron:

| Qué | ¿Se publica? | Evidencia |
|---|---|---|
| Los archivos de skills (`SKILL.md` y recursos) | **No** | `find dist -name "*.md"` → 0 resultados; `git ls-files dist \| grep -ic skill` → 0 |
| El **texto de la ruta absoluta** del home | **Sí** | `dist/assets/BibliotecaPage-lPX2FPrH.js` contiene 17 veces `C:\\Users\\csand\\.agents\\skills\\...` |

**Causa raíz:** `src/pages/5-qaway-hub/biblioteca/skills-matrix.seed.json` guarda 17 `origen` con ruta absoluta (`JSON` escapado: `C:\\Users\\csand\\...`). `BibliotecaPage.jsx` lo importa en la línea 21 y lo renderiza en la línea 302, por lo que el bundler minifica el JSON completo y lo emite al artefacto público.

**Consecuencia:** se publica el nombre de usuario de la máquina y la estructura local de carpetas. No se publica ninguna skill.

**Falsa alarma descartada:** `dist/assets/GestorProyectosAppPage-FfNSZDYj.js` también contiene `csand`, pero es `csandoval@minedu.gob.pe`, un correo de datos demo del CRM. No es una ruta.

---

## 1.2 Inventario de ubicaciones (5 reales)

| # | Ruta | Contenido | Git | Veredicto |
|---|---|---|---|---|
| 1 | `1-qawaylab-web\.agents\skills\` | 21 skills reales, 918 KB, 130 archivos trackeados | **Trackeado** (viaja al repo) | Casa del repo — legado en retiro |
| 2 | `1-qawaylab-web\.claude\skills\` | 18 symlinks a `../../.agents/skills/*` | Ignorado (`.claude/`) | Puente de compatibilidad; 1 roto |
| 3 | `C:\Users\csand\.agents\skills\` | 19 carpetas, 18 `SKILL.md`, 4 MB | Fuera de git | **Casa canónica de máquina** |
| 4 | `1-qawaylab-web\docs\3-skills\` | 578 `SKILL.md`, 1148 trackeados, **1.4 GB** | Trackeado | Copia zombi: ningún agente la lee |
| 5 | `QAWAY LAB\0-MOTOR\skills\` + `QAWAY LAB\skills-lock.json` | 5 `.md` comerciales (no son `SKILL.md`) + lock de `taste-skill` | Fuera del repo | Nivel prohibido |

Detalle de la copia zombi `docs\3-skills\`: `gstack` ocupa 1.3 GB porque el mismo set está duplicado 10 veces (`.agents`, `.cursor`, `.factory`, `.gbrain`, `.hermes`, `.kiro`, `.openclaw`, `.opencode`, `.slate`); `gstack-make-pdf` 95 MB; `taste-skill` 344 KB; más 5 `.md` sueltos.

---

## 1.3 Problemas medidos

1. **Fuga de ruta local al artefacto público** — 17 ocurrencias en `dist/assets/BibliotecaPage-lPX2FPrH.js` (ver 1.1).
2. **Symlink roto** — `.claude\skills\gsap-frameworks` apunta a `.agents\skills\gsap-frameworks`, que no existe. Es la causa del warning `rg: .claude\skills\gsap-frameworks: El sistema no puede encontrar el archivo especificado`.
3. **Seed desalineado con la realidad** — referencia `gsap-frameworks` (inexistente) y no lista `qaway-ia-responsable` ni `qaway-mobile-responsive`.
4. **Skills duplicadas a nivel repo** — 21 en `.agents\skills` vs 18 en el home, con solape parcial, sin regla de cuál manda.
5. **Lock fuera de lugar** — `QAWAY LAB\skills-lock.json` en la raíz de la empresa, un nivel por encima del repo.
6. **Tres puntos de entrada de skills** (`.agents`, `.claude`, home) sin orden declarado.
7. **1.4 GB de copia muerta trackeada** — `docs\3-skills`; `rm --cached` saca el tracking pero no reduce `.git` (solo `filter-repo`/BFG, prohibido).

---

## 1.4 Verificación de que los reportes de skills no se publican

Antes de fijar la regla de "reportes en `docs/`", se comprobó que no generen problemas:

| Riesgo | Resultado | Evidencia |
|---|---|---|
| Un `.md` de reporte se empaqueta en el bundle | **No ocurre** | No existe ningún `import` de `.md` ni `?raw` en `src/pages/5-qaway-hub` ni en `src/router`. Los `.md` que aparecen en código son filtros de descarga/subida (`accept=".pdf,.md"`), no importaciones |
| El reporte llega a `dist\` | **No ocurre** | Vite solo copia `public/`; `find dist -name "*.md"` → 0 |
| El reporte se sube al repo de producción | **Bloqueado** | `.gitignore:24` → `docs/`; `.gitignore:25` → `src/pages/5-qaway-hub/13-Gestor_Proyectos/docs/` |

**Conclusión:** guardar reportes de skills en `docs/` es seguro. El único riesgo real es inverso: **dejar la ruta absoluta del home dentro de un JSON que sí se importa desde `src/`**, que es exactamente el problema 1.3.1.
