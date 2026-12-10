# 2. Plan de acción — Corrección estructural de video, datos y reglas del Hub

**App:** Qaway Academy (`src/pages/5-qaway-hub/3-academy/`)  
**Fecha:** 2026-12-07  
**Rama de referencia:** `main-web` · **Commit:** `ccbf295a`  
**Base:** `docs/3-Auditoria_rendimiento_video_y_reglas/1-Diagnostico.md`  
**Estado:** plan pendiente de aprobación. **No se ha modificado código de producción.**

---

## 0. Principios de ejecución

1. **Cero parches.** Prohibido resolver el spinner con timeouts más largos, `setInterval` adicionales, reintentos ciegos, `try/catch` que oculten el fallo, `any`, `@ts-ignore`, `@ts-nocheck`, `!important`, `iframe` de respaldo o CSS de emergencia.
2. **Causa raíz primero.** El orden no es negociable: primero se estabiliza la línea base, luego el ciclo de vida del reproductor y el contrato del RPC, después la capa de datos y al final el saneamiento del Hub.
3. **Un solo camino canónico.** Un reproductor, un contrato de progreso, un router de Academy y una fuente de verdad por dato. Nada de “V1 y V2” conviviendo sin enlaces.
4. **La UI no miente.** Si el reproductor no puede inicializarse, se muestra un error explícito con acción de reintento; nunca un spinner eterno. Si el progreso no se guarda, se informa; no se silencia.
5. **Validación permitida:** `npm run typecheck` dentro de `3-academy`. **No se ejecuta `npm run build`.**
6. **Migraciones:** todo cambio de base nace como borrador en `docs/`, se valida y solo entonces pasa a `supabase/migrations/` con marca `[EJECUTADO Y VALIDADO]`.

---

## 1. Orden de fases y dependencias

```text
Fase 0  Línea base verificable (typecheck + contrato de tipos)
   │
   ├──► Fase 1  Reproductor canónico + progreso (P0)
   │        │
   │        └──► Fase 2  Capa de datos y consultas (P1/P2)
   │                 │
   │                 └──► Fase 3  Reglas del Hub, seguridad y limpieza (P3)
   │                          │
   │                          └──► Fase 4  Documentación y validación final
```

No se empieza la Fase 1 con la línea base rota: el TS2657 y los 14 errores ocultos impiden saber si un cambio nuevo introduce regresiones.

---

## Fase 0 — Restaurar una línea base verificable

### 0.1 Corregir el TS2657 de `src/App.tsx`

- **Archivo:** `src/App.tsx:145-148`.
- **Problema:** el `return` tiene dos raíces hermanas (`<ScrollToTop />` y `<AuthProvider>`).
- **Solución estructural:** envolver ambas en un único fragmento o en un contenedor con sentido semántico. No se cambia el comportamiento: `ScrollToTop` sigue fuera del provider porque no consume su contexto; el fragmento es la corrección mínima correcta.
- **Criterio:** `tsc` deja de reportar TS2657.

### 0.2 Resolver los 14 errores que el TS2657 oculta

| Archivo | Corrección estructural |
|---|---|
| `src/contexts/AuthContext.tsx:5,10`; `src/hooks/useAuthGuard.ts:2`; `src/layouts/AdminLayout.tsx:11`; `src/pages/public/Login.tsx:7` | Declarar los módulos `.js` compartidos (`config/auth`, `router/sessionCache`) con firmas reales en un `.d.ts` de la app, o exponer adaptadores tipados en `src/lib/` que envuelvan esos módulos. Prohibido `any`. |
| `AuthContext.tsx:36,49` | Tipar la sesión y el error con los tipos de `@supabase/supabase-js`. |
| `Login.tsx:32`; `Register.tsx:32` | Estrechar `guard.target` antes de `<Navigate>`: el guard debe devolver `target` obligatorio cuando `guard === 'redirect'` (unión discriminada), no un opcional. |
| `LessonV2.tsx:344,773,775,853` | Decidir V2 (ver §1.4). Si se elimina, desaparecen; si se conserva, agregar `type` y `description` al tipo `Lesson` **y** a la consulta de `getCourseBySlug`, sin casteos. |
| `Resources.tsx:556` | `group.course.slug` puede ser nulo: el tipo de grupo debe exigir `slug: string`, o la UI debe omitir el enlace cuando no exista. No usar `!`. |

### 0.3 Unificar el shell sin romper el modo standalone

