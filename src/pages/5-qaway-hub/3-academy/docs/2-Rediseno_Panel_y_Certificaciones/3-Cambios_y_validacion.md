# 3. Cambios, Validación y Deuda Técnica Registrada

**Fecha:** 2026-12-07  
**Validación:** `npm run typecheck` (`tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.crm.json`) → **0 errores**.

## Cambios aplicados en código

- `src/pages/student/Panel.tsx`:
  - `Tu próxima meta` en 2 columnas con anillo SVG `80×80px` (`#0066ff`).
  - `Distribución por especialidad` con top 3 barras (`h-3.5`), colores de marca `#19283b` / `#0066ff` y difuminado interactivo en la 4.ª fila.
- `src/contexts/AuthContext.tsx`:
  - Prioridad de `centralUser.full_name` (`Carlos Sandoval`) y `centralUser.avatar_url` sobre `acad_profiles`.
- `src/components/common/UserMenu.tsx`:
  - Píldora de perfil y menú desplegable alineados con `4-gestor_proyectos/src/components/Topbar.tsx` (foto circular, nombre completo y rol `Admin plataforma`).
- `src/pages/student/Certificates.tsx`:
  - Corregido el enlace de `Explorar Cursos` de `/academy/app/cursos` a `/academy/app/panel/explorar`.
  - Rediseño completo con banner superior, pestañas (`Mis Certificaciones`, `Disponibles`, `En Progreso`), tarjetas con miniatura de diploma, vista previa PDF/imprimible, KPIs laterales, verificador de código y menú `...` con submenú colapsable **Compartir en redes sociales** (`LinkedIn`, `WhatsApp`, `Facebook`, `X`).
- `src/pages/student/Resources.tsx`:
  - Rediseño completo combinando banner superior, chips dinámicos por tipo de archivo, buscador, selector de vista (**Tarjetas / Lista / Carpetas por curso**) y fix de ruta `Explorar Cursos` hacia `/academy/app/panel/explorar`.
- `src/pages/student/CourseHub.tsx`:
  - Rediseño de la vista de ingreso al curso (`/academy/app/panel/cursos/:slug`) con hero superior (categoría, metadatos, CTA continuar/comenzar y portada), pestañas (`Contenido del curso`, `Detalles`, `Recursos`), indicadores por módulo y barra lateral derecha (`Tu progreso`, `Recursos del curso`, `Instructor`).
- `src/pages/student/LessonV2.tsx` + `AcademyAppPage.jsx` + `src/layouts/StudentLayout.tsx`:
  - Vista experimental V2 de clase (`/academy/app/panel/cursos/:slug/leccion-v2/:lessonId`) sin modificar `Lesson.tsx` ni `LessonLayout.tsx` originales.
  - Rail izquierdo colapsado automático en `StudentLayout.tsx`, temario izquierdo y panel derecho colapsables independientemente, reproductor conectado a `useVideoProgress` y desplegable personalizado de velocidad/calidad.

---

## Deuda Técnica / Datos Temporales (ELIMINAR / RESOLVER DESPUÉS)

### 1. Datos temporales insertados en Supabase (`qrusdsqgygfolxfrafyd`) para revisión visual
Se insertaron únicamente para la cuenta `s.admin@qawaylab.com` (`e478979a-2c16-49a7-892c-4208b95b4031`) y deben eliminarse cuando finalice la revisión/capturas:

- **`acad_progress` (6 lecciones de `Introducción al Desarrollo Web` = 67%):**
  - `b0000101-0000-0000-0000-000000000001` a `b0000106-0000-0000-0000-000000000001`.
- **`acad_certificates` (2 certificados emitidos para prueba visual):**
  - `d4d609d6-159b-441a-ac20-c6e644c09b29` (`Diseño UX/UI Profesional`)
  - `4065ad78-bc81-4d84-b9a8-24086c301807` (`Data Science Fundamentals`)

SQL de limpieza pendiente (NO ejecutar hasta terminar revisión):
```sql
DELETE FROM acad_progress
WHERE student_id = 'e478979a-2c16-49a7-892c-4208b95b4031'
  AND lesson_id IN (
    'b0000101-0000-0000-0000-000000000001',
    'b0000102-0000-0000-0000-000000000001',
    'b0000103-0000-0000-0000-000000000001',
    'b0000104-0000-0000-0000-000000000001',
    'b0000105-0000-0000-0000-000000000001',
    'b0000106-0000-0000-0000-000000000001'
  );

DELETE FROM acad_certificates
WHERE id IN (
  'd4d609d6-159b-441a-ac20-c6e644c09b29',
  '4065ad78-bc81-4d84-b9a8-24086c301807'
);
```

### 2. Elementos hardcodeados / derivados en UI a resolver estructuralmente después
- **En `Panel.tsx` (`Inicio`):**
  - Imagen estática del banner `/assets/pages/4-academy/banner-mis-cursos.jpg` y copy editorial fijo (`"Aprende, implementa y genera resultados"`).
  - Conteo/cursos visibles cuando el usuario es `admin` (`getMyEnrollments` devuelve todos los cursos publicados como si estuviera inscrito en los 15, lo cual infla `15 Cursos inscritos` y `15 En curso`). Debe separarse la vista de alumno real vs. catálogo admin.
- **En `LearningPaths.tsx` (`Rutas de Aprendizaje`):**
  - Las rutas se agrupan dinámicamente por `course.category` y usan textos/FAQ derivados en frontend mientras no exista tabla dedicada `acad_learning_paths` en Supabase.
- **En `Certificates.tsx` (`Certificaciones`):**
  - Cuando `certificate_url` tiene PDF en Storage, usa `<object type="application/pdf">` (mismo visor que `ResourcePreview.tsx`); cuando es `null` (certificados temporales sin PDF generado), muestra el diploma imprimible.
  - **Compartir en LinkedIn con código:** El botón de tres puntos ya abre LinkedIn con `https://www.linkedin.com/profile/add` prellenando nombre del curso, `Qaway Academy`, fecha y `certId` (`QWY-...`), pero para que el `certUrl` sea verificable públicamente por terceros sin iniciar sesión falta: (1) ruta pública en `App.tsx` (`/academy/verificar/:codigo`), y (2) política RLS o RPC `SECURITY DEFINER` de solo lectura pública en `acad_certificates`.
