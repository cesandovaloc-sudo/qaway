# 1. Diagnóstico — Rendimiento de video, Supabase y reglas del Hub

**App:** Qaway Academy (`src/pages/5-qaway-hub/3-academy/`)  
**Fecha del análisis:** 2026-12-07  
**Rama:** `main-web`  
**Último commit:** `ccbf295a` — *feat(hub): rediseña Certificaciones, Recursos y CourseHub en Academy y actualiza módulos del Hub*  
**Alcance:** reproductor de video (V1 y V2), servicios Supabase, pantallas del estudiante, layouts, shell de entrada y cumplimiento del estándar `docs/13-Estandar_creacion_apps_hub/`.  
**Método:** lectura de código, inventario de rutas/archivos, `npm run typecheck`, y consultas **de solo lectura** a Supabase Central (funciones, RLS, índices y conteos) para verificar los contratos que usa el frontend.  
**Estado:** auditoría y planificación. **No se modificó código de producción.**

---

## 0. Veredicto ejecutivo

El síntoma reportado —video que queda cargando de forma lenta o infinita— **no es un problema de ancho de banda ni de YouTube**. Es una combinación de tres fallas estructurales que se refuerzan entre sí:

1. **El reproductor depende de invariantes de render que V2 rompe.** La API de YouTube reemplaza el `<div>` por un `<iframe>`, pero `destroy()` lo restaura en su posición original (verificado en Chrome). V1 funciona porque mantiene el contenedor siempre montado y destruye el player en el cleanup. V2 conserva el mismo hook, pero (a) espera `getCourseProgress` antes de `setLoading(false)` (`LessonV2.tsx:224-232`) y (b) reemplaza la página con `ResourcePreview` o el quiz (`LessonV2.tsx:334-341,484-496`). El efecto corre cuando el contenedor aún no existe —o no vuelve a correr cuando reaparece— y las guardas de `useVideoProgress.ts:154,200` abandonan en silencio: spinner “Cargando reproductor...” permanente. **Causa raíz principal del spinner en V2; en V1 el mismo flujo no falla.**
2. **El contrato del RPC de progreso no coincide con la base de datos.** El frontend llama `acad_update_lesson_progress` con `p_student_id`, `p_current_time` y `p_duration` (`progress.ts:11-16`); la función real en Supabase Central recibe `p_lesson_id`, `p_seconds_watched`, `p_last_position` y `p_completed`. **Cada latido falla y se silencia con `console.error` (`useVideoProgress.ts:125-127`): el video se ve, pero el progreso y la finalización nunca se guardan.**
3. **Cada cambio de lección vuelve a descargar el curso completo** (`Lesson.tsx:136` + `courses.ts:170-192`), y la resolución de acceso hace llamadas secuenciales adicionales (`enrollments.ts:70-89`). Aunque no es la causa del spinner, multiplica la latencia y el trabajo de red en cada clic del temario.

A esto se suman desviaciones del estándar del Hub: dos shells/routers paralelos (`AcademyAppPage.jsx` y `src/App.tsx`), una ruta V2 huérfana y sin enlaces, `iframe` para vistas previas, credenciales de configuración hardcodeadas y `localStorage` usado como verdad de negocio. La línea base de `typecheck` está rota y **oculta 14 errores adicionales** detrás del error de sintaxis de `App.tsx`.

**Conclusión:** el problema no es que YouTube “rompa React”, sino que el hook no tiene un contrato de ciclo de vida explícito (contenedor estable, token de intento, error visible) y V2 rompió las condiciones accidentales que V1 cumplía. Aplicar parches sobre el spinner (timeouts, reintentos, `setInterval` extra) no resuelve nada porque el efecto no vuelve a ejecutarse cuando el contenedor reaparece, y el RPC seguirá fallando. La corrección debe ser estructural, empezando por el ciclo de vida del reproductor y el contrato del RPC.

---

## 1. Severidad y hallazgos

**Leyenda:** `P0` bloquea la función principal · `P1` degrada gravemente la experiencia o la integridad de datos · `P2` rendimiento/arquitectura · `P3` cumplimiento, seguridad y saneamiento.