- **Archivos:** `AcademyAppPage.jsx:122-195` y `src/App.tsx:145-231`.
- **Problema:** dos routers, dos `AuthProvider`, dos `ErrorBoundary`, rutas divergentes (`explorar`/`rutas` solo en el Hub).
- **Solución estructural:** extraer `src/AcademyRoutes.tsx` (árbol de rutas único) y `src/AcademyProviders.tsx` (Auth + ErrorBoundary + providers de datos). `AcademyAppPage.jsx` y `src/App.tsx` pasan a ser entradas delgadas que solo montan ese árbol. El modo standalone se conserva (regla del Hub), pero deja de duplicar rutas.
- **Criterio:** una sola definición de rutas; agregar una ruta nueva no requiere tocar dos archivos.

### 0.4 Decisión sobre `LessonV2` (bloqueante para typecheck)

- **Recomendado: eliminar** `src/pages/student/LessonV2.tsx`, su `lazy()` en ambas entradas y la ruta `leccion-v2`. Añadir un redirect permanente `leccion-v2/:lessonId → leccion/:lessonId` para no romper marcadores existentes. Es código huérfano, sin enlaces, con errores de tipo y con desmontajes que contradicen su propio diseño.
- **Alternativa:** conservarla y completarla con el reproductor canónico, tipos reales (`type`, `description`), datos seleccionados y sin `return` temprano que desmonte la página. Implica más trabajo y mantiene dos rutas de lección.
- **No hacer:** dejarla como está y silenciar los errores.

---

## Fase 1 — Reproductor canónico y progreso (P0)

### 1.1 Rediseñar el ciclo de vida del reproductor

**Problema raíz verificado:** YouTube reemplaza el nodo de React, pero `destroy()` **sí restaura** el `<div>` original (probado en Chrome; ver diagnóstico §2.1). El fallo aparece cuando el efecto corre sin contenedor o no vuelve a correr cuando el contenedor reaparece:

- V2 espera `getCourseProgress` antes de `setLoading(false)` (`LessonV2.tsx:224-232`): React pinta con `loading=true` y `currentLesson` ya definido, el hook corre con `containerRef.current === null` y no se re-ejecuta al montarse el `<div>`.
- Los early returns de `loading`, `previewResource` y quiz (`LessonV2.tsx:311-341,484-496`) desmontan el reproductor mientras el hook sigue montado y sus dependencias no cambian.

Las guardas `useVideoProgress.ts:154` y `:200` abandonan sin error ni reintento. El diseño de abajo elimina la dependencia de esas condiciones accidentales.

**Diseño estructural:**

1. En la página se renderiza un **wrapper estable propiedad de React**, vacío:
   ```tsx
   <div ref={playerWrapperRef} className="h-full w-full" />
   ```
   React nunca renderiza hijos dentro de ese wrapper.
2. El hook crea imperativamente un **host hijo** y lo inserta:
   ```ts
   const host = document.createElement('div')
   host.style.height = '100%'
   host.style.width = '100%'
   wrapper.appendChild(host)
   player = new YT.Player(host, { ... })
   ```
   YouTube reemplaza `host`, no el wrapper. React sigue siendo dueño del wrapper y no intenta reconciliar el `<iframe>`.
3. En el cleanup:
   ```ts
   player?.destroy?.()
   host.remove() // si sigue existiendo
   ```
   Destruir el player y retirar el host es seguro aunque YouTube ya lo haya reemplazado; el wrapper (nodo que React sí conoce) permanece intacto.
4. El efecto se re-ejecuta cuando cambia la lección (`videoId`/`lessonId`) **o cuando aparece un wrapper nuevo** (token de intento ligado al ref). Cada intento crea su propio host y su propio player; no se reutiliza un nodo que YouTube modificó.
5. `playerReady` se pone en `false` al iniciar cada lección y solo pasa a `true` dentro de `onReady`.
6. **El host no depende del árbol de React:** las vistas previas y el quiz se muestran como overlay o rama que **no desmonta el wrapper**.
7. **Sin `await` en la ruta crítica de montaje:** en V2, `setLoading(false)` debe ocurrir en el mismo batch que la lección; `getCourseProgress` se pide en paralelo (ver Fase 2) y no bloquea el montaje del reproductor.

