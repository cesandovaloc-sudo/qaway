# 1. Diagnóstico — Incorporación de Features: Presentaciones, Clases en Vivo y Creador de Cursos

**Fecha:** 2026-12-08  
**Módulo:** `src/pages/5-qaway-hub/3-academy/`  
**Fuentes base:**
- `1-PresentacionesLive.txt` (marcador de iniciativa para presentaciones en lección y clases en vivo)
- `2-Feature.txt` (propuesta funcional de Creador de Cursos, flujo Canva + Academy, asistente IA de producción y modalidades en vivo / pregrabada)
- Inspección directa del código actual de `3-academy` y `1-qawaylab-web/package.json`

---

## 1. Objetivo de la iniciativa

Evolucionar Qaway Academy en dos frentes complementarios sin mezclar responsabilidades ni consumir tokens de IA durante el estudio del alumno:

1. **Presentaciones y Clases en Vivo (`PresentacionesLive`):** permitir que una lección soporte presentaciones (diapositivas exportadas desde Canva en PDF/PPTX) y sesiones en vivo (Google Meet) con transición limpia a grabación pregrabada, sin romper el ciclo de vida de `LessonV2` ni violar la prohibición de `<iframe>` del Hub.
2. **Creador de Cursos + Asistente de Producción:** consolidar un entorno privado para docente/administrador donde se estructuran módulos, teoría, presentaciones, videos, evaluaciones y guías descargables, usando IA **únicamente en etapa de creación** (generar → revisar → guardar en Supabase), con **0 consumo de tokens** cuando el estudiante consume la lección.

---

## 2. Inventario real: qué ya existe vs. qué falta

Al contrastar `2-Feature.txt` con el estado real del repositorio (`3-academy` + host `1-qawaylab-web`), una parte importante de la base ya existe:

### A. Capacidades ya existentes en `3-academy`
- **Gestión de cursos y contenido:**
  - `src/pages/admin/CourseNew.tsx`, `src/pages/admin/CourseEdit.tsx`, `src/pages/admin/Courses.tsx`, `src/pages/admin/Categories.tsx`
  - `src/pages/teacher/CourseManage.tsx` (crear/eliminar módulos y lecciones, editar lección, subir recursos con `uploadResource`, guardar o extraer transcripción con `saveLessonTranscript` / `autoFetchTranscript`)
  - `src/pages/teacher/Content.tsx` (tablero de estado de lecciones: video, recursos, quiz, transcripción)
  - `src/pages/teacher/TaskReview.tsx` (revisión de tareas)
- **Evaluaciones:**
  - `src/components/teacher/QuizEditor.tsx` y `src/components/student/QuizPlayer.tsx` (evaluaciones nativas en React + Supabase, sin depender de H5P).
- **Vista de recursos y reproductor:**
  - `src/components/student/ResourcePreview.tsx`: renderiza PDF con `<object type="application/pdf">` y enlaces de descarga para otros formatos (cumple regla sin `<iframe>`).
  - `src/pages/student/LessonV2.tsx` + `src/hooks/useVideoProgressV2.ts` + `src/lib/services/progressV2.ts`: reproductor YouTube desacoplado de V1 (`Lesson.tsx` permanece intacto).
- **Dependencias ya instaladas (sin necesidad de instalar paquetes nuevos de entrada):**
  - En `3-academy/package.json`: `docx` (`^9.7.1`), `pdfkit` (`^0.19.1`), `exceljs` (`^4.4.0`), `lucide-react`, `framer-motion`.
  - En `1-qawaylab-web/package.json` (host que compila Academy): `@tiptap/react` + extensiones (`starter-kit`, `image`, `link`, `youtube`, `highlight`, `color`, `placeholder`), `recharts`, `jspdf`, `jspdf-autotable`, `dompurify`, `zod`.

### B. Brechas reales detectadas
1. **Presentaciones en lección (`PresentacionesLive`):**
   - Hoy un PDF se muestra como recurso adjunto genérico (`<object type="application/pdf">`) dentro de `ResourcePreview.tsx`, no como una experiencia de **presentación por diapositivas** (navegación slide-by-slide, pantalla completa, descarga opcional de `.pptx` fuente).
   - No existe flujo dedicado para **clases en vivo** (horario, estado `programada` / `en vivo` / `finalizada`, botón de acceso a Google Meet, y enlace posterior a la grabación en YouTube).
2. **Fragmentación del Creador de Cursos:**
   - La edición de metadatos (`admin/CourseEdit.tsx`) y la gestión curricular (`teacher/CourseManage.tsx`) viven separadas y usan `<textarea>` planos para contenido teórico en lugar de un editor enriquecido (`@tiptap/react`, ya disponible en el repo).
   - `StudentPreviewPanel.tsx` no está integrado con la vista moderna `LessonV2`.
3. **Asistente IA de producción (offline para el alumno):**
   - No existe todavía un generador asistido en el Creador para producir borradores de **resumen de lección**, **guía de estudio**, **glosario**, **preguntas de quiz** o **bibliografía** a partir del texto maestro de la lección, con revisión docente antes de publicar.
4. **Regla estricta sobre fórmulas y datos técnicos:**
   - Cualquier cálculo financiero, estadístico o técnico incluido en guías/evaluaciones debe validarse por lógica determinista en código, nunca delegarse sin verificación a un LLM.

---

## 3. Decisiones técnicas clave

| Área | Decisión recomendada | Justificación |
| --- | --- | --- |
| **Diseño de presentaciones** | **Canva (externo) → PDF (visualización) + PPTX opcional (descarga)** | Evita construir un editor de slides desde cero y mantiene línea gráfica Qaway Lab sin depender de `<iframe>` ni enlaces editables públicos de Canva. |
| **Visor de presentaciones / PDF** | Mantener `<object type="application/pdf">` o evaluar `pdfjs-dist` en canvas si se requiere control slide-by-slide | Respeta la prohibición de `<iframe>` del Hub (`AGENTS.md`). |
| **Editor de contenido teórico** | Reutilizar `@tiptap/react` + `dompurify` (ya instalados en el host) | Cero dependencias nuevas, HTML sanitizado, experiencia moderna para el docente. |
| **Clases en vivo vs. pregrabadas** | Google Meet (enlace externo con estado/horario) + OBS/YouTube (grabación) | No desarrollar videoconferencia propia ni almacenar video pesado en PostgreSQL. |
| **Uso de IA** | Solo en el Creador (borrador revisable → guardado en Supabase) | El alumno lee contenido persistido; costo marginal de tokens = 0 por visualización. |
| **Bibliotecas diferidas** | `Slidev`, `PptxGenJS`, `Mermaid`, `H5P` | No instalar hasta que exista un requerimiento activo que el stack actual (`React`, `Tiptap`, `Recharts`, `docx`, `jspdf`) no cubra. |
| **Compatibilidad V1 vs. V2** | Toda mejora de consumo entra en `LessonV2.tsx` | V1 (`Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts`) no se toca. |