| ID | Sev. | Hallazgo | Evidencia |
|---|---|---|---|
| **P0-01** | P0 | El hook asume “contenedor montado + deps estables”. V2 rompe esa invariante (espera progreso antes de quitar `loading`; reemplaza la página con preview/quiz) y el hook sale sin error ni reintento → spinner infinito | `useVideoProgress.ts:154,200`; `LessonV2.tsx:224-232,311-320,334-341,484-496` |
| **P0-02** | P0 | El RPC de progreso se invoca con parámetros que no existen en la base; todos los latidos fallan y el error se silencia | `progress.ts:10-16`; función real en Central (ver §5.1) |
| **P0-03** | P0 | El cargador de la API de YouTube es por instancia, pisa el callback global y lo anula al desmontar; puede inyectar el script varias veces y dejar la API sin callback | `useVideoProgress.ts:134-151,265,285-290` |
| **P1-01** | P1 | `onReadyFiredRef` se marca `true` antes de crear el reproductor; si `onReady` nunca llega, no hay reintento ni estado de error visible | `useVideoProgress.ts:155,202,211-220` |
| **P1-02** | P1 | El último latido no se reinicia por lección y no se hace flush al desmontar/pausar/cerrar; el progreso de la nueva lección puede quedar bloqueado | `useVideoProgress.ts:108,120-121,285-301,346-351` |
| **P1-03** | P1 | Existe una ruta V2 huérfana (`leccion-v2`) sin enlaces desde la app; además desmonta el reproductor en quizzes y al abrir una vista previa | `App.tsx:178`; `AcademyAppPage.jsx:154`; `LessonV2.tsx:239,334-341,484-496` |
| **P1-04** | P1 | Cada cambio de lección vuelve a pedir el curso completo (módulos, lecciones, contenido, transcripciones y recursos) | `Lesson.tsx:133-170`; `courses.ts:170-192` |
| **P1-05** | P1 | `getEnrollments` se repite en layout y páginas; no hay proveedor ni caché compartida entre rutas | `StudentLayout.tsx:50-58`; `Panel.tsx:125-128`; `Certificates.tsx:138` |
| **P1-06** | P1 | La resolución de acceso hace inscripción y suscripción en serie, aunque son independientes | `enrollments.ts:55-92` |
| **P1-07** | P1 | `typecheck` falla en `App.tsx:147` y, al corregirlo, aparecen 14 errores más (incluida la V2 sin tipos) | `npm run typecheck`; ver §7 |
| **P2-01** | P2 | `getCourseProgress` hace dos consultas secuenciales por curso | `lessons.ts:56-78` |
| **P2-02** | P2 | `getStudentResources` trae **todos** los recursos del estudiante y `CourseHub` filtra en memoria | `resources.ts:20-47`; `CourseHub.tsx:57-67` |
| **P2-03** | P2 | `Panel` encadena inscripciones → progreso/certificados (cascada) y además pide el catálogo | `Panel.tsx:125-151,220` |
| **P2-04** | P2 | `Certificates` pide el catálogo completo y el progreso en una segunda etapa secuencial | `Certificates.tsx:136-148` |
| **P2-05** | P2 | `acad_resources` no tiene índice por `course_id` ni `lesson_id`; `acad_lessons` no tiene índice compuesto por estado/orden | Supabase Central (ver §5.3) |
| **P2-06** | P2 | `useData` no deduplica peticiones en vuelo ni cancela respuestas obsoletas; `Lesson` tampoco protege contra respuestas fuera de orden | `useData.ts:20-44`; `Lesson.tsx:133-170` |
| **P2-07** | P2 | Hay dos shells/routers con rutas divergentes: el del Hub y el standalone | `AcademyAppPage.jsx:122-195`; `src/App.tsx:145-231` |
| **P3-01** | P3 | Vistas previas de recursos y certificados usan `<iframe>` | `ResourcePreview.tsx:31-36`; `Certificates.tsx:824-828` |
| **P3-02** | P3 | La verificación de certificados es solo local (busca en los certificados del usuario); no hay ruta pública de verificación | `Certificates.tsx:181-192`; deuda ya documentada |
| **P3-03** | P3 | `localStorage` guarda notas, rutas guardadas y carrito; el volumen es preferencia de UI válida, los demás son datos de negocio | `LessonV2.tsx:256,298`; `LearningPaths.tsx:59,172`; `commerceBridge.ts:86,99` |
| **P3-04** | P3 | `commerceBridge` hardcodea URL y anon key de respaldo, y usa `fetch` directo en vez del cliente compartido | `commerceBridge.ts:36-37,116-117,119-130` |
| **P3-05** | P3 | `check_user_course_access` es `SECURITY DEFINER`, ejecutable por `anon`, confía en `p_user_id` y no fija `search_path` | Supabase Central (ver §5.2) |
| **P3-06** | P3 | `mask-image-left` se usa pero no existe en CSS | `Resources.tsx:364`; sin definición en `src` |
| **P3-07** | P3 | 4 usos de `any` y 152 tamaños tipográficos arbitrarios (`text-[...]`) fuera de tokens | `Lesson.tsx:753-754`; `CourseDetail.tsx:210-211`; conteo en §6 |
| **P3-08** | P3 | Deuda temporal aún presente: progreso/certificados de prueba, copys hardcodeados, rutas de aprendizaje derivadas de categorías y catálogo de inscripciones inflado | documentado en `docs/2-Rediseno_Panel_y_Certificaciones/` |

