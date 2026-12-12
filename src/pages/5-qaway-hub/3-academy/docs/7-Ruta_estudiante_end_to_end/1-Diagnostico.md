# Diagnóstico — Ruta end-to-end del estudiante

## Alcance

Auditoría de la ruta real de un estudiante desde el login hasta la obtención y verificación del certificado. Se revisaron rutas, layouts, botones/enlaces, servicios, consultas Supabase, funciones RPC, estados vacíos y los dos reproductores existentes. **Decisión vigente:** V2 será el reproductor final; V1 queda como deuda temporal y se eliminará junto con su ruta cuando V2 termine la validación. No se crearán nuevas dependencias sobre V1.

## 1. Mapa de rutas y entradas

### Entrada pública y autenticación

| Paso | Ruta | Implementación | Resultado esperado |
|---|---|---|---|
| Catálogo | `/academy/app/cursos` | `public/Courses.tsx` | Ver cursos publicados |
| Detalle público | `/academy/app/cursos/:slug` | `public/CourseDetail.tsx` | Ver contenido, precio y CTA |
| Login Hub | `/academy/app/acceder` | Redirige a `/login` central | Regresar a Academy mediante `redirect` |
| Registro Hub | `/academy/app/registro` | Redirige a `/registrarse` central | Crear cuenta y volver al destino |
| Recuperación Hub | `/academy/app/recuperar` | Redirige a `/login` central | Recuperar credenciales |
| Login standalone | `/academy/acceder` | `public/Login.tsx` | Autenticación local de Academy |

### Área autenticada del estudiante

| Ruta | Pantalla | Función |
|---|---|---|
| `/academy/app/panel` | `student/Panel.tsx` | Resumen de inscripciones, progreso, certificados y recomendaciones |
| `/academy/app/panel/cursos` | `student/MyCourses.tsx` | Cursos inscritos |
| `/academy/app/panel/cursos/:slug` | `student/CourseHub.tsx` | Contenido, progreso, recursos y CTA de continuidad |
| `/academy/app/panel/cursos/:slug/leccion-v2/:lessonId` | `student/LessonV2.tsx` | Reproductor V2, progreso, notas y recursos |
| `/academy/app/panel/cursos/:slug/leccion/:lessonId` | `StudentLessonGate` + `student/Lesson.tsx` | Reproductor V1 protegido |
| `/academy/app/panel/explorar` | `student/ExploreCourses.tsx` | Catálogo autenticado y estado de inscripción |
| `/academy/app/panel/explorar/:slug` | `public/CourseDetail.tsx` | Detalle para convertir/inscribirse |
| `/academy/app/panel/rutas` | `student/LearningPaths.tsx` | Rutas guardadas, recomendación y avance |
| `/academy/app/panel/recursos` | `student/Resources.tsx` | Recursos disponibles del estudiante |
| `/academy/app/panel/certificados` | `student/Certificates.tsx` | Certificados, descarga, compartir y verificación |
| `/academy/app/panel/compras` | `student/Purchases.tsx` | Historial de pagos |
| `/academy/app/panel/configuracion` | `student/Settings.tsx` | Perfil, avatar, teléfono, bio y preferencias |

### Salida pública del certificado

| Ruta | Pantalla | Función |
|---|---|---|
| `/academy/app/verificar` | `public/VerifyCertificate.tsx` | Formulario de verificación |
| `/academy/app/verificar/:code` | `public/VerifyCertificate.tsx` | Verificación directa mediante código |

## 2. Recorrido funcional esperado

1. El usuario entra al catálogo o recibe un enlace de Academy.
2. Presiona el CTA existente para iniciar sesión, registrarse o comprar.
3. La autenticación central conserva el `redirect` hacia `/academy/app/panel` o hacia el recurso solicitado.
4. `AuthContext` carga el perfil Academy y la membresía tenant activa.
5. `TenantContext` resuelve la empresa activa; el estudiante no debe ver cursos, matrículas, recursos, progreso, pagos o certificados de otra empresa.
6. `StudentLayout` autoriza al usuario autenticado y construye el shell existente.
7. El panel consulta en paralelo matrículas, progreso global y certificados.
8. El estudiante explora cursos publicados, visualiza el detalle y usa el CTA de inscripción/checkout.
9. La inscripción se crea mediante `acad_enroll_after_payment`; el servidor deriva el tenant desde el curso y no confía en `student_id` del cliente.
10. El estudiante abre el curso desde `MyCourses` o `Panel`.
11. `CourseHub` carga el curso, progreso y recursos autorizados.
12. El CTA “Comenzar curso” o “Continuar curso” lleva a una lección.
13. La lección V2 valida el acceso. Los cursos gratuitos pueden entrar; los privados requieren matrícula, pago o suscripción válidos.
14. El reproductor V2 registra progreso mediante RPC server-side, con umbral de finalización del 95%.
15. El estudiante navega entre lecciones, consulta recursos, toma quizzes y guarda notas cuando aplica.
16. Al completar el curso, la matrícula pasa a `completed` y el certificado queda disponible.
17. `Certificates` muestra el certificado, código, descarga/compartir y enlace público.
18. `VerifyCertificate` usa `acad_verify_certificate` y solo expone la información pública permitida.

