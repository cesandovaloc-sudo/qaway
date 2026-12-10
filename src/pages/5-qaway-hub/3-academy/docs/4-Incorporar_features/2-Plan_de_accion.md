# 2. Plan de Acción — Presentaciones, Clases en Vivo y Creador de Cursos

**Estado:** Planificado (pendiente de aprobación `"aplica"` por fase antes de tocar código de producción)  
**Restricciones transversales:**
- Respetar reglas de `AGENTS.md`: cero `<iframe>`, CSS scoped bajo `.academy-app-root`, rutas con `lazy()`, lecturas paralelas con `queryCache.ts` / `Promise.all`, RLS activo en Supabase Central.
- Mantener **intacto V1** (`Lesson.tsx`, `LessonLayout.tsx`, `useVideoProgress.ts`, `progress.ts`). Toda mejora de reproductor o consumo va sobre `LessonV2.tsx`.
- Documentar cada cambio y migración SQL primero en borrador dentro de `docs/` antes de aplicar en Supabase.

---

## Fase 1 — Presentaciones y Clases en Vivo (`PresentacionesLive`)

**Objetivo:** que `LessonV2` soporte lecciones con presentación visual (PDF de Canva + PPTX descargable opcional) y sesiones en vivo vía Google Meet con transición a grabación.

1. **Modelo de lección (borrador SQL en `docs/` → migración):**
   - Definir soporte de modalidad de lección (`video`, `live`, `presentation`, `reading`, `quiz`) o campos dedicados en `acad_lessons` / tabla auxiliar `acad_lesson_sessions` (`live_url`, `live_starts_at`, `live_ends_at`, `live_status`: `scheduled | live | ended | recording_ready`, `presentation_url`, `pptx_download_url`).
2. **Experiencia en `LessonV2.tsx`:**
   - **Modo Live:** tarjeta clara con fecha/hora local, estado en tiempo real, botón **Unirse a Google Meet** (nueva pestaña, sin `<iframe>`) y transición automática al reproductor YouTube cuando se cargue el `video_url` de la grabación.
   - **Modo Presentación:** visor limpio de PDF sin `<iframe>` (con `<object>` mejorado o render por páginas si se incorpora `pdfjs-dist`), más botón opcional para descargar `.pptx` de apoyo.
3. **Validación:**
   - `npm run typecheck` en verde y verificación de que `useVideoProgressV2` no se rompe cuando una lección alterna entre live, presentación y video.

---

## Fase 2 — Creador de Cursos Unificado (Docente / Admin)

**Objetivo:** unificar la producción curricular separando claramente el **Creador** (entorno docente) del **Reproductor** (`LessonV2`).

1. **Editor de contenido enriquecido:**
   - Integrar `@tiptap/react` (ya presente en el host) + `dompurify` en la edición de lecciones para redactar teoría, objetivos, fórmulas y ejemplos formateados.
2. **Flujo unificado de producción en `teacher/CourseManage.tsx` y `admin/CourseEdit.tsx`:**
   - Gestión en un solo flujo de: estructura (módulos y lecciones) → contenido teórico → presentación (PDF/PPTX) → video / sesión live → evaluación (`QuizEditor`) → recursos y bibliografía → publicación (`draft` → `review` → `published`).
3. **Vista previa real como alumno:**
   - Conectar el botón de previsualización del Creador directamente con `LessonV2` en modo preview para validar navegación, materiales y evaluaciones antes de publicar.

---

## Fase 3 — Asistente IA de Producción (0 tokens para el alumno)

**Objetivo:** acelerar la creación de materiales complementarios desde el Creador, guardando el resultado aprobado en Supabase.

1. **Acciones asistidas dentro del Creador (a partir del texto maestro de la lección):**
   - Generar borrador de **Resumen de conceptos**.
   - Generar borrador de **Guía de estudio / Glosario**.
   - Generar borrador de **Banco de preguntas** compatible con el esquema de `QuizEditor`.
   - Sugerir **Bibliografía y recursos**.
2. **Regla de gobernanza y costo:**
   - Flujo obligatorio: **Generar borrador → Revisión/edición docente → Guardar en Supabase**.
   - El estudiante nunca dispara llamadas a modelos de IA al abrir la lección o rendir una evaluación.
   - Cálculos/fórmulas financieras o técnicas se verifican con funciones deterministas en TypeScript antes de persistirse.

---

## Fase 4 — Exportables y Visualizaciones Bajo Demanda

**Objetivo:** habilitar generación de documentos descargables y diagramas solo cuando una fase anterior lo demande.

1. **Guías descargables:** usar `docx` (ya en `3-academy/package.json`) o `jspdf` (ya en host) para exportar guías de estudio desde el contenido guardado.
2. **Gráficos:** usar `recharts` (ya en host) cuando una lección o panel requiera visualización de datos.
3. **Evaluación diferida:** `Slidev`, `PptxGenJS`, `Mermaid` o `pdfjs-dist` se evaluarán únicamente si el flujo Canva → PDF/PPTX y `<object>` resultan insuficientes.

---

## Orden de ejecución recomendado

| Orden | Entregable | Prioridad |
| --- | --- | --- |
| 1 | `PresentacionesLive` en `LessonV2` (Live Meet + Presentación PDF/PPTX sin `<iframe>`) | P1 |
| 2 | Creador de Cursos unificado con editor Tiptap + preview hacia `LessonV2` | P1 |
| 3 | Asistente IA de producción con guardado en Supabase (0 tokens en consumo) | P2 |
| 4 | Exportables DOCX/PDF y diagramas bajo demanda | P3 |
