# 3. Cambios y Validación: Rediseño de Paneles de Docencia y Gestión

## Fase 1 — `Panel docente` (`src/pages/teacher/Dashboard.tsx`)

**Fecha:** 2026-12-13  
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **Encabezado + 4 KPIs reales:** alineados al patrón visual de `student/Panel.tsx` (`Cursos activos`, `Alumnos totales`, `Tareas pendientes`, `Tareas revisadas`).
2. **Grid asimétrico 66% / 34%:**
   - **Izquierda (`Mis cursos`):** filtro con `AcademySelect` (`Todos los cursos`, `Activos`, `Borradores`, `Archivados`), toggle `Grid / Lista`, miniatura real (`image_url`), alumnos inscritos, duración, progreso real de finalización y enlace corregido `/academy/app/docente/cursos/${slug}`.
   - **Derecha arriba (`Actividad reciente`):** unifica entregas (`acad_submissions`), inscripciones (`acad_enrollments`) y creación/actualización de cursos (`acad_courses`) ordenados cronológicamente.
   - **Derecha medio (`Accesos rápidos`):** enlaces reales a `Crear curso`, `Revisar tareas` y `Ver alumnos`.
3. **Bloque inferior (`Actividades y tareas`):** consulta `acad_tasks` reales de los cursos cargados, mostrando título, curso, plazo (`due_days`) o antigüedad y conteo real de entregas pendientes, con enlace `Ver tareas →` (`/academy/app/docente/tareas`).
4. **Multi-tenant y consultas en paralelo:** filtrado por `tenantId` (`useTenant()`) y consultas en paralelo (`Promise.all`) para `acad_enrollments` y `acad_modules`, acotando `acad_lessons`, `acad_tasks` y `acad_submissions` únicamente a los cursos cargados.

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/docente`).*

---

## Fase 2 — `Cursos Docentes` (`src/pages/teacher/Courses.tsx`)

**Fecha:** 2026-12-13  
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **Homologación con `student/MyCourses.tsx`:**
   - Banner superior idéntico (`/assets/pages/4-academy/banner-mis-cursos.jpg` + degradado azul de marca), con título `Mis Cursos Docentes` y botones reales `+ Nuevo curso` (`/academy/app/docente/cursos/nuevo`) y `Panel de contenido` (`/academy/app/docente/contenido`).
   - Barra de herramientas con filtros en pills (`Todos`, `Publicado`, `En revisión`, `Borrador`, `Archivado`), buscador, selector de orden `AcademySelect` y toggle `Grid / Lista`.
   - Tarjetas en cuadrícula (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`) y vista en lista con badge superior izquierdo de estado, botón `Gestionar` (`/academy/app/docente/cursos/${slug}`), métricas reales (`lecciones`, `duración`, `alumnos`), barra de completitud de lecciones publicadas y accesos rápidos `Editar ficha` / `Vista previa`.
2. **Tenant Scope y Paralelismo:** filtrado por `tenantId` (`useTenant()`) y consultas en paralelo (`Promise.all`) para `acad_enrollments` y `acad_modules` (+ conteo de `acad_lessons`).

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/docente/cursos`).*

---

## Fase 3 — `Panel de contenido` (`src/pages/teacher/Content.tsx`)

**Fecha:** 2026-12-13  
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **Reutilización de auditoría real existente:** conserva el cálculo real de `hasVideo`, `resourceCount`, `hasQuiz`, `hasTranscript` y publicación por lección, ejecutando `acad_enrollments`, `acad_resources` y `acad_quizzes` en paralelo (`Promise.all`).
2. **UI homologada con `Panel de contenido de Qaway Academy.png`:**
   - Encabezado con ícono y subtítulo + 6 KPIs compactos (`Cursos`, `Lecciones`, `Con video + %`, `Con recursos + %`, `Con evaluación + %`, `Publicadas + %`).
   - Filtros en pills (`Todos`, `Con faltantes`, `Completos`), buscador de cursos/lecciones y `AcademySelect` por estado.
   - Tabla jerárquica expandible `Curso → Módulo → Lección` con indicadores visuales por columna (`Video`, `Recursos`, `Evaluación`, `Transcripción`, `Publicación`) y CTAs `Revisar contenido` / `Gestionar curso` (`/academy/app/docente/cursos/${slug}`).
3. **Tenant Scope y Responsive:** filtrado por `tenantId` (`useTenant()`) y `overflow-x-auto` controlado para móvil.

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/docente/contenido`).*

---

## Fase 4 — `Alumnos de mis cursos` (`src/pages/teacher/Students.tsx`)

