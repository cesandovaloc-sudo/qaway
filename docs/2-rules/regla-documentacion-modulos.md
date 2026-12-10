# Regla Oficial: Estandarización de Documentación de Módulos y Blindaje de Producción

**Última actualización:** 2026-12-10 — se unifica el nombre a `docs/` (se elimina `_docs/`).

## 0. Dos capas, un solo nombre de carpeta

| Ubicación | Contenido |
|---|---|
| `docs/` (raíz del repo) | Iniciativas transversales, estándares, reglas, decisiones. Registradas en `docs/0-INDICE-Y-BITACORA.md`. |
| `src/pages/<modulo>/docs/` | Documentación contextual de ese módulo: `README.md`, `APP-IMPLEMENTACION.md`, `bitacora.md`. |

La carpeta se llama **`docs/`** en ambos casos. `_docs/` (con guion bajo) queda prohibido: era una variante que convivía con la estándar y duplicaba criterios.

## 1. Principio de Co-localización Protegida

Para evitar la dispersión de documentación técnica y garantizar que cualquier agente o desarrollador encuentre de inmediato la bitácora, README o especificación de un módulo, la documentación contextual vive dentro de la carpeta del módulo, bajo una subcarpeta protegida llamada `docs/`.

## 2. Estructura Obligatoria por Módulo o Página

Toda página, aplicación o módulo en `src/pages/` o `src/components/` debe seguir esta convención:

```
src/pages/<modulo>/
  ├── docs/
  │    ├── .gitignore              # Obligatorio: bloquea secretos, keys y credenciales
  │    ├── README.md               # Propósito general y guía del módulo
  │    ├── APP-IMPLEMENTACION.md   # Arquitectura técnica, endpoints y dependencias
  │    └── bitacora.md             # Historial de decisiones, fixes y cambios
  ├── ComponentePrincipal.jsx
  └── estilos.css
```

Los módulos ya existentes conservan su estructura interna (por ejemplo `5-qaway-hub/4-gestor_proyectos/docs/` usa subcarpetas numeradas por iniciativa y su propio `0-INDICE-Y-BITACORA.md`). La regla aplica al **nombre de la carpeta**, no obliga a reordenar documentación ya clasificada.

## 3. Reglas Inquebrantables para Agentes de IA

1. **Prohibido dejar `.md` sueltos en la raíz de los módulos:** Cualquier archivo `.md`, `.doc`, `.txt` de notas debe alojarse dentro de `docs/`.
2. **`.gitignore` en cada `docs/`:** Cada subcarpeta `docs/` debe contener su archivo `.gitignore` con los filtros de protección de credenciales (`*.secret*`, `*.key`, `*.env*`, `*.pem`, `*credential*`, `*token*`, `*password*`).
3. **Cero impacto en producción:** Vite jamás compila archivos `.md` de `src/` a `dist/`. La carpeta `docs/` es de consumo exclusivo para desarrollo y agentes.
4. **Prohibido colocar documentación interna en `public/`:** Ningún archivo de notas o arquitectura interna puede situarse dentro de `public/`.
5. **`docs/` es parte del repo:** La carpeta raíz `docs/` está versionada. No se vuelve a agregar a `.gitignore`; ignorarla con archivos ya trackeados hacía que la documentación nueva se perdiera en silencio.
6. **Sin archivos sueltos en la raíz de `docs/`:** Sólo `0-INDICE-Y-BITACORA.md`. Lo demás va en su subcarpeta numerada.