**Resultado esperado:** el player se crea siempre que exista un host, sin importar si la pantalla venía de `loading`, de una vista previa o de un quiz; el `return` silencioso de `useVideoProgress.ts:154/200` desaparece porque el host es estable y el efecto se re-ejecuta cuando aparece.

### 1.2 Cargador único de la API de YouTube

**Problema:** `apiLoadedRef` por instancia, callback global pisado y anulado (`useVideoProgress.ts:109,134-151,265,289-290`).

**Diseño estructural:** módulo `src/lib/youtubeApi.ts`:

- Una sola promesa module-level (`let apiPromise: Promise<void> | null`).
- Un solo `<script>` con `id`/`src` verificados antes de insertar.
- Un solo `window.onYouTubeIframeAPIReady` que resuelve la promesa y notifica a los suscriptores; **nunca se anula al desmontar un componente**.
- `script.onerror` rechaza la promesa y el hook muestra error explícito; no hay timeout artificial.
- Si la API ya está cargada (`window.YT?.Player`), la promesa resuelve de inmediato.
- El hook consume `loadYouTubeApi()`, no manipula el DOM global.

**Resultado esperado:** varias instancias o el doble montaje de React no duplican scripts ni dejan la API sin callback.

### 1.3 Estado de error y reintento visible

**Problema:** `onReadyFiredRef.current = true` antes de crear (`useVideoProgress.ts:202`) y ningún estado de fallo; el usuario solo ve un spinner.

**Diseño estructural:**

- Eliminar `onReadyFiredRef`. La protección contra dobles inicializaciones se hace con un **token de intento** (`initTokenRef`) y la bandera `cancelled` del efecto, no con un booleano global que bloquea para siempre.
- Añadir al contrato del hook:
  ```ts
  playerError: string | null
  retryPlayer: () => void
  ```
- `onError` de YouTube y el rechazo de `loadYouTubeApi()` alimentan `playerError`.
- La UI reemplaza el spinner eterno por un bloque con mensaje y botón **Reintentar**; el reintento incrementa el token y vuelve a crear el host.
- No se usa `setTimeout` para “esperar a que aparezca” el player.

### 1.4 Corregir el contrato del progreso (P0-02)

**Archivos:** `src/lib/services/progress.ts:10-16`, `src/hooks/useVideoProgress.ts:115-130`.

**Contrato real de Supabase Central:**

```
acad_update_lesson_progress(
  p_lesson_id uuid,
  p_seconds_watched integer,
  p_last_position integer,
  p_completed boolean
)
```

**Corrección estructural:**

```ts
export async function updateProgress(
  lessonId: string,
  currentTime: number,
  duration: number,
) {
  return supabase.rpc('acad_update_lesson_progress', {
    p_lesson_id: lessonId,
    p_seconds_watched: Math.floor(currentTime),
    p_last_position: Math.floor(currentTime),
    p_completed: isLocallyComplete(currentTime, duration),
  })
}
```

- Se elimina `studentId` del servicio: el servidor usa `auth.uid()`. El cliente no debe enviar identidad.
- Se elimina `p_current_time`/`p_duration`, que no existen.
- El llamador (`useVideoProgress.ts:123`) deja de pasar `user.id`.

**Resultado esperado:** cada latido actualiza `acad_progress`, el 95 % marca `completed` y el progreso sobrevive a la recarga.

> **Migración/documentación:** `supabase/migrations/00007_update_progress_function.sql` describe una función y una tabla que no son las de Central. En Fase 2/4 se reconcilia la carpeta de migraciones con el esquema real; no se “arregla” el frontend para que coincida con una migración obsoleta.

### 1.5 Corazón del progreso: reset, flush y errores visibles

**Archivos:** `useVideoProgress.ts:108,120-121,285-301,346-351`.

**Diseño estructural:**

1. **Reset por lección:** efecto `useEffect(() => { lastHeartbeatRef.current = 0 }, [lessonId])`. La nueva lección no hereda el último segundo de la anterior.
2. **Última posición viva:** refs `lastKnownTimeRef` y `lastKnownDurationRef` actualizadas en el intervalo de 500 ms (`useVideoProgress.ts:307-319`).
3. **Flush determinista:**
   - al pausar (`PAUSED`) y al terminar (`ENDED`), ya existe; se conserva;
   - al ocultar la pestaña (`visibilitychange === 'hidden'`);
   - al desmontar el componente (cleanup del efecto de heartbeat);
   - al cambiar de lección, antes de destruir el player.