**Fecha:** 2026-12-13  
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **UI homologada con `Panel Docente_ Alumnos de Qaway Academy.png`:**
   - Encabezado con botón `Exportar` (descarga CSV real UTF-8 de los alumnos filtrados).
   - 5 KPIs reales (`Alumnos totales`, `Activos + %`, `Sin actividad + %`, `Cursos en progreso`, `Certificaciones otorgadas` desde `acad_certificates`).
   - Filtros en pills (`Todos`, `En progreso`, `Completaron`, `Sin actividad`), buscador y selector de curso `AcademySelect`.
   - Tabla paginada (`10` filas/página) con avatar/iniciales, conteo de cursos, barra de avance promedio, última actividad, estado y modal de detalle por alumno (lecciones, tiempo visto y puntaje de quizzes por curso).
2. **Tenant Scope y Paralelismo:** filtrado por `tenantId` (`useTenant()`) y consultas paralelas (`Promise.all`) para inscripciones/lecciones/certificados y progreso/quizzes.

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/docente/alumnos`).*

---

## Fase 6 — `Resumen de administración` (`src/pages/admin/Dashboard.tsx`)

**Fecha:** 2026-12-13  
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **UI homologada con `Adm/Panel Admin_ Resumen de Administracion de Qaway Academy.jpg`:**
   - Encabezado con `AcademySelect` de periodo (`Últimos 30 días`, `Últimos 7 días`, `Todo el historial`).
   - 5 KPIs reales (`Total de usuarios`, `Cursos publicados`, `Inscripciones`, `Organizaciones (tenants)` suscritas a `academia`, `Certificaciones emitidas`).
   - Bloque analítico central con `recharts` y métricas reales: `Actividad de la plataforma` (`AreaChart` por semana), `Usuarios por rol` (`PieChart` donut) y `Uso de la plataforma` (lecciones completadas, tareas entregadas y horas aprendidas reales desde `acad_progress` / `acad_submissions`).
   - Bloque inferior: tabla de lectura `Organizaciones (Tenants)` con enlace `Gestionar en Hub →` (`/hub/panel`, sin duplicar CRUD), `Actividad reciente`, `Accesos rápidos` y `Estado del sistema`.
2. **Tenant Scope y Paralelismo:** filtrado por `tenantId` (`useTenant()`) y consultas paralelas (`Promise.all`).

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/admin`).*

---

## Fase 5 — `Tareas y entregas` (`src/pages/teacher/TaskReview.tsx`)

**Fecha:** 2026-12-13
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **Adaptación fiel al propósito real (`acad_submissions`):**
   - Mantiene el flujo de revisión/calificación (`reviewSubmission` con archivo adjunto, notas del alumno, selector `Aprobado` / `Corregir` / `Devuelta` y feedback), sin inventar `due_date` ni `+ Nueva tarea` suelta fuera de lecciones.
   - UI homologada: encabezado con ícono, 4 KPIs reales (`Entregas totales`, `Pendientes de revisión`, `Aprobadas`, `Por corregir / Devueltas`), pills por estado, buscador, `AcademySelect` por curso y tabla paginada (`10` filas/página).
2. **Corrección de Tenant Scope y aislamiento:** reemplazada la lectura global `.limit(100)` por consulta acotada a `acad_courses` del docente/admin en el `tenantId` activo (`useTenant()`).

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/docente/tareas`).*

---

## Fase 7 — `Gestión de cursos` (`src/pages/admin/Courses.tsx`)

**Fecha:** 2026-12-13
**Estado:** Implementada y validada en compilación (`typecheck` en verde).

### Cambios aplicados
1. **UI homologada con `Adm/Panel Admin_ Gestion de Cursos de Qaway Academy.jpg`:**
   - Encabezado con `Exportar` CSV real y `+ Nuevo curso` (`/academy/app/admin/cursos/nuevo`).
   - 5 KPIs reales (`Cursos totales`, `Publicados + %`, `En edición + %`, `Borradores + %`, `Archivados + %`).
   - Pills por estado (`Todos`, `Publicados`, `En edición`, `Borradores`, `Archivados`), buscador y filtro de categoría `AcademySelect`.
   - Tabla paginada (`10` filas/página) con columnas `Curso` (miniatura + lecciones + duración), `Organización` (nombre real de `tenants` o `Qaway Lab`), `Instructor`, `Inscritos`, `Estado`, `Actualización` y acciones (`Vista previa` / `Editar`).
2. **Tenant Scope y Paralelismo:** filtra por `tenantId` (`useTenant()`) cuando hay empresa seleccionada y ejecuta en paralelo (`Promise.all`) inscripciones, módulos y tenants.

### Validación
- `npm run typecheck` ✅
- `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` ✅
- `git diff --check` ✅
- *(Pendiente de verificación visual en `http://localhost:4100/academy/app/admin/cursos`).*
