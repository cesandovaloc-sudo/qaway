# 2. Plan de Acción: Rediseño Progresivo de Paneles

**Fecha:** 2026-12-13  
**Modo de ejecución:** Módulo por módulo tras aprobación explícita (**`"aplica"`**). Este documento se ampliará conforme se incorporen las imágenes de los módulos restantes (`Alumnos`, `Tareas y Alumnos`, `Resumen` Admin, `Gestión de Cursos` Admin, etc.).

---

## Fase 1 — `Panel docente` (`src/pages/teacher/Dashboard.tsx`)

1. **Encabezado + 4 KPIs reales:** alinear al patrón de `student/Panel.tsx` (`grid-cols-2 lg:grid-cols-4`, `.card p-4`, `h-11 w-11 rounded-xl`, `tabular-nums`).
2. **Grid asimétrico 66% / 34% (`lg:grid-cols-[minmax(0,66fr)_minmax(0,34fr)]`):**
   - **Izquierda (`Mis cursos`):** filtro con `AcademySelect` (`Todos`, `Activos`, `Borradores`) + toggle `Grid / Lista` (patrón `MyCourses.tsx`) + cards con `image_url`, alumnos, duración, estado y link corregido `/academy/app/docente/cursos/${slug}`.
   - **Derecha arriba (`Actividad reciente`):** unificar eventos reales de `acad_submissions`, `acad_enrollments` y `acad_courses` ordenados por fecha.
   - **Derecha medio (`Accesos rápidos`):** botones reales a `/academy/app/docente/cursos/nuevo`, `/academy/app/docente/tareas` y `/academy/app/docente/alumnos`.
3. **Bloque inferior (`Próximas actividades` / Tareas del docente):** consultar `acad_tasks` reales de los cursos del docente con enlace a `/academy/app/docente/tareas`.
4. **Datos y Tenant:** filtrar por `tenantId` (`useTenant()`) y ejecutar consultas secundarias en paralelo (`Promise.all`).

---

## Fase 2 — `Cursos Docentes` (`src/pages/teacher/Courses.tsx`)

1. **Adecuación directa al diseño aprobado de `student/MyCourses.tsx`:**
   - Banner superior estilo `MyCourses.tsx` con CTAs reales (`+ Nuevo curso` → `/academy/app/docente/cursos/nuevo` y acceso secundario a `/academy/app/docente/contenido`).
   - Filtros en pills (`Todos`, `En edición`/`Revisión`, `Publicado`, `Borrador`, `Archivado`), buscador, orden (`AcademySelect`) y toggle `Grid / Lista`.
   - Tarjetas homologadas con `MyCourses.tsx` (`image_url`, badge superior izquierdo de estado, botón `Gestionar` → `/academy/app/docente/cursos/${slug}`, lecciones/duración/alumnos reales, barra de completitud real).
2. **Datos y Tenant:** filtrar `acad_courses` por `tenantId` y paralelizar conteo de lecciones/alumnos.

---

## Fase 3 — `Panel de contenido` (`src/pages/teacher/Content.tsx`)

1. **Reutilizar el cálculo existente en `Content.tsx`** (`hasVideo`, `resourceCount`, `hasQuiz`, `hasTranscript`, `ContentStats`).
2. **Actualizar UI según referencia `Panel de contenido de Qaway Academy.png`:**
   - 6 KPIs compactos (`Cursos`, `Lecciones`, `Con video` + `%`, `Con recursos` + `%`, `Con evaluación` + `%`, `Publicadas` + `%`).
   - Filtros en pills (`Todos`, `Con faltantes`, `Completos`) + buscador + orden/filtro (`AcademySelect`) + toggle vista.
   - Árbol jerárquico expandible `Curso → Módulo → Lección` con columnas `Video`, `Recursos`, `Evaluación`, `Transcripción`, `Publicación` y CTA `Revisar contenido` / `Gestionar curso` (`/academy/app/docente/cursos/${slug}`).
   - En móvil (`< 768px`): scroll horizontal controlado o tarjetas compactas sin desbordar el viewport.
3. **Datos y Tenant:** filtrar cursos por `tenantId` (`useTenant()`).

---

## Fase 4 — `Alumnos de mis cursos` (`src/pages/teacher/Students.tsx`)