4. **Semántica del servidor:** la función usa `GREATEST`, así que reenviar la misma posición es inocuo; el flush no necesita saltarse la validación.
5. **Errores visibles:** `progressError` en el estado del hook; la UI muestra un aviso discreto “No se pudo guardar tu progreso” con reintento. No se deja solo `console.error`.
6. **No bloquear el video:** un fallo de progreso no pausa ni desmonta el reproductor.

### 1.6 Un solo reproductor canónico

- Extraer la UI del reproductor (controles, barra, volumen, velocidad, calidad, mini player, fullscreen) a `src/components/student/VideoPlayer.tsx`, compartido por la lección de estudiante y la lección pública.
- `Lesson.tsx` deja de duplicar ~200 líneas de controles; V2 (si sobrevive) consume el mismo componente.
- La lógica de YouTube vive solo en `useVideoProgress` + `youtubeApi`; ninguna página toca `window.YT` directamente.
- **Criterio:** un solo lugar donde se crea/destruye el player y un solo lugar donde se calculan los controles.

### 1.7 Criterios de aceptación de la Fase 1

- Entrar a lección A → clic en lección B → clic en C: el reproductor se inicializa en cada una; no aparece “Cargando reproductor...” permanente.
- Abrir `leccion-v2` con sesión iniciada: el spinner desaparece cuando el curso y el `<div>` están listos; no hay que recargar.
- Abrir un recurso y cerrarlo: el reproductor sigue vivo (o se recrea) sin spinner ni área negra.
- Pasar por una lección de tipo quiz y volver a una de video: el reproductor se crea de nuevo.
- Si se bloquea la carga de YouTube, aparece error explícito con botón Reintentar (no spinner infinito).
- Reproducir 30 s, pausar, recargar: `acad_progress.seconds_watched` refleja la posición; al 95 % `completed = true`.
- Cambiar de lección y volver: el progreso de la nueva lección se envía aunque su duración sea menor que la anterior.
- Desmontar la página durante la reproducción: se hace flush de la última posición.
- `grep` no encuentra `window.onYouTubeIframeAPIReady = null` ni `onReadyFiredRef` como guarda de bloqueo.

---

## Fase 2 — Capa de datos, caché y consultas (P1/P2)

### 2.1 Adaptador de consultas con in-flight + TTL

**Problema:** `useData.ts:20-44` no deduplica ni cancela; cada pantalla repite consultas.

**Diseño estructural:** `src/lib/services/queryCache.ts` (o reutilizar `consultaCacheada` de `src/router/sessionCache.js`):

- `getQuery(key, loader, ttl)` comparte la promesa en vuelo y cachea el resultado.
- `invalidateQuery(prefix)` para mutaciones (inscripción, progreso, certificado, curso).
- Claves con identidad: `enrollments:${userId}`, `course-outline:${slug}`, `certificates:${userId}`, `catalog:published`.
- **No** se cachea el progreso que se está escribiendo ni la posición del video; sí el resumen de progreso con TTL corto e invalidación tras un flush.
- `useData` gana un `key` opcional y un `AbortSignal`; las respuestas obsoletas se descartan por `requestId`/`signal`.

### 2.2 Separar “outline” de “detalle de lección”

**Problema:** `getCourseBySlug` (`courses.ts:170-192`) trae todo el árbol y `Lesson.tsx:136` lo repite en cada lección.

**Diseño estructural:**

- `getCourseOutlineBySlug(slug)`:
  - curso + instructor + módulos (`id,title,sort_order`) + lecciones (`id,title,duration,sort_order,status,is_preview`).
  - Sin `content`, `video_url`, `transcript`, `transcript_status` ni recursos.
  - Cacheable por `slug` (TTL corto + invalidación al editar el curso).
- `getLessonDetail(lessonId)`:
  - lección actual con `content`, `video_url`, `transcript`, `transcript_status` y `resources`.
  - Se pide solo al cambiar de lección.
- `CourseDetail` (página pública de venta) puede seguir usando el árbol completo si lo necesita, pero con su propia clave de caché y sin compartir la consulta pesada con la reproducción.
- `Lesson.tsx` carga el outline una vez por curso y el detalle por lección; al cambiar de lección **no** vuelve a pedir módulos ni el catálogo de lecciones.

**Criterio:** en Network, cambiar de lección produce una petición de detalle (y recursos si aplica), no el curso completo.

### 2.3 Inscripciones compartidas

