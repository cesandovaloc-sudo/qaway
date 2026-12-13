# 1. Diagnóstico: Rediseño de Paneles de Docencia y Gestión

**Fecha:** 2026-12-13  
**Carpeta de referencias visuales:** `src/pages/5-qaway-hub/3-academy/docs/0-IMÁGENES DISEÑO/`  
**Módulos aprobados de referencia:** `APRENDIZAJE` (`Panel.tsx`, `MyCourses.tsx`, `ExploreCourses.tsx`, `LearningPaths.tsx`, `Certificates.tsx`).  
**Principio rector:** **Solo reinventar si no existe.** Reutilizar componentes, patrones CSS scoped, selects (`AcademySelect.tsx`) y consultas existentes en `3-academy`, conectando correctamente `useTenant()` y datos reales de `acad_*` sin datos simulados.

---

## 1. Inventario de Referencias Recibidas (Lote 1 — Docencia)

| # | Imagen en `0-IMÁGENES DISEÑO/` | Archivo destino | Estado actual vs. referencia |
|---|---|---|---|
| 1 | `Panel docente de Qaway Academy.png` | `src/pages/teacher/Dashboard.tsx` | Ya tiene los 4 KPIs (`Cursos activos`, `Alumnos totales`, `Tareas pendientes`, `Tareas revisadas`) y consulta cursos/inscripciones/entregas. Falta layout 66%/34% estilo `Panel.tsx`, filtro + toggle Grid/Lista en `Mis cursos`, `Actividad reciente` unificada, bloque `Accesos rápidos` y bloque inferior de actividades/tareas reales. |
| 2 | `Panel de Cursos Docentes de Qaway Academy.png` | `src/pages/teacher/Courses.tsx` | **Mismo patrón visual que `student/MyCourses.tsx` (ya aprobado).** Hoy `teacher/Courses.tsx` usa tarjetas básicas sin banner, sin toggle Grid/Lista, sin `AcademySelect`, y sin acciones/completitud alineadas a `MyCourses.tsx`. |
| 3 | `Panel de contenido de Qaway Academy.png` | `src/pages/teacher/Content.tsx` | **La lógica de auditoría ya existe** (`hasVideo`, `resourceCount`, `hasQuiz`, `hasTranscript`, `ContentStats`). Falta actualizar el UI al diseño de 6 KPIs compactos + filtros (`Todos`, `Con faltantes`, `Completos`) + árbol expandible `Curso → Módulo → Lección` con indicadores por columna y CTAs reales. |

---

## 2. Reglas de Diseño, Datos y Multi-Tenant Aplicables

1. **Estándar visual y CSS (cruce `frontend-design` + `tailwind-css-patterns` + `AGENTS.md`):**
   - Mantener `.academy-app-root`, clases `.card`, `surface-*`, `primary-*`, `emerald-*`, `amber-*`.
   - Prohibido selectores globales, `!important`, `<iframe>` o valores de tipografía huérfanos (`< 14px` en texto de cuerpo).
   - Responsive mobile-first obligatorio (`< 480px`, `< 768px` y escritorio): sin desbordamiento horizontal en tablas/árboles ni tarjetas comprimidas.
2. **Prohibido datos ficticios:**
   - Si en `Panel docente` la referencia muestra `Ver calendario →` y fechas de ejemplo, no se crea una ruta rota ni fechas inventadas: se consultan tareas reales (`acad_tasks`) enlazadas a `/academy/app/docente/tareas`.
   - En `Cursos Docentes`, la barra inferior de cada tarjeta refleja completitud real del curso (o progreso promedio real si hay alumnos), nunca porcentajes estáticos.
3. **Aislamiento multi-tenant y rendimiento (`qaway-validation-gate` + `AGENTS.md`):**
   - Las 3 pantallas deben usar `useTenant()` (`tenantId ? .eq('tenant_id', tenantId) : .is('tenant_id', null)`).
   - Consultas independientes en paralelo con `Promise.all` (eliminando cascadas y lecturas globales sin filtro de curso/tenant).
   - Enlaces internos siempre con prefijo `/academy/app/docente/...` (en `teacher/Dashboard.tsx:260` hoy falta `/academy/app`).

---

## Lote 2 — Nuevas Referencias Incorporadas (Docencia: Fases 4 y 5)