## 3. Inventario de conexiones actuales

### Datos del estudiante

- `getEnrollments(studentId)` consulta `acad_enrollments` y filtra por tenant activo en cliente además de RLS.
- `getStudentProgressOverview(studentId)` alimenta el panel.
- `getCourseProgress(studentId, courseId)` alimenta `CourseHub` y `LessonV2`.
- `getCertificates(studentId)` consulta `acad_certificates` con tenant scope.
- `getPayments(studentId)` alimenta Compras.
- `getStudentResources(studentId)` y `getCourseStudentResources(studentId, courseId)` alimentan Recursos y CourseHub.
- `getSavedPaths()` alimenta Rutas.
- `getLessonNote()` / `saveLessonNote()` alimentan notas en el reproductor V2.

### Operaciones server-side

- `acad_enroll_after_payment`: inscripción segura y derivación de tenant.
- `acad_resolve_course_access`: resolución unificada de acceso.
- `acad_update_lesson_progress`: progreso con validación server-side.
- `acad_verify_certificate`: verificación pública sin exponer IDs ni email.

## 4. Hallazgos iniciales que requieren cierre

### A. Contexto tenant del estudiante

El layout del estudiante no consume explícitamente `TenantContext`; depende de que los servicios lean el scope global. Debe probarse que `AcademyProviders` monta `TenantProvider` antes de todas las rutas y que el scope está listo antes de las consultas. Si no está listo, existe riesgo de consultar catálogo global o mostrar estados vacíos transitorios.

### B. Inscripción y CTA de acceso

`CourseHub` construye el CTA de comenzar/continuar basándose principalmente en progreso. La autorización real ocurre más abajo. Debe verificarse que un estudiante no inscrito no pueda llegar a una lección privada únicamente mediante navegación directa y que el CTA de cursos pagos lleve al checkout correcto.

### C. Consolidación del reproductor V2

Actualmente existen rutas V1 (`Lesson.tsx`) y V2 (`LessonV2.tsx`) con contratos distintos de `lessonId`. El producto final conservará únicamente V2. Antes de eliminar V1 debe verificarse en V2 el contrato definitivo de `lessonId`, resolución de módulo/lección, guardas de acceso, navegación siguiente/anterior, progreso, recursos, notas, transcript, quizzes y finalización.

### D. Certificación

La UI muestra certificados y códigos calculados a partir del ID. Debe verificarse que la emisión efectiva ocurra al completar el curso, que no dependa solo de datos de prueba, que sea idempotente y que el certificado quede en el mismo tenant de la matrícula y el curso.

### E. Operaciones de estudiante pendientes de prueba real

No se ha ejecutado aún una prueba autenticada completa con estudiante real: login → matrícula gratis/pago → curso → lección → progreso → finalización → certificado → verificación pública. Tampoco se ha ejecutado la prueba negativa de estudiante Tenant A intentando leer recursos, progreso, compras o certificados de Tenant B.

### F. Persistencia de favoritos y rutas

`CourseHub` mantiene `savedCourse` en estado local; el botón “Marcar como favorito” no demuestra persistencia. Debe compararse con `savedPaths` y determinarse si es un botón visual incompleto o si existe una conexión esperada que falta. No se debe inventar una interfaz nueva.

### G. Perfil y avatar

`Settings` actualiza `auth.user_metadata`, `users` y `acad_profiles`, además de Storage. Debe verificarse consistencia, rollback lógico ante fallos parciales, bucket/path y que el estudiante no pueda modificar perfiles de terceros.

### H. Manejo de errores

Varias pantallas convierten errores de servicios en arrays vacíos mediante `.catch(() => [])`. Esto evita romper la UI, pero puede mostrar “sin cursos/certificados” cuando realmente hay un fallo de conexión o autorización. Debe revisarse sin alterar el diseño: conservar estados existentes y diferenciar error real de colección vacía.

## 5. Criterios de cierre

- Todas las rutas de estudiante tienen una entrada válida y un destino válido para cada botón principal.
- El `redirect` de autenticación retorna al flujo original.
- El tenant está resuelto antes de consultas dependientes del tenant.
- El estudiante solo ve y modifica sus datos y los cursos autorizados.
- La inscripción no acepta `student_id` confiado desde el cliente.
- El acceso directo a lecciones privadas queda bloqueado.
- V2 queda como único reproductor funcional y la ruta V1 se elimina después de su validación.
- El progreso se guarda y completa de forma idempotente.
- La certificación se emite solo al cumplir la condición de finalización y no se duplica.
- El certificado aparece en el panel y verifica públicamente con datos mínimos.
- Errores de red/autorización no se presentan como datos vacíos sin diagnóstico.
- Se ejecutan typechecks y revisión de source; no se ejecuta `build`.
