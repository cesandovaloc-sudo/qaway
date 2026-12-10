# Fase 1 — Ciclo de vida del video en V2

**Fecha:** 2026-12-07
**Alcance:** `src/lib/youtubeApi.ts` (nuevo), `src/lib/services/progressV2.ts` (nuevo), `src/hooks/useVideoProgressV2.ts` (nuevo), `src/pages/student/LessonV2.tsx`.
**Validación:** `npm run typecheck` dentro de `3-academy` — **verde (0 errores)**. No se ejecutó `npm run build`.
**No modificados:** `src/pages/student/Lesson.tsx` (V1), `src/layouts/LessonLayout.tsx`, `src/hooks/useVideoProgress.ts`, `src/lib/services/progress.ts`.

---

## 1. Causa raíz que se corrige

La API de YouTube **reemplaza** el `<div>` que recibe con un `<iframe>`. En V2 coincidían tres fallas:

1. `loading=true` devolvía un spinner temprano y el contenedor del reproductor **no estaba montado** cuando corría el efecto del hook.
2. `await getCourseProgress(...)` mantenía `loading` en `true` y, al resolverse, el contenedor recién aparecía en un render posterior: el efecto del hook ya había retornado y no volvía a ejecutarse (sus dependencias no cambiaban).
3. La vista previa de recursos y la rama de quiz devolvían/reemplazaban el árbol, **desmontando** el reproductor sin cambiar las dependencias del efecto.

V1 no fallaba porque mantiene el contenedor siempre montado (oculto con CSS) y apaga `loading` en el mismo lote en que publica la lección.

## 2. Cargador único de la API — `src/lib/youtubeApi.ts`

- Una sola promesa compartida (`apiPromise`) y un solo `<script id="qaway-youtube-iframe-api">`.
- Resuelve de inmediato si `window.YT.Player` ya existe.
- **Encadena** `window.onYouTubeIframeAPIReady` (guarda y ejecuta el handler previo) en vez de sobrescribirlo.
- `script.onerror` rechaza con un mensaje legible y limpia el script/promesa para permitir reintento.
- Tipos propios (`YTNamespace`, `YTPlayerInstance`) sin re-declarar `Window.YT` para no chocar con el hook V1.

## 3. Progreso real — `src/lib/services/progressV2.ts`

Usa la RPC central verificada:

```text
acad_update_lesson_progress(
  p_lesson_id uuid,
  p_seconds_watched integer,
  p_last_position integer,
  p_completed boolean
) RETURNS acad_progress   -- SECURITY DEFINER, usa auth.uid()
```

- El cliente **nunca** envía `student_id`; lo resuelve la función con `auth.uid()`.
- `p_seconds_watched` = posición máxima alcanzada (el servidor aplica `GREATEST`).
- `p_last_position` = posición actual de reanudación (puede retroceder).
- `p_completed` = umbral local (95%) o fin de video.
- Se tipa el retorno como `LessonProgressRow` para leer `completed` sin `any`.

> La deuda de `updateProgress` en `progress.ts` (parámetros inexistentes) **no se tocó**: V1 sigue igual y V2 ya no la usa.

## 4. Hook V2 — `src/hooks/useVideoProgressV2.ts`

Misma superficie de controles que V1 (`togglePlay`, `seekTo`, `seekBy`, `toggleMute`, `setVolume`, `setPlaybackRate`, `setPlaybackQuality`, `toggleFullscreen`, `playerRef`) más:

- **`playerContainerRef`**: callback ref. El efecto depende del nodo real, así se re-ejecuta cuando el contenedor se monta (soluciona el “effect ran before mount”).
- **Contenedor estable**: al hook se le pasa el wrapper React; el hook crea un **hijo no gestionado** (`document.createElement('div')`) y le entrega *ese* hijo a `new YT.Player(...)`. YouTube reemplaza el hijo, no el wrapper, así React conserva su nodo. `destroy()` restaura el hijo y el hook lo elimina.
- **`playerError` + `retry`**: error visible si la API no carga o YouTube devuelve un código de error (2, 5, 100, 101, 150). `retry` incrementa un token que re-ejecuta el efecto y vuelve a cargar la API.
- **Flush de progreso**:
  - al pausar (`onStateChange = PAUSED`),
  - al ocultar la pestaña (`visibilitychange === 'hidden'`),
  - al desmontar o cambiar de lección (cleanup del efecto),
  - fin de video (`ENDED`, `completed=true`).
  - Además heartbeat cada 15 s mientras `isPlaying`.
- Reset de estado por lección y `maxReachedRef`/`lastFlushedRef` para no retroceder `seconds_watched` ni spamear la RPC.

## 5. Integración en `LessonV2.tsx` (sin cambios de diseño)

- Importa `useVideoProgressV2`; el `<div>` del reproductor usa `ref={playerContainerRef}`.
- **Carga**: `getCourseBySlug` publica curso + lecciones + índice y llama `setLoading(false)` **en el mismo lote**. `getCourseProgress` se dispara en paralelo (`.then`) y ya **no** está en la ruta crítica del montaje.
- **Vista previa**: se eliminó el `return` temprano. La página se oculta con `className={previewResource ? 'hidden' : 'space-y-4'}` y `ResourcePreview` se renderiza como hermano. El reproductor **sigue montado**; se pausa al abrir la vista previa para no dejar audio.
- **Quiz**: la rama `isQuiz` ahora renderiza `QuizPlayer` **además** de la sección del reproductor; la sección solo se oculta con CSS (`hidden`) cuando `isQuiz`. Ya no se desmonta.
- **Error visible**: overlay dentro del área del video con icono, mensaje y botón **“Reintentar”** que llama a `retry`. El spinner y el botón de play se ocultan mientras hay error.
- El resto del árbol visual (temario, tabs, panel derecho, barra de controles, estilos) queda idéntico.

## 6. Resultado

```text
> qaway-academy@0.0.0 typecheck
> tsc --noEmit
(0 errores)
```

**Invariantes que ahora se cumplen en V2:**

1. El wrapper del reproductor no se desmonta al abrir vista previa ni al pasar a quiz.
2. El player se crea sobre un nodo conectado y el efecto se re-ejecuta cuando el wrapper aparece.
3. Solo existe un loader de YouTube y no se pisa el callback global.
4. El progreso se persiste por la RPC real y se vuelca en pausa, pestaña oculta, desmontaje y cambio de lección.
5. Si la API o el video fallan, hay estado de error visible con reintento.

## 7. Deuda registrada (no se resuelve en esta fase)

- `acad_lessons` no tiene `type` ni `description`; la rama `isQuiz` sigue inactiva hasta que exista el dato. `description` no se muestra (siempre `undefined`).
- Las notas de lección siguen en `localStorage` (`qaway_lesson_notes:*`): son locales por diseño actual; se documentan como deuda.
- `LessonV2` no restaura `last_position` al abrir la lección (no se pidió en esta fase); solo guarda.