**Problema:** `StudentLayout.tsx:50-58` consulta inscripciones; `Panel.tsx:125-128` y `Certificates.tsx:138` las vuelven a pedir.

**Diseño estructural:**

- `src/contexts/StudentDataContext.tsx` montado en `StudentLayout`:
  - `enrollments`, `enrollmentsLoading`, `refetchEnrollments`.
  - `progressMap` del resumen del estudiante.
  - `refreshAfterProgress()` para invalidar el resumen cuando el reproductor hace flush.
- `Panel`, `Certificates`, `MyCourses` y `Resources` consumen el contexto; no llaman `getEnrollments` por su cuenta.
- El layout deja de tener la rama muerta `showEnrollments = false` (`StudentLayout.tsx:48-53`): se elimina el `useData` que nunca consulta.
- Invalidación: tras `enrollStudent`/cancelación, `refetchEnrollments()` y `invalidateQuery('enrollments:*')`.

### 2.4 Resolución de acceso en una sola etapa

**Problema:** `enrollments.ts:70-89` hace inscripción y luego suscripción.

**Opciones estructurales:**

- **Recomendada:** un RPC `acad_resolve_course_access(p_course_id)` que devuelve `access_type` (`free|enrollment|subscription|none`) usando `auth.uid()` en el servidor. Una sola ida y vuelta, una sola fuente de verdad, sin parámetros de identidad del cliente.
- **Alternativa sin DDL:** `Promise.all([getEnrollment(...), checkUserSubscriptionAccess(...)])` cuando el curso no es gratuito, y resolver en memoria. Sigue siendo dos peticiones, pero en paralelo.

Se elimina el `try/catch` que convierte un fallo de red en “sin acceso” sin distinguirlo (`enrollments.ts:76-88`): un error debe propagarse o mapearse a un estado `unknown`, no a `none`.

### 2.5 `getCourseProgress` y el resumen del estudiante

**Problema:** `lessons.ts:56-78` hace dos consultas secuenciales.

**Diseño estructural:**

- `getCourseProgress(studentId, courseId)`:
  - `Promise.all` de (a) lecciones publicadas del curso y (b) progreso del estudiante **unido a lecciones del curso** (una sola consulta con `!inner` sobre `acad_modules.course_id`), sin esperar a los IDs del primer resultado.
  - Agregación en memoria.
- `getCoursesProgressBatch` (`lessons.ts:98-171`) se conserva para varias cursos, pero se alinea con el mismo criterio y se usa desde el contexto.
- El resumen del estudiante (`Panel`, `Certificates`) puede ejecutarse en paralelo con inscripciones y certificados; no depende de que las inscripciones resuelvan primero si la consulta de progreso ya filtra por estudiante y trae el `course_id`.
- **En `LessonV2` el progreso nunca debe bloquear el montaje:** su carga se lanza en paralelo y `setLoading(false)` se ejecuta con la lección, no después del progreso. Este `await` es el disparador directo del spinner de §2.1.1 del diagnóstico.

### 2.6 Recursos por curso

**Problema:** `getStudentResources` trae todos los recursos y `CourseHub.tsx:66` filtra en memoria.

**Diseño estructural:**

- `getCourseStudentResources(studentId, courseId)`:
  - verifica inscripción/acceso (o confía en RLS con una política por curso),
  - filtra `.eq('course_id', courseId)` desde la consulta,
  - resuelve solo los signed URLs de esos recursos.
- `CourseHub` usa esta función.
- `Resources` (vista global) conserva `getStudentResources`, pero selecciona solo columnas necesarias y resuelve URLs en lote (ya lo hace `resolveResourceUrls`).

### 2.7 `Panel` y `Certificates` sin cascada

- **Panel:** iniciar en paralelo `getEnrollments`, `getCertificates` y el resumen de progreso; unir en memoria. Eliminar `getCourses` de `Panel.tsx:220` si el catálogo no se usa realmente en esa vista; si se usa, consumir el catálogo cacheado.
- **Certificates:** `getCertificates` ya embebe el curso; dejar de pedir `getCourses({status:'published'})` (`Certificates.tsx:139`) para “cursos certificables”. Los certificables deben derivarse de las inscripciones activas/completadas, no de todo el catálogo. El progreso se pide en paralelo, no después.
- Ambas pantallas consumen el contexto de inscripciones de §2.3.

### 2.8 Índices y reconciliación de esquema (Supabase Central)