---

## 2. Causa raíz del video (P0)

### 2.1 Mecánica real (verificada en Chrome) y por qué V1 sí funcionaba

**Hecho verificado empíricamente** con la API IFrame real (Chrome headless, tres ciclos crear → `onReady` → `destroy`): al ejecutar `new YT.Player(div, …)`, YouTube saca el `<div>` del DOM y lo reemplaza por el `<iframe>` (`isConnected = false`, `parentNode = null`). Pero `player.destroy()` **devuelve el mismo `<div>` a su posición original** (`isConnected = true`, mismo padre) y la API acepta crear un nuevo player sobre ese mismo nodo. Es el comportamiento del propio widget: guarda el elemento original en `this.l` y en `destroy()` hace `replaceChild(elementoOriginal, iframe)`.

Consecuencia: **el nodo no se pierde** en un cambio de lección si el cleanup destruye el player antes de recrear, y `useVideoProgress.ts:299` lo hace. Por eso **Lesson V1 funciona** en el flujo normal: contenedor siempre montado + `destroy()` en el cleanup + `onReadyFiredRef` reseteado.

> **Corrección al diagnóstico inicial:** la versión previa de este documento afirmaba que YouTube “no restaura el `<div>`” y que por eso fallaba todo cambio de lección. Eso es falso según la prueba anterior. V1 nunca tuvo ese fallo; V2 reintrodujo el síntoma por su arquitectura de carga y de render, no por el código del reproductor (que es el mismo hook y el mismo patrón de contenedor).

### 2.1.1 Cadena exacta del spinner en V2 (usuario autenticado)

1. Montaje inicial: `loading = true` (`LessonV2.tsx:83`), por lo que el early return de `LessonV2.tsx:311-320` **no renderiza el `<div ref={playerHostRef}>`**.
2. El efecto de datos obtiene el curso y ejecuta `setCourse`, `setFlatLessons` y `setCurrentLessonIndex` (`LessonV2.tsx:217-219`). Luego **`await getCourseProgress(...)`** (`LessonV2.tsx:225`) antes de llegar al `finally` que hace `setLoading(false)` (`LessonV2.tsx:232`).
3. React procesa esos `setState` mientras `loading` sigue en `true` y `currentLesson` ya está definido. Ese render **sigue sin montar el contenedor**, pero `videoUrl` ya cambió.
4. El efecto de `useVideoProgress` se ejecuta por el cambio de `videoUrl`/`lessonId`; encuentra `containerRef.current === null` y retorna en `useVideoProgress.ts:154`. No crea player, no deja cleanup pendiente.
5. `getCourseProgress` resuelve, `setLoading(false)` monta el `<div>`. Pero las dependencias del efecto (`videoUrl`, `lessonId`, `containerRef`) **no cambiaron**, así que el efecto no vuelve a ejecutarse. `playerReady` queda en `false` y la capa de `LessonV2.tsx:533-540` muestra “Cargando reproductor...” para siempre.
6. En modo público/anónimo (`user` nulo) no se ejecuta el `await`; todos los `setState`, incluido `setLoading(false)`, se agrupan en un solo render y el contenedor existe cuando el efecto corre. Por eso el fallo se reproduce con sesión iniciada y no en la vista previa pública.

### 2.1.2 Otras rutas de V2 que dejan el player muerto o en spinner

- **Abrir un recurso:** `if (previewResource) return <ResourcePreview …>` (`LessonV2.tsx:334-341`) reemplaza todo el árbol. El subárbol del reproductor se desmonta, pero el hook sigue montado y sus dependencias no cambian: **no hay cleanup ni nueva inicialización**. Al cerrar la vista previa se monta un `<div>` nuevo y el efecto no corre; si el player no había llegado a `onReady`, el spinner queda; si ya estaba listo, el área queda vacía y los controles actúan sobre un player que ya no existe.
- **Lección tipo quiz:** `isQuiz` sustituye la sección del reproductor por `<QuizPlayer>` (`LessonV2.tsx:484-488`) sin cambiar las dependencias del hook. Al volver a una lección de video suele recuperarse porque cambia `videoUrl`, pero durante el quiz el player anterior queda huérfano.
- **Cambio de curso:** `setLoading(true)` (`LessonV2.tsx:180`) desmonta el subárbol con un player activo y sin cleanup (las dependencias no cambian en ese render). El siguiente cambio de `videoUrl` sí limpia y recrea, por lo que normalmente se recupera; el caso inicial de §2.1.1 es el que queda bloqueado.

### 2.1.3 Lo que el hook sigue sin resolver de raíz

Aunque V1 funcione, el diseño sigue siendo frágil porque depende de que se cumplan condiciones externas:

- Si `destroy()` no se ejecuta (por ejemplo, un fallo silenciado en `destroyPlayer`, `useVideoProgress.ts:178-185`) o React remonta el contenedor sin cambiar las dependencias del efecto, el nodo sí queda desconectado y `useVideoProgress.ts:200` abandona sin reintento.
- `onReadyFiredRef.current = true` se asigna **antes** de `new window.YT.Player(...)` (`useVideoProgress.ts:202`); si la creación falla, no hay estado de error ni botón de reintento.
- `onError` de YouTube no está manejado: un video con embedding bloqueado, una política de cookies o un fallo de red dejan el spinner sin explicación.
- Si la API no carga en `API_CHECK_TIMEOUT`, el `fallbackInterval` se limpia y no informa nada (`useVideoProgress.ts:270-282`).

Por eso la corrección estructural no es “volver a V1”, sino darle al reproductor un contrato explícito: contenedor estable propiedad de React, host interno creado por el hook, token de intento, estado de error visible y recreación garantizada cuando el host reaparece.

### 2.2 Colisión del cargador global (P0-03)

- `apiLoadedRef` es **por instancia del hook** (`useVideoProgress.ts:109`), no module-level.
- Cada instancia inyecta su propio `<script>` (`useVideoProgress.ts:142-145`) y asigna `window.onYouTubeIframeAPIReady` (`useVideoProgress.ts:265`). Si hay dos instancias (por ejemplo, doble montaje de React en desarrollo o dos reproductores), la segunda pisa el callback de la primera.
- El cleanup anula el callback global y resetea el flag (`useVideoProgress.ts:147-150,289-290`). Si el script todavía estaba cargando, la API queda sin callback y el `fallbackInterval` ya fue cancelado: el reproductor no se inicializa.
- Al remontar, se inyecta el script de nuevo (`apiLoadedRef` volvió a `false`), generando scripts duplicados y una carrera entre la carga vieja y la nueva.

### 2.3 Estado de “listo” prematuro (P1-01)

`onReadyFiredRef.current = true` se asigna **antes** de `new window.YT.Player(...)` (`useVideoProgress.ts:202`). Si la creación o el `onReady` fallan (bloqueo de red, política de cookies, error de YouTube), no hay camino de recuperación: la guarda de `useVideoProgress.ts:155` impide volver a intentar y no existe un estado `playerError` que la UI pueda mostrar con un botón de reintento.

### 2.4 Progreso que nunca se guarda (P0-02)

El frontend llama:

```ts
supabase.rpc('acad_update_lesson_progress', {
  p_student_id: studentId,
  p_lesson_id: lessonId,
  p_current_time: Math.floor(currentTime),
  p_duration: Math.floor(duration),
})
```
(`progress.ts:11-16`)

La función real en Supabase Central es:

```sql
acad_update_lesson_progress(
  p_lesson_id uuid,
  p_seconds_watched integer DEFAULT 0,
  p_last_position integer DEFAULT 0,
  p_completed boolean DEFAULT false
)
```

No existe `p_student_id`, `p_current_time` ni `p_duration`. PostgREST no encuentra la función con esos nombres y devuelve error; `sendHeartbeat` lo captura y solo hace `console.error('Heartbeat error:', err)` (`useVideoProgress.ts:125-127`). Consecuencias:

- `acad_progress` no recibe posiciones nuevas.
- `completed` nunca se marca desde el reproductor.
- El porcentaje del curso y los certificados quedan desactualizados.
- El usuario ve el video “funcionando” pero la app no registra nada.

Además, el servicio acepta `studentId` desde el cliente (`progress.ts:10`) aunque la función correcta usa `auth.uid()`; es un parámetro innecesario que invita a confiar en un dato del cliente.

### 2.5 Corazón del progreso (P1-02)

- `lastHeartbeatRef` se inicializa en `0` (`useVideoProgress.ts:108`) y **nunca se reinicia al cambiar `lessonId`**.
- La guarda `if (timeInt <= lastHeartbeatRef.current && !forceComplete) return` (`useVideoProgress.ts:120-121`) impide enviar posiciones menores que el último latido de la lección anterior. Si la lección nueva dura menos que el punto alcanzado en la anterior, no se envía nada.
- El cleanup solo limpia intervalos (`useVideoProgress.ts:346-351`); no hace flush de la última posición al pausar, desmontar o cerrar la pestaña.

---

## 3. Rutas, shells y V2

### 3.1 Dos entradas, dos routers

| Entrada | Uso | Router | Rutas destacadas |
|---|---|---|---|
| `AcademyAppPage.jsx` | **Producción dentro del Hub** (`AppRouter.jsx:43`) | propio | `cursos`, `panel`, `explorar`, `rutas`, `leccion`, `leccion-v2` (`AcademyAppPage.jsx:122-195`) |
| `src/App.tsx` | Modo standalone (`src/main.tsx`) | propio | `cursos`, `panel`, `leccion-v2`; **no** incluye `explorar` ni `rutas` (`src/App.tsx:145-231`) |

