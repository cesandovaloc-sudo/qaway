# Checklist pre-test operativo — Ruta completa del estudiante

## Propósito

Este documento define lo que debe quedar cerrado antes de ejecutar el test funcional end-to-end. La auditoría y los typechecks no sustituyen este checklist: cada punto debe tener evidencia en código, en base de datos o en una ejecución funcional controlada.

## Estado actual

La ruta ya tiene documentación, correcciones de entrada/tenant y scope de catálogo. Todavía no debe declararse operativa al 100% porque faltan cierres funcionales en configuración, lecciones, progreso, checkout, finalización y certificados.

## 1. Inventario completo de páginas y rutas

### Público y autenticación

- [ ] Catálogo público: carga, filtros, estados vacío/error y enlaces.
- [ ] Detalle público de curso: contenido, precio, vista previa y CTA principal.
- [ ] Login Hub: redirección central y preservación de `redirect`.
- [ ] Registro Hub: creación de cuenta y retorno al destino.
- [ ] Recuperación: flujo de recuperación y retorno seguro.
- [ ] Login standalone: sesión, perfil y destino según rol.
- [ ] Verificación pública: código válido, inválido, manipulado y certificado inexistente.

### Estudiante autenticado

- [ ] `Panel`: matrículas, progreso, certificados, recomendaciones y CTAs.
- [ ] `MyCourses`: cursos, estados, continuidad y enlaces por slug.
- [ ] `ExploreCourses`: catálogo, búsqueda/filtros, estado de inscripción y detalle.
- [ ] `CourseHub`: contenido, progreso, recursos, favorito y comienzo/continuidad.
- [ ] `LessonV2`: reproductor, notas, recursos, transcript, quiz y progreso.
- [ ] Confirmar que `LessonV2` cubre todos los casos antes atendidos por V1.
- [x] V1 quedó oculto del producto: no hay importación ni ruta activa que consuma `Lesson.tsx`. El archivo se conserva únicamente como deuda documentada para eliminación posterior.
- [ ] `LearningPaths`: carga, persistencia, avance y navegación.
- [ ] `Resources`: recursos globales, por curso, descarga y signed URLs.
- [ ] `Purchases`: historial, estados y scope del usuario/tenant.
- [ ] `Settings`: perfil, avatar, teléfono, bio, preferencias y errores parciales.
- [ ] `Certificates`: listado real, descarga, compartir y enlace de verificación.
- [ ] `Checkout`: curso correcto, precio correcto, sesión, pago, retorno y matrícula.

## 2. Revisión común por cada página

Para cada pantalla se debe verificar:

- [ ] Todos los botones tienen handler o enlace válido.
- [ ] Todos los enlaces apuntan a rutas existentes.
- [ ] Los parámetros (`slug`, `courseId`, `lessonId`, `code`) se validan y resuelven correctamente.
- [ ] Loading no dispara consultas antes de sesión/tenant cuando son necesarios.
- [ ] Estado vacío es distinto de error de red, RLS o RPC.
- [ ] El error visible permite reintentar sin perder el contexto.
- [ ] No hay `.catch(() => [])` que oculte fallos críticos.
- [ ] Las consultas están acotadas por usuario, curso y tenant.
- [ ] Las mutaciones invalidan las cachés relacionadas.
- [ ] No se confía en `student_id`, `tenant_id`, precio o estado enviados por el cliente.
- [ ] No se crean interfaces nuevas ni se altera el diseño aprobado.

## 3. Configuración y perfil

- [ ] El estudiante solo puede modificar su propio perfil.
- [ ] Nombre, teléfono y biografía persisten en las tablas/servicios correctos.
- [ ] `auth.user_metadata`, `users` y `acad_profiles` no quedan inconsistentes.
- [ ] El avatar se sube al bucket/path esperado y se actualiza la URL.
- [ ] Un fallo de Storage o de base de datos no deja una confirmación falsa.
- [ ] Se conserva el estado anterior si una operación parcial falla.
- [ ] El avatar y nombre se refrescan en el shell, menú y panel.
- [ ] El cambio de tenant no expone ni mezcla perfil o preferencias de otra empresa.

## 4. Catálogo, inscripción y checkout