1. **Encabezado + Exportar CSV:** título `Alumnos de mis cursos`, subtítulo descriptivo y botón `Exportar` (genera descarga CSV real de los alumnos filtrados).
2. **5 KPIs reales (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`):** `Alumnos totales`, `Activos` (`%`), `Sin actividad` (`%`), `Cursos en progreso` y `Certificaciones otorgadas` (consultando `acad_certificates` reales en paralelo).
3. **Filtros + Tabla paginada:** pills (`Todos`, `Por curso` con `AcademySelect`, `En progreso`, `Completaron`, `Sin actividad`) + buscador + tabla responsiva (`Alumno`, `Curso(s) inscritos`, `Avance` barra + `%`, `Última actividad`, `Estado`, `Acciones` para ver detalle/progreso).
4. **Datos y Tenant:** filtrar cursos del docente por `tenantId` (`useTenant()`).

---

## Fase 5 — `Revisión de tareas y entregas` (`src/pages/teacher/TaskReview.tsx`)

1. **Adaptación fiel al propósito real del módulo (sin inventar campos ni flujos):**
   - `TaskReview.tsx` es una **bandeja de revisión y calificación de entregas (`acad_submissions`)**. Como `acad_tasks` no tiene columna `due_date` ni tipo `Cuestionario`, y las tareas se crean dentro de cada lección en `CourseManage.tsx`, **no** se agrega `+ Nueva tarea` suelta ni fechas límite ficticias.
   - Se adopta la estética aprobada (encabezado con ícono, 4 KPIs reales de entregas, pills de estado, buscador, `AcademySelect` por curso y tabla paginada responsiva) manteniendo las filas centradas en **Entrega / Alumno / Tarea / Curso / Archivo / Estado / Calificar** y conservando íntegro el modal `reviewSubmission`.
2. **Corrección técnica de Tenant Scope y rendimiento:**
   - Reemplazar la consulta global `.limit(100)` que filtraba en cliente por consulta acotada a los cursos del docente/admin dentro del `tenantId` activo (`useTenant()`).

---

## Fase 6 — `Resumen de administración` (`src/pages/admin/Dashboard.tsx`)

1. **5 KPIs reales (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`):** `Total de usuarios` (según `tenantId` o global), `Cursos publicados`, `Inscripciones`, `Organizaciones (tenants)` activas en `academia` y `Certificaciones emitidas`.
2. **Bloque analítico central (`recharts` + datos reales):**
   - `Actividad de la plataforma` (inscripciones por semana/mes reales).
   - `Usuarios por rol` (distribución real desde `tenant_memberships` / `acad_profiles`).
   - `Uso de la plataforma` (lecciones completadas, entregas registradas y horas aprendidas reales desde `acad_progress` / `acad_submissions`).
3. **Bloque inferior:** listado de lectura de organizaciones suscritas a `academia` (sin duplicar CRUD de `0-panel`), `Actividad reciente` real y `Accesos rápidos` a rutas existentes.

---

## Fase 7 — `Gestión de cursos` (`src/pages/admin/Courses.tsx`)

1. **Encabezado + acciones:** botón `Exportar` CSV real y `+ Nuevo curso` (`/academy/app/docente/cursos/nuevo`).
2. **5 KPIs reales:** `Cursos totales`, `Publicados`, `En edición` (`review`), `Borradores` y `Archivados` (con porcentajes reales).
3. **Filtros + Tabla paginada:** pills por estado, buscador, filtro por categoría/nivel (`AcademySelect`), columnas `Curso` (miniatura + lecciones + duración), `Organización` (tenant), `Instructor`, `Inscritos`, `Estado`, `Actualización` y `Acciones` (`Ver`, `Editar` → `/academy/app/admin/cursos/${slug}/editar`, `Gestionar currículo` → `/academy/app/docente/cursos/${slug}`).
4. **Tenant Scope:** respeta `tenantId` activo (o vista Global `tenant_id IS NULL` / todas las organizaciones según `useTenant()`).

---

## Pendientes sin imagen de referencia (opcional / siguiente lote)

- `admin/Students.tsx`, `admin/Teachers.tsx`, `admin/Categories.tsx`, `admin/Permissions.tsx` (dentro de `Configuración → Administración`).

---

## Criterios de validación por cada fase

- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- Verificación visual en `http://localhost:4100` (escritorio + móvil `< 768px`, 0 errores de consola).
- Actualización de `3-Cambios_y_validacion.md` en esta carpeta y de `0-INDICE-Y-BITACORA.md`.