Consecuencias:

- El error TS2657 de `App.tsx:147` no afecta al Hub en ejecución, pero **rompe la validación del repo** y oculta el resto de errores.
- Las rutas y el shell ya divergieron: un arreglo aplicado en un router no llega al otro.
- `AuthProvider` y `ErrorBoundary` están duplicados en ambos archivos.
- `src/App.tsx` usa alias `@/`, mientras `AcademyAppPage.jsx` usa rutas relativas; mantener ambos es una fuente permanente de desincronización.

**Dirección estructural:** extraer un único `<AcademyRoutes />` (y un único shell de providers) que consuman ambas entradas. No se elimina el modo standalone: el estándar del Hub exige conservarlo (§3 del plan de referencia, “Modo independiente intacto”).

### 3.2 Ruta V2 huérfana y contradictoria

- `App.tsx:178` y `AcademyAppPage.jsx:154` registran `cursos/:slug/leccion-v2/:lessonId`.
- **Ningún enlace de la app apunta a `leccion-v2`**: `CourseHub.tsx:198,361`, `StudentLayout.tsx:163`, `Lesson.tsx:283` y `LessonV2.tsx:444,783,797` construyen rutas `/leccion/` (V1). Solo se llega a V2 escribiendo la URL a mano.
- `LessonV2.tsx:239` vuelve a pedir el curso completo y el progreso en cada cambio de lección.
- `LessonV2.tsx:334-341` hace un `return` temprano que desmonta **toda la página** al abrir una vista previa.
- `LessonV2.tsx:484-496` renderiza `isQuiz ? <QuizPlayer/> : <section>…</section>`; en una lección tipo quiz el reproductor se desmonta, contradiciendo el comentario “Contenedor siempre montado” de la línea 495.
- `LessonV2.tsx:344` usa `currentLesson.type` y las líneas 773/775/853 usan `description`, pero `FlatLesson`/`Lesson` no declaran esos campos y la consulta `getCourseBySlug` tampoco los selecciona. **Son errores de tipo reales** (ver §7) y evidencia de que V2 está a medio terminar.

**Decisión requerida:** eliminar V2 (recomendado: es código muerto y una segunda ruta no enlazada) o completarla con el reproductor canónico, tipos y datos reales. Mantenerla como está no es una opción estructural.

---

## 4. Cadena de datos y latencia por pantalla

### 4.1 Consultas actuales (sin contar el video)

| Pantalla | Consultas y orden | Problema |
|---|---|---|
| Entrada a lección (`Lesson.tsx`) | `getCourseBySlug` (1) → `resolveUserCourseAccess` (1 inscripción + 1 suscripción, en serie) → recursos al abrir pestaña (1 + signed URLs) | Curso completo por cada lección; acceso en serie; sin cancelación de respuestas viejas |
| `CourseHub` | `getCourseBySlug` (1) + `getCourseProgress` (2 en serie) y `getStudentResources` (1 + signed URLs) en paralelo | Trae todos los recursos del estudiante y filtra en memoria (`CourseHub.tsx:66`) |
| `Panel` | `getEnrollments` (1) → luego `getCoursesProgressBatch` (2 en paralelo) + `getCertificates` (1); además `getCourses` (1, puede venir de caché) | Cascada: progreso y certificados esperan a inscripciones (`Panel.tsx:141-151`) |
| `Certificates` | `getCertificates` + `getEnrollments` + `getCourses` (3 en paralelo) → `getCoursesProgressBatch` (2 en paralelo) | Catálogo completo innecesario (los certificados ya embeben curso) y segunda etapa secuencial (`Certificates.tsx:136-148`) |
| `StudentLayout` | `getEnrollments` (1) + `getCoursesProgressBatch` (2 en paralelo) en **cada** ruta hija | Se repite en `Panel`, `Certificates`, etc.; no hay proveedor compartido |
| `Resources` | `getStudentResources` (1 + signed URLs) | Correcto para la vista global, pero reutiliza la consulta pesada para `CourseHub` |

### 4.2 `useData` no deduplica ni cancela

`useData.ts:20-44` ejecuta el `fetcher` cada vez que cambia la identidad de `execute`; no comparte promesas en vuelo, no aplica TTL y no cancela la respuesta anterior. Si dos componentes piden lo mismo (por ejemplo, inscripciones en layout y página), se hacen dos peticiones. Si el usuario navega rápido, una respuesta vieja puede sobrescribir a la nueva.

`Lesson.tsx:133-170` no tiene bandera `active` ni `AbortController`: dos clics rápidos en el temario pueden dejar visible la lección equivocada. `LessonV2.tsx:229-238` sí usa `active`, pero V2 está huérfana.