| # | Imagen en `0-IMÁGENES DISEÑO/` | Archivo destino | Estado actual vs. referencia |
|---|---|---|---|
| 4 | `Panel Docente_ Alumnos de Qaway Academy.png` | `src/pages/teacher/Students.tsx` | Ya calcula progreso por alumno, lecciones completadas, quizzes y última actividad (`acad_enrollments`, `acad_progress`, `acad_quiz_attempts`). Falta alinear UI a 5 KPIs reales (`Alumnos totales`, `Activos`, `Sin actividad`, `Cursos en progreso`, `Certificaciones otorgadas`), filtro en pills + `AcademySelect` por curso, exportación CSV real, tabla paginada con barra de avance y `useTenant()`. |
| 5 | `Panel docente de tareas y entregas.png` | `src/pages/teacher/TaskReview.tsx` | Ya gestiona calificación/retroalimentación (`reviewSubmission`, `acad_submissions`). Falta alinear UI a 4 KPIs reales (`Tareas creadas`, `Pendientes de revisión`, `Calificadas`, `Con plazo / Próximas`), filtros en pills (`Todas`, `Pendientes`, `Calificadas`, `Sin revisar`), buscador, tabla paginada (`Tarea / Actividad`, `Curso`, `Entregas`, `Estado`, `Plazo`, `Acciones`) manteniendo intacto el flujo de revisión/calificación y agregando `useTenant()`. |

---

## Lote 3 — Nuevas Referencias Incorporadas (Administración: Fases 6 y 7) + Inventario Vertical

| # | Imagen en `0-IMÁGENES DISEÑO/` | Archivo destino | Estado actual vs. referencia |
|---|---|---|---|
| 6 | `Panel Admin_ Resumen de Administracion de Qaway Academy.jpg` | `src/pages/admin/Dashboard.tsx` | Actualmente tiene 4 KPIs y actividad vacía. La referencia propone 5 KPIs (`Total de usuarios`, `Cursos publicados`, `Inscripciones`, `Organizaciones (tenants)`, `Certificaciones emitidas`), gráficos con `recharts` (ya instalado en `3-academy`), tabla resumen de organizaciones suscritas a `academia`, `Actividad reciente`, `Accesos rápidos` y `Estado del sistema`. **Regla:** solo series y conteos reales de Supabase (nunca porcentajes de crecimiento inventados). |
| 7 | `Panel Admin_ Gestion de Cursos de Qaway Academy.jpg` | `src/pages/admin/Courses.tsx` | Actualmente es una tabla básica sin KPIs ni paginación. La referencia propone 5 KPIs reales (`Cursos totales`, `Publicados`, `En edición`, `Borradores`, `Archivados`), botón `Exportar` CSV + `+ Nuevo curso`, pills por estado, buscador, columna Organización/Tenant, Instructor, Inscritos, Estado, Actualización y paginación. |
| Ref | `Panel Admin_ Tenants y Organizaciones de Qaway Academy.jpg` | *(Referencia de consulta, NO CRUD duplicado)* | **No se duplica el CRUD de `0-panel`.** La creación/gestión de `tenants`, planes y `tenant_app_subscriptions` vive en el Hub Global (`0-panel`). Academy solo puede mostrar listado de lectura de organizaciones con suscripción activa a `academia` dentro de `Resumen` o enlazando al selector global `PlatformAdminTopControls`. |

---

### Inventario Vertical Completo (Estado al 2026-12-13)

- **APRENDIZAJE (Aprobados):** `Inicio`, `Mis Cursos`, `Explorar Cursos`, `Rutas de Aprendizaje`, `Certificaciones`, `Recursos`, `Configuración`.
- **DOCENCIA:**
  - `Panel Docente` (`teacher/Dashboard.tsx`) — **Fase 1 aplicada ✅**
  - `Cursos Docentes` (`teacher/Courses.tsx`) — **Fase 2 aplicada ✅**
  - `Contenido` (`teacher/Content.tsx`) — **Fase 3 aplicada ✅**
  - `Alumnos` (`teacher/Students.tsx`) — **Fase 4 aplicada ✅**
  - `Tareas y Alumnos` (`teacher/TaskReview.tsx`) — **Fase 5 pendiente de `"aplica"`**
- **ADMINISTRACIÓN (Sidebar superior):**
  - `Resumen` (`admin/Dashboard.tsx`) — **Fase 6 documentada (con imagen)**
  - `Gestión de Cursos` (`admin/Courses.tsx`) — **Fase 7 documentada (con imagen)**
- **CONFIGURACIÓN → ADMINISTRACIÓN (faltan imágenes de referencia si se desea rediseñarlas):**
  - `Estudiantes` (`admin/Students.tsx`) — *sin imagen nueva*
  - `Docentes` (`admin/Teachers.tsx`) — *sin imagen nueva*
  - `Categorías` (`admin/Categories.tsx`) — *sin imagen nueva*
  - `Permisos` (`admin/Permissions.tsx`) — *sin imagen nueva*
- **FLUJOS INTERNOS (evaluar después):** `CourseNew.tsx`, `CourseEdit.tsx`, `CourseManage.tsx`, `CourseHub.tsx`, `LessonV2.tsx`.