**Estado verificado:** `acad_resources` solo tiene PK; `acad_lessons` solo índice por `module_id`.

**Migración propuesta (borrador, no aplicar todavía):**

```sql
create index if not exists idx_acad_resources_course
  on public.acad_resources (course_id);

create index if not exists idx_acad_resources_lesson
  on public.acad_resources (lesson_id);

create index if not exists idx_acad_lessons_module_status_order
  on public.acad_lessons (module_id, status, sort_order);
```

- Verificar antes si `course_id`/`lesson_id` son nullable y si ya existe un índice equivalente con otro nombre.
- No se elimina ningún índice existente.
- Se documenta el volumen actual (16 cursos / 55 lecciones / 10 recursos) para dejar claro que esto es escala, no la causa del síntoma.

### 2.9 Criterios de aceptación de la Fase 2

- Navegar `Panel → Certificados → Panel` no repite `getEnrollments` dentro del TTL; una sola petición compartida.
- Cambiar de lección no vuelve a descargar módulos, contenido ni transcripciones de todo el curso.
- `CourseHub` no descarga recursos de otros cursos.
- `Panel` y `Certificates` no tienen una segunda etapa secuencial para progreso.
- `Promise.all` o in-flight en toda consulta independiente; ningún `await` encadenado innecesario.
- `npm run typecheck` sigue en verde tras cada bloque.

---

## Fase 3 — Reglas del Hub, seguridad y saneamiento (P3)

### 3.1 Eliminar `iframe`

- `ResourcePreview.tsx:26-37`: dejar `<object>` para PDF y, para el resto, botón **Abrir en nueva pestaña** + **Descargar**. Sin `<iframe>` de respaldo.
- `Certificates.tsx:817-830`: mismo criterio para el PDF del certificado; si el navegador no puede previsualizar, se muestra el enlace de descarga/apertura.
- **Criterio:** `grep -R "<iframe" src` en Academy devuelve 0.

### 3.2 Comercio y configuración sin secretos hardcodeados

- `commerceBridge.ts:36-37,116-117`: eliminar la URL y la anon key de respaldo. La app ya tiene un cliente Supabase unificado (`src/lib/supabase.ts` sobre `14-blog`); usarlo para el RPC y para `products`.
- `commerceBridge.ts:38-43,119-130`: reemplazar `fetch` directo por el cliente compartido, de modo que viaje el JWT del usuario y se respete RLS.
- `COURSE_PRODUCT_MAP` (`commerceBridge.ts:16-23`) duplica precios del catálogo: debe ser una caché derivada del servidor, no una tabla estática con precios que pueden quedar obsoletos. Si se conserva como optimización, se invalida contra el producto real y se documenta como caché, no como fuente de verdad.
- Validación de entorno: si falta una variable requerida, fallar de forma explícita al iniciar; nunca completar con una credencial de producción en el código.
- **Criterio:** `grep` no encuentra `https://*.supabase.co` ni `sb_publishable_` en `src`.

### 3.3 Endurecer `check_user_course_access`

**Hallazgo:** `SECURITY DEFINER`, `EXECUTE` para `anon`, confía en `p_user_id`, sin `search_path`.

**Migración propuesta (borrador):**

```sql
create or replace function public.check_user_course_access(
  p_user_id uuid,
  p_course_id uuid
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  if p_user_id <> auth.uid() and not public.is_platform_admin() then
    return false;
  end if;
  -- …consulta existente de subscriptions…
end;
$$;

revoke all on function public.check_user_course_access(uuid, uuid) from public, anon;
grant execute on function public.check_user_course_access(uuid, uuid) to authenticated;
```

- Ajustar el nombre real del helper de admin (`is_platform_admin` o el que exista) tras verificarlo; no inventar funciones.
- Alternativa más limpia: eliminar `p_user_id` y usar siempre `auth.uid()`.
- **Criterio:** `has_function_privilege('anon', …, 'EXECUTE') = false`; un usuario autenticado no puede consultar el acceso de otro.

### 3.4 `localStorage`: preferencia de UI vs. verdad de negocio