- [ ] El catálogo global usa `tenant_id IS NULL`.
- [ ] El catálogo empresarial usa el tenant activo.
- [ ] Featured/popular/new/top-rated respetan el mismo scope.
- [ ] Un usuario no autenticado vuelve al curso solicitado después del login.
- [ ] La inscripción gratuita usa `acad_enroll_after_payment`.
- [ ] La RPC deriva `auth.uid()` y el tenant desde el curso.
- [ ] El carrito no contiene `student_id` ni `tenant_id` confiados desde el navegador.
- [ ] El producto comercial corresponde al curso.
- [ ] El precio efectivo se valida server-side.
- [ ] El checkout crea una sola operación y no duplica pago/matrícula.
- [ ] El retorno post-pago refresca matrícula, acceso y cachés.

## 5. Lecciones, acceso y progreso

- [ ] Curso gratuito permite acceso según la regla definida.
- [ ] Curso privado bloquea acceso directo sin matrícula/pago/suscripción.
- [ ] Estudiante de Tenant A no puede abrir una lección de Tenant B.
- [ ] V2 monta el contenedor de video de forma estable.
- [ ] V2 es el único reproductor probado para el producto final.
- [ ] Siguiente/anterior resuelve la lección correcta.
- [ ] `lessonId` y el índice visible no se confunden.
- [ ] El progreso se actualiza solo mediante la RPC autorizada.
- [ ] Los segundos vistos no retroceden por una petición vieja.
- [ ] El umbral de finalización es consistente entre UI y servidor.
- [ ] Pausa, cambio de pestaña y desmontaje hacen flush del progreso.
- [ ] Recursos, notas, transcript y quizzes respetan el acceso del curso.

## 6. Finalización y certificados

- [ ] Está identificado el evento exacto que marca la matrícula como `completed`.
- [ ] La finalización requiere todas las condiciones reales del curso.
- [ ] La emisión del certificado ocurre automáticamente cuando corresponde.
- [ ] La emisión es idempotente y no duplica certificados.
- [ ] Curso, matrícula y certificado conservan el mismo `tenant_id`.
- [ ] `Certificates` muestra certificados persistidos, no datos calculados o ficticios.
- [ ] Descarga funciona con la URL y permisos esperados.
- [ ] Compartir no expone datos privados innecesarios.
- [ ] La verificación pública devuelve solo información permitida.
- [ ] Un certificado de otro tenant no puede ser consultado indebidamente.

## 7. Aislamiento multi-tenant y permisos

- [ ] Se prueba usuario global frente a catálogo global.
- [ ] Se prueba usuario Tenant A frente a catálogo Tenant A.
- [ ] Se prueba cambio Tenant A → Tenant B con invalidación de caché.
- [ ] Se intenta leer matrícula, progreso, recursos, pagos y certificados de Tenant B.
- [ ] Se intenta abrir curso/lección de Tenant B por URL directa.
- [ ] Todas las pruebas negativas devuelven denegación o conjunto vacío correcto.
- [ ] Platform admin y Academy admin de tenant mantienen permisos distintos.
- [ ] La sesión expirada no permite mutaciones ni acceso privado.

## 8. Evidencia requerida antes del test E2E

- [ ] Matriz final de rutas y botones revisada.
- [ ] Contratos RPC y migraciones existentes confirmados.
- [ ] RLS de tablas de estudiante confirmada.
- [ ] Estado de cachés e invalidaciones revisado.
- [ ] Errores silenciosos corregidos o justificados.
- [ ] `npm run typecheck` en verde.
- [ ] `npx tsc --noEmit -p src/pages/5-qaway-hub/3-academy/tsconfig.json` en verde.
- [ ] `git diff --check` en verde.
- [ ] No ejecutar `npm run build` según la restricción del proyecto.

## Criterio de salida

La ruta queda **lista para test funcional** únicamente cuando los puntos críticos de las secciones 3 a 7 están cerrados y existe evidencia de que login, inscripción/checkout, acceso a curso mediante V2, progreso, finalización, certificado y verificación operan sin mezcla de tenants. El cierre definitivo incluye eliminar la ruta/importación V1, no dejarla como fallback.