### 4.3 Caché existente que Academy no usa

`src/router/sessionCache.js` ya resuelve el problema para la sesión y el acceso del Hub:

- TTL de 15 s (`sessionCache.js:13`).
- `getSesionCompartida()` comparte la promesa en vuelo (`sessionCache.js:17-35`).
- `consultaCacheada(key, loader, ttl)` comparte promesas y cachea resultados (`sessionCache.js:41-57`).

`AuthContext.tsx:6-10,35` ya lo usa para la sesión, pero **los servicios de Academy lo ignoran**. No se propone cachear el progreso (cambia con cada latido), pero sí catálogo, outline de curso e inscripciones, con invalidación explícita tras mutaciones.

### 4.4 El curso completo por lección (P1-04)

`getCourseBySlug` (`courses.ts:170-192`) selecciona:

```
curso + instructor + módulos + lecciones (content, video_url, transcript, transcript_status) + recursos
```

`Lesson.tsx:136` la vuelve a ejecutar en cada cambio de `lessonId` (dependencias en `Lesson.tsx:170`). Hoy el contenido es pequeño (55 lecciones, ~5.5 KB de `content` y ~58 bytes de `transcript` en total), por lo que no es el cuello de botella actual; **pero el diseño escala mal**: cuando se carguen transcripciones y contenidos reales, cada clic del temario descargará todo el curso. La solución estructural es separar:

- `getCourseOutlineBySlug(slug)`: módulos + metadatos de lecciones (id, título, duración, orden, estado, preview). Cacheable por slug.
- `getLessonDetail(lessonId)`: contenido, video, transcripción y recursos de **la lección actual**.

### 4.5 Acceso en serie (P1-06)

`resolveUserCourseAccess` (`enrollments.ts:55-92`) comprueba inscripción y luego suscripción, aunque son independientes. Si la inscripción no existe, se paga igualmente el tiempo de red de la suscripción. Debe resolverse con `Promise.all` (o un único RPC que devuelva el tipo de acceso) y con la misma semántica de “gratis → inscripción → suscripción”.

---

## 5. Supabase Central (verificación de solo lectura)

> Las consultas se hicieron contra el proyecto Central que usa `src/lib/supabase.ts` (cliente unificado sobre `14-blog`). No se ejecutó DDL ni se modificaron datos.

### 5.1 Contrato del RPC de progreso

Función existente:

```
public.acad_update_lesson_progress(
  p_lesson_id uuid,
  p_seconds_watched integer DEFAULT 0,
  p_last_position integer DEFAULT 0,
  p_completed boolean DEFAULT false
)
```

- `SECURITY DEFINER`, `search_path=public`, usa `auth.uid()` (correcto en el servidor).
- **No coincide** con la llamada del frontend (`p_student_id`, `p_current_time`, `p_duration`).
- `supabase/migrations/00007_update_progress_function.sql` define otra función (`public.update_lesson_progress`, tabla `public.progress`) que **no es la que existe en Central**; la carpeta de migraciones no refleja el estado real. Es deuda documental y de esquema.

### 5.2 Seguridad de `check_user_course_access`

```
public.check_user_course_access(p_user_id uuid, p_course_id uuid)
SECURITY DEFINER, sin search_path fijo
```

- `anon` tiene `EXECUTE` (`has_function_privilege('anon', …) = true`).
- `authenticated` también.
- El cuerpo consulta `subscriptions` usando `p_user_id` **sin verificar que `auth.uid() = p_user_id`**.
- Con la anon key pública, cualquiera puede invocar el RPC pasando un UUID de usuario y obtener un booleano sobre su suscripción/acceso. No expone datos masivos, pero es una fuga de autorización y un patrón que no debe sobrevivir al saneamiento.
- `commerceBridge.ts:119-130` lo invoca con `fetch` directo y la anon key, sin el JWT del usuario, lo que confirma el uso indebido.

**Corrección estructural:** `REVOKE EXECUTE … FROM PUBLIC, anon`, `SET search_path = public, pg_temp`, validar `auth.uid() IS NOT NULL AND p_user_id = auth.uid()` (o rol de plataforma), y llamarlo desde el cliente compartido para que viaje el JWT.

### 5.3 RLS, índices y volumen