- **Se conserva:** `qaway_volume` (`useVideoProgress.ts:98,214,409`) es una preferencia visual legítima.
- **Se migra o se etiqueta explícitamente como local:**
  - Notas de lección (`LessonV2.tsx:256,298`): si deben sincronizarse, tabla `acad_lesson_notes` con RLS; si son locales, dejar claro en la UI “guardado en este dispositivo” y no presentarlas como progreso.
  - Rutas de aprendizaje guardadas (`LearningPaths.tsx:59,172`): dato de usuario; migrar a tabla o asumir local-only de forma explícita.
  - Carrito (`commerceBridge.ts:86,99`): dejar de tratarlo como fuente de verdad; usar el carrito central o reconciliar contra el servidor al cargar.
- **Criterio:** ningún cálculo de acceso, progreso, certificado o compra depende de `localStorage`.

### 3.5 CSS, tipografía y clase inexistente

- `Resources.tsx:364`: definir `mask-image-left` bajo `.academy-app-root` en `academy.css` o eliminar la clase. No usar `!important`.
- Reducir progresivamente los 152 `text-[...]` arbitrarios hacia tokens de `academy.css` (§3.2 del estándar). No es obligatorio hacerlo todo en esta fase, pero sí dejar de añadir nuevos tamaños ad-hoc y corregir los de las pantallas que se toquen.
- Mantener el aislamiento actual: 0 selectores globales y 0 `!important`.

### 3.6 Certificados: verificación pública (deuda documentada)

- Hoy `Certificates.tsx:181-192` verifica solo dentro de los certificados del usuario autenticado; no sirve para un empleador o tercero.
- **Opción A (recomendada):** ruta pública `verificar-certificado/:code` con un RPC de solo lectura que devuelva nombre del estudiante, curso, fecha y estado, sin exponer correo ni datos internos; rate limit y código no secuencial.
- **Opción B:** declarar la verificación pública fuera de alcance y retirar de la UI cualquier promesa de “verificable” que no se cumpla.
- **Criterio:** la funcionalidad existe de verdad o no se anuncia.

### 3.7 Limpieza de código muerto y deuda temporal

- Eliminar `markLessonComplete` (`lessons.ts:31-45`) si no se usa (hoy no tiene llamadas).
- Eliminar la rama muerta de `showEnrollments` (`StudentLayout.tsx:48-53`).
- Eliminar imports/funciones sin uso (`formatQualityLabel` en `Lesson.tsx:783`, etc.) tras pasar el linter.
- Revisar la deuda de la carpeta 2: filas de prueba en `acad_progress`/`acad_certificates`, copys hardcodeados en `Panel`, inscripciones infladas en admin, rutas de aprendizaje derivadas de categorías. No se borran datos sin autorización; se documenta y se decide.
- **Criterio:** `grep` de funciones muertas = 0; la deuda restante está listada con dueño y fecha.

---

## Fase 4 — Documentación y validación

### 4.1 Documentos

- Crear `3-Cambios_y_validacion.md` al terminar cada fase, con:
  - archivos tocados,
  - causa raíz corregida,
  - evidencia (salida de typecheck, capturas de Network si aplica),
  - deuda que queda.
- Actualizar `docs/0-INDICE-Y-BITACORA.md` (entrada 4) al cerrar.
- Registrar las migraciones SQL con `[EJECUTADO Y VALIDADO]` solo después de aplicarlas.

### 4.2 Comandos permitidos

```bash
cd "src/pages/5-qaway-hub/3-academy"
npm run typecheck
```

- **Prohibido:** `npm run build`.
- Se puede usar `npm run dev` para validación manual si el usuario lo autoriza; no es un build.
- Opcional: `npm run lint` (oxlint) como apoyo, sin sustituir typecheck.

### 4.3 Matriz de validación manual

| Escenario | Resultado esperado |
|---|---|
| A → B → C en el temario | Player listo en cada lección; sin spinner eterno |
| Bloquear `youtube.com` | Error visible + Reintentar; sin spinner eterno |
| Ver 30 s, pausar, recargar | Progreso persistido; `seconds_watched` coherente |
| Llegar al 95 % | `completed = true`; curso/certificado actualizado |
| Cambiar de lección rápido | No se muestra la lección anterior por respuesta tardía |
| `Panel → Certificados → Panel` | Una sola consulta de inscripciones dentro del TTL |
| Abrir recurso PDF | Vista previa sin `<iframe>`; descarga/apertura disponible |
| Abrir recurso no PDF | Abrir en pestaña nueva/descargar; sin iframe |
| Navegar sin sesión a una lección de pago | Acceso denegado correcto, sin “cargando” eterno |
| Verificar certificado en incógnito | Funciona si se implementa §3.6; si no, la UI no lo promete |

