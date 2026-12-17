# Hallazgos y Reglas Playwright para Creador de Instructivos (Piloto Academy)

Fecha: 2026-12-16  
Piloto ejecutado: `src/pages/5-qaway-hub/3-academy/tests/e2e/teacher_create_ai_course.py`  
Resultado validado: `E2E OK | Curso creado: Agentes de IA (1797448207) | URL final: http://127.0.0.1:4100/academy/app/docente/cursos/agentes-de-ia-1797448207`

---

## 1. Reglas obligatorias para el motor Playwright (`16-Creador de Isntructivos`)

1. **Bóveda externa y `storageState` por rol:**
   - Leer credenciales fuera del repo desde `%USERPROFILE%\.qaway-e2e\credentials.env` y persistir la sesión en `%USERPROFILE%\.qaway-e2e\auth\<rol>.storageState.json` (verificado con `teacher_create_course.py` y `teacher_create_ai_course.py`).
   - Permite correr flujos completos en **0 tokens** de IA sin volver a pedir contraseñas.

2. **Espera real a hidratación de `useAuth()` y redirección:**
   - No basta con `page.goto(..., wait_until="networkidle")` ni `page.wait_for_url("**/academy/app/**")`, porque los layouts (`TeacherLayout`, etc.) muestran brevemente un spinner antes de redirigir a `/login` si no hay sesión, y React Router cambia la URL antes de que `useAuth()` termine.
   - Usar `wait_for_function` esperando explícitamente `window.location.pathname.includes('/login') || Boolean(document.querySelector('main h1, .academy-app-root h1'))` antes de decidir si autenticar o guardar `storageState`.

3. **Cierre del banner de cookies antes de guardar sesión y enviar formularios:**
   - El banner fijo inferior (`z-[9999]`, botón `"Aceptar todas"`) intercepta clics en botones ubicados en la parte baja de formularios (ej. `Crear curso` en `CourseNew.tsx`).
   - Ejecutar `dismiss_cookie_banner(page)` tras el login (para persistir el consentimiento en `storageState`) y antes de envíos críticos.

4. **Sincronización tras re-renders (`loadCourse()`) y subidas a Storage:**
   - En `CourseManage.tsx`, guardar transcripción abre un `prompt()` nativo, muestra modal de alerta (`Aceptar`/`Entendido`) y dispara `loadCourse()` desmontando formularios abiertos (`element was detached from the DOM`).
   - Esperar confirmación del modal + `networkidle` antes de abrir el siguiente formulario, y tras subir un archivo a Supabase Storage esperar `state="detached"` en el input del formulario en lugar de sleeps fijos.

5. **Selectores agnósticos entre `<input>` y `<textarea>`:**
   - En `QuizEditor.tsx`, el campo `"¿Cuál es la capital de Francia?"` es `<textarea>`, no `<input>`. Preferir `[placeholder="..."]` o `get_by_placeholder(...)`.

---

## 2. Hallazgos UX detectados en `3-academy` durante el piloto — [RESUELTO 2026-12-16]

- **`CourseManage.tsx` (transcripción) — [RESUELTO]:** reemplazado `window.prompt()` nativo por un modal propio de Academy (`<textarea>` + `Cancelar` / `Guardar transcripción`) y actualización in-place del estado (`patchLessonTranscriptInState`) sin recargar el árbol completo (`loadCourse()`).
- **Banner de cookies global (`CookieBanner.jsx`) — [RESUELTO]:** ocultado automáticamente dentro de rutas autenticadas (`/academy/app/*` y `/hub/*`), manteniéndolo activo en la web pública, para que nunca bloquee botones inferiores de formularios.

---

## 3. Cobertura validada en el piloto

- Autenticación docente reutilizando `academy-teacher.storageState.json` (sin errores de consola ni HTTP >= 400).
- Creación de curso `Agentes de IA (1797448207)`, 1 módulo y 2 lecciones.
- Carga de 2 URLs de YouTube (`UGh6q6rKVM4`, `Qb4J9P7n6zo`) y 2 transcripciones manuales.
- Subida real de 5 archivos PDF a Supabase Storage (3 en Lección 1, 2 en Lección 2).
- Creación de 2 Tareas/Entregables y 2 Quizzes con preguntas y opciones.