- Las 18 tablas `acad_*` tienen **RLS habilitado** y entre 1 y 3 políticas cada una. Bien.
- Índices relevantes:
  - `acad_progress(student_id, lesson_id)` único + índices por `student_id` y `lesson_id`. Correcto.
  - `acad_enrollments(student_id, course_id)` único + índices por `student_id` y `course_id`. Correcto.
  - `acad_certificates(student_id, course_id)` único. Correcto.
  - **`acad_resources` solo tiene la PK.** `getStudentResources` filtra por `course_id` (`resources.ts:41`), `getLessonResources` por `lesson_id` (`resources.ts:58`) y `getCourseResources` por `course_id` (`resources.ts:272`): hoy son sequential scans. Con 10 filas no duele; con miles, sí.
  - `acad_lessons` solo tiene índice por `module_id`; las consultas filtran además por `status` y ordenan por `sort_order` (`lessons.ts:19-25,57-65`). Un compuesto `(module_id, status, sort_order)` es la forma correcta.
- Volumen actual: 16 cursos, 28 módulos, 55 lecciones, 10 recursos, 15 inscripciones, 6 progresos, 2 certificados. **El volumen actual no explica la lentitud**: el problema es el ciclo de vida del video, el contrato RPC roto y las consultas repetidas. Los índices son una corrección de escala, no la causa del síntoma.

---

## 6. Cumplimiento del estándar del Hub

Referencia: `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md`.

| Regla | Estado | Evidencia |
|---|---|---|
| §3.3 CSS scoped, sin selectores globales | **Cumple** | `academy.css` usa `.academy-app-root`; 0 selectores `body/html/*` y 0 `!important` en `src` |
| §5.2 una sola resolución de sesión | **Parcial** | `AuthContext` usa `getSesionCompartida`; los servicios de datos no comparten sesión/caché |
| §5.2 consultas independientes con `Promise.all` / in-flight | **No cumple** | `enrollments.ts:70-89`, `lessons.ts:56-78`, `Panel.tsx:141-151`, `Certificates.tsx:144-148` |
| §5.2 `localStorage` nunca como verdad de negocio | **No cumple** | notas (`LessonV2.tsx:256,298`), rutas guardadas (`LearningPaths.tsx:59,172`), carrito (`commerceBridge.ts:86,99`) |
| §7 documentación `docs/N-Nombre/1-2-3` | **Parcial** | Esta auditoría crea la carpeta 3; la deuda de la carpeta 2 sigue abierta |
| §8 barrido de secretos/config | **No cumple** | `commerceBridge.ts:36-37,116-117` hardcodea URL y anon key de respaldo; `.env` no está trackeado (correcto) |
| §3.2 tipografía por tokens | **Parcial** | 152 usos de `text-[...]` arbitrarios; la escala no está centralizada |
| §3.6 alerta proactiva | **Cumple** | Este diagnóstico reporta desviaciones, no las maquilla |

Otros hallazgos de cumplimiento:

- **`<iframe>` prohibido en la práctica:** `ResourcePreview.tsx:31-36` y `Certificates.tsx:824-828`. El `<object>` externo ya es suficiente para PDF; para el resto debe haber descarga o apertura en pestaña nueva.
- **`mask-image-left` inexistente:** `Resources.tsx:364` aplica una clase que no está definida en ningún CSS del repo; el borde derecho de la imagen queda duro. Debe definirse bajo `.academy-app-root` o eliminarse.
- **`any`:** 4 usos en `Lesson.tsx:753-754` y `CourseDetail.tsx:210-211` (`(lesson as any).is_preview`, `(module as any).is_preview`). La corrección es tipar esos campos en `Lesson`/`Module` y seleccionarlos en la consulta, no castear.
- **Certificados:** la verificación pública no existe; hoy `Certificates.tsx:181-192` busca dentro de los certificados del usuario autenticado. Es deuda ya documentada en la carpeta 2.

---

## 7. Línea base de validación

### 7.1 Estado actual

```
$ npm run typecheck
src/App.tsx(147,5): error TS2657: JSX expressions must have one parent element.
```

`App.tsx:145-148` devuelve dos raíces hermanas (`<ScrollToTop />` y `<AuthProvider>`), lo que además de romper el tipo, rompe el render standalone.

### 7.2 Errores ocultos detrás del TS2657

Al excluir temporalmente `src/App.tsx` y `src/main.tsx` del programa (sin tocar producción), `tsc` reporta 14 errores reales:

| Archivo:línea | Error |
|---|---|
| `src/contexts/AuthContext.tsx:5,10` | TS7016: `.js` sin declaración (`config/auth`, `router/sessionCache`) |
| `src/contexts/AuthContext.tsx:36,49` | TS7031/TS7006: parámetros implícitamente `any` |
| `src/hooks/useAuthGuard.ts:2` | TS7016: `config/auth` sin declaración |
| `src/layouts/AdminLayout.tsx:11` | TS7016: `config/auth` sin declaración |
| `src/pages/public/Login.tsx:7` | TS7016: `config/auth` sin declaración |
| `src/pages/public/Login.tsx:32` | TS2322: `guard.target` puede ser `undefined` |
| `src/pages/public/Register.tsx:32` | TS2322: `guard.target` puede ser `undefined` |
| `src/pages/student/LessonV2.tsx:344` | TS2339: `type` no existe en `FlatLesson` |
| `src/pages/student/LessonV2.tsx:773,775,853` | TS2339: `description` no existe en `FlatLesson` |
| `src/pages/student/Resources.tsx:556` | TS2345: `group.course.slug` puede ser `null/undefined` |