---

## 5. Matriz de archivos por fase

| Fase | Archivos principales |
|---|---|
| 0 | `src/App.tsx`, `AcademyAppPage.jsx`, `src/AcademyRoutes.tsx` (nuevo), `src/AcademyProviders.tsx` (nuevo), `src/types/*.d.ts` (nuevo), `Login.tsx`, `Register.tsx`, `Resources.tsx`, decisión `LessonV2.tsx` |
| 1 | `src/hooks/useVideoProgress.ts`, `src/lib/youtubeApi.ts` (nuevo), `src/lib/services/progress.ts`, `src/components/student/VideoPlayer.tsx` (nuevo), `Lesson.tsx`, `LessonPreview.tsx`, `LessonV2.tsx` (si sobrevive) |
| 2 | `src/lib/services/courses.ts`, `lessons.ts`, `enrollments.ts`, `resources.ts`, `certificates.ts`, `queryCache.ts` (nuevo), `src/hooks/useData.ts`, `src/contexts/StudentDataContext.tsx` (nuevo), `StudentLayout.tsx`, `Panel.tsx`, `Certificates.tsx`, `CourseHub.tsx`, `Resources.tsx`, migración de índices |
| 3 | `ResourcePreview.tsx`, `Certificates.tsx`, `commerceBridge.ts`, `LearningPaths.tsx`, `LessonV2.tsx` (notas), `academy.css`, migración de seguridad, ruta pública de verificación (si se aprueba) |
| 4 | `docs/3-Auditoria_rendimiento_video_y_reglas/3-Cambios_y_validacion.md` (nuevo), `docs/0-INDICE-Y-BITACORA.md`, migraciones marcadas |

---

## 6. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Cambiar el RPC rompe el progreso si el frontend se despliega antes/después | Desplegar juntos; la función actual ya existe con la firma correcta, el cambio es solo del cliente. Verificar en staging con una lección real. |
| Migración de seguridad `check_user_course_access` bloquea accesos legítimos | Probar con un usuario con suscripción activa y otro sin ella; mantener la lógica de consulta intacta y solo añadir validación de identidad. |
| Caché de inscripciones/progreso muestra datos viejos | Invalidación explícita tras mutaciones y TTL corto; no cachear la escritura de progreso. |
| Eliminar V2 rompe marcadores | Redirect permanente de `leccion-v2/:lessonId` a `leccion/:lessonId`. |
| YouTube sigue fallando por políticas del navegador | Estado de error visible y reintento; no prometer autoplay. |
| StrictMode duplica efectos en desarrollo | El cargador module-level y el token de intento deben tolerar doble montaje; probar con StrictMode. |
| El flush al desmontar no llega al servidor | Usar `visibilitychange`/`pagehide` además del cleanup; el servidor tolera reenvíos por `GREATEST`. |
| Cambios de tipo masivos introducen regresiones | Fase 0 con typecheck en verde antes de tocar el reproductor; un commit por fase. |

---

## 7. Decisiones que requieren tu confirmación

1. **`LessonV2`:** ¿se elimina (recomendado) o se termina? Si se elimina, se agrega redirect.
2. **Migraciones en Supabase Central:** ¿apruebas la migración de índices y el endurecimiento de `check_user_course_access`? Se presentarán como borrador SQL antes de aplicar.
3. **Acceso:** ¿prefieres el RPC único `acad_resolve_course_access` (una ida y vuelta) o mantener las dos consultas en paralelo sin DDL?
4. **Certificados:** ¿se implementa la verificación pública ahora o se retira la promesa de la UI y se deja para otra etapa?
5. **`localStorage`:** ¿migramos notas/rutas/carrito a tablas o los declaramos explícitamente locales? El carrito es el caso más delicado.
6. **Alcance de la Fase 3:** ¿se corrige toda la tipografía ad-hoc en esta pasada o solo las pantallas que se tocan?

---

## 8. Qué NO se hará

- No se agregan timeouts, `setInterval` de rescate ni reintentos que oculten la causa.
- No se usa `any`, `@ts-ignore`, `@ts-nocheck` ni `!`.
- No se usa `!important`.
- No se usa `<iframe>` como respaldo.
- No se ejecuta `npm run build`.
- No se borran datos de prueba ni se modifican migraciones sin autorización.
- No se toca código de producción antes de que respondas **“aplica”**.