**Implicación:** el plan no puede declarar “typecheck en verde” con un solo arreglo. Hay que resolver el TS2657, las declaraciones de módulos `.js`, los guards de `Login/Register`, el `slug` de `Resources` y decidir el destino de `LessonV2`.

---

## 8. Escenarios de reproducción (para validar después)

1. **Spinner infinito en V2 (con sesión):** abrir una lección en `leccion-v2` con un usuario autenticado. El fetch del curso termina antes que `getCourseProgress`; React renderiza con `loading=true` y `currentLesson` ya definido, el efecto del hook corre sin contenedor y no vuelve a correr cuando el `<div>` se monta. En V1 el mismo flujo no falla porque no hay `await` antes de `setLoading(false)`.
2. **Player muerto tras vista previa:** en V2, abrir un recurso y cerrarlo. El early return de `previewResource` desmonta el reproductor sin cleanup; al volver, el `<div>` es nuevo pero el efecto no se ejecuta.
3. **Progreso perdido:** reproducir 30 s → pausar → recargar. `acad_progress` no cambió porque el RPC falla por parámetros.
4. **Curso recargado:** abrir la pestaña Network y cambiar de lección 3 veces. Se repite `getCourseBySlug` con el árbol completo en cada cambio.
5. **Inscripciones repetidas:** navegar `Panel → Certificados → Panel` con el layout montado. Se repite `getEnrollments` en cada pantalla en lugar de compartirla.
6. **Quiz que mata el player:** en V2, una lección con `type === 'quiz'` desmonta el `<section>` del reproductor (`LessonV2.tsx:484-496`) sin cambiar las dependencias del hook.
7. **Bloqueo de YouTube:** con la API bloqueada o un video sin embedding permitido, el spinner queda para siempre porque no hay estado de error ni reintento visible.
8. **Certificado sin verificación pública:** cerrar sesión y abrir un enlace de verificación. No existe ruta; la verificación solo funciona dentro de la sesión del dueño.

---

## 9. Cobertura auditada

- Shell/entradas: `AcademyAppPage.jsx`, `src/App.tsx`, `src/main.tsx`, `AppRouter.jsx` (punto de montaje).
- Video: `useVideoProgress.ts`, `Lesson.tsx`, `LessonV2.tsx`, `LessonLayout.tsx`, `LessonPreview.tsx`.
- Layouts/contextos: `StudentLayout.tsx`, `CourseSidebarContext`, `AuthContext.tsx`.
- Pantallas: `Panel.tsx`, `MyCourses.tsx`, `ExploreCourses.tsx`, `LearningPaths.tsx`, `CourseHub.tsx`, `Certificates.tsx`, `Resources.tsx`, `ResourcePreview.tsx`, `CourseDetail.tsx`, `Login.tsx`, `Register.tsx`.
- Servicios: `courses.ts`, `lessons.ts`, `enrollments.ts`, `progress.ts`, `resources.ts`, `certificates.ts`, `video.ts`, `commerceBridge.ts`, `index.ts`, `supabase.ts`, `useData.ts`, `sessionCache.js`.
- Base de datos Central: funciones `acad_update_lesson_progress` y `check_user_course_access`, RLS, índices y conteos de tablas `acad_*`.
- Documentación: `AGENTS.md` raíz, `docs/13` (1/2/3), `docs/15`, `docs/16`, `3-academy/docs/0-INDICE-Y-BITACORA.md`, docs 1 y 2 de Academy.

### Límites de este diagnóstico

- No se ejecutó `npm run build` (prohibido por el encargo).
- Se verificó empíricamente en Chrome headless el ciclo `new YT.Player(div)` → `onReady` → `destroy()` → recreación sobre el mismo `<div>`: YouTube reemplaza el nodo y `destroy()` lo restaura. La prueba se ejecutó sobre la API real (`www-widgetapi.js`, versión servida el 2026-12-07), no sobre el código de la app.
- La cadena de §2.1.1 se dedujo del orden de efectos y del `await` de `getCourseProgress`; no se instrumentó React DevTools ni se capturó red en la app autenticada.
- No se hizo profiling de red en navegador ni captura de Core Web Vitals; las conclusiones de latencia son estructurales, no medidas en producción.
- Las consultas a Supabase fueron de solo lectura; no se aplicaron migraciones.
- El volumen de datos actual es pequeño; las conclusiones de índices son de escala, no la causa del síntoma actual.
