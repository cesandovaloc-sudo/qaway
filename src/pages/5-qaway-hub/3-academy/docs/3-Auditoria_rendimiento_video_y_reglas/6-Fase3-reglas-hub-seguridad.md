# Fase 3 — Reglas del Hub, seguridad y saneamiento

**Fecha:** 2026-12-08
**Alcance:** previsualización de recursos, certificados, puente de comercio, cliente Supabase y CSS scoped de Academy.
**Validación:** `npm run typecheck` dentro de `3-academy` — **verde (0 errores)**. No se ejecutó `npm run build`.
**No modificados:** `src/pages/student/Lesson.tsx` (V1), `src/pages/student/LessonV2.tsx`, `src/layouts/LessonLayout.tsx`, `src/layouts/StudentLayout.tsx`, `src/hooks/useVideoProgress.ts`, `src/lib/services/progress.ts`.
**DDL:** no se ejecutó ningún cambio en Supabase. Los borradores siguen en `docs/3-Auditoria_rendimiento_video_y_reglas/sql/`.

> **Actualización 2026-12-08:** la deuda registrada en §5, §6 y §8 se cerró en
> `7-Cierre-deuda-tecnica.md`. Las migraciones se aplicaron, las notas y rutas
> pasaron a la BD, la verificación pública existe, `transcript` usa el cliente
> unificado y `showEnrollments` fue eliminado.

---

## 1. Fuera `<iframe>` (regla del Hub)

Antes había dos `<iframe>` reales en el código, ambos como respaldo de un
`<object>`, lo que además duplicaba la petición del PDF y rompía la regla del
Hub (`grep -R "<iframe" src` debía dar 0).

| Archivo | Antes | Ahora |
|---|---|---|
| `src/components/student/ResourcePreview.tsx` | `<object>` con `<iframe>` hijo para cualquier archivo | PDF: `<object type="application/pdf">` con fallback de apertura. Otros formatos: tarjeta con **Abrir en nueva pestaña** + **Descargar**. |
| `src/pages/student/Certificates.tsx` | PDF del certificado con `<iframe>` de respaldo | `<object type="application/pdf">` con enlace **Abrir en nueva pestaña** dentro del fallback. |

- Se añadió el helper `ResourceOpenActions` en `ResourcePreview.tsx` para no
  duplicar los dos botones entre las ramas PDF y no-PDF.
- El modal de certificado conserva su botón inferior **Descargar PDF** cuando
  existe `certificate_url`; el fallback del `<object>` solo aparece si el
  navegador no puede incrustar el PDF.
- **Evidencia:** `grep '<iframe'` sobre `src/**/*.{ts,tsx,js,jsx}` → **0**.

## 2. Comercio sin secretos ni `fetch` directo — `src/lib/services/commerceBridge.ts`

Problemas corregidos:

1. **URL y anon key de producción hardcodeadas** como respaldo
   (`https://qrusdsqgygfolxfrafyd.supabase.co` y `sb_publishable_…`). Eliminadas.
2. **`fetch` directo** al endpoint REST con la anon key, lo que ignoraba el JWT
   del usuario y, por tanto, RLS.
3. **`COURSE_PRODUCT_MAP` estático** con IDs y precios de 6 cursos duplicando
   `public.products`. Era una fuente de verdad paralela que quedaba obsoleta.

Ahora:

- `resolveCommercialProduct(course)` consulta `products` con el **cliente
  unificado** (`@/lib/supabase`), filtrando `course_id` y pidiendo `id, price`
  con `maybeSingle()`. Si falla o no hay producto, cae al `course.id`/`course.price`
  como antes.
- `checkUserSubscriptionAccess(userId, courseId)` llama al RPC
  `check_user_course_access` con `supabase.rpc(...)`, de modo que viaja la sesión
  del usuario. Si el RPC devuelve error, se **lanza** para que el llamador decida
  entre estado desconocido y reintento (no se convierte en "sin acceso").
- Se eliminó la interfaz muerta `CourseAccessResolution`.
- El carrito (`addCourseToCart`) mantiene su contrato: sigue usando
  `localStorage` como almacenamiento local (ver deuda §6).

**Nota de rendimiento:** al quitar el mapa estático, agregar un curso al carrito
hace una consulta a `products`. Es una acción puntual del usuario, no una ruta
crítica; si se quisiera optimizar, se puede envolver en `getQuery` con TTL, pero
no se reintroduce una tabla de precios hardcodeada.

## 3. Cliente Supabase con fallo explícito — `src/lib/supabase.ts`

Antes: `export const supabase = getSupabaseClient() as SupabaseClient`, que
ocultaba un posible `null` y producía errores crípticos en el primer uso.

Ahora:

- `requireClient()` lanza un error legible si faltan
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.
- `supabase` es un **proxy perezoso**: no rompe el import de rutas públicas y
  lanza el error solo cuando se usa de verdad. Los métodos se enlazan al cliente
  real (`value.bind(client)`), y las propiedades (p. ej. `supabase.auth`) se
  devuelven tal cual.
- Se re-exporta `isSupabaseConfigured` para chequeos explícitos futuros.

## 4. Clase CSS inexistente — `academy.css`

`Resources.tsx` usaba `mask-image-left` sin definición. Se añadió, **bajo el
scope** y sin `!important`:

```css
.academy-app-root .mask-image-left {
  -webkit-mask-image: linear-gradient(to right, transparent, black 45%);
  mask-image: linear-gradient(to right, transparent, black 45%);
}
```

## 5. Certificados y verificación pública

- El enlace **Agregar a LinkedIn** ya **no** envía `certUrl`, porque apuntaba a
  `/academy/app/panel/certificados?codigo=…`, una ruta que exige sesión y por
  tanto no verifica nada para un tercero. Se mantiene el código, curso, mes y año.
- La vista de verificación y los enlaces de compartir siguen existiendo dentro
  del panel (requieren sesión). **Deuda:** falta una ruta pública real de
  verificación (`verificar-certificado/:code`) con RPC de solo lectura, sin
  exponer datos internos. Hasta entonces la UI no debe prometer verificación
  pública externa. Ver `2-Plan_de_accion.md` §3.6.

## 6. Limpieza y deuda de `localStorage`

- Eliminado `markLessonComplete` de `lessons.ts` (sin llamadores); el guardado
  de progreso va por el RPC `acad_update_lesson_progress` (`progressV2.ts`).
- **No se tocó** la rama `showEnrollments` de `StudentLayout.tsx`: ese archivo
  tiene cambios locales del usuario y queda fuera de este pase para no
  pisarlos (deuda registrada).

`localStorage` restante, clasificado explícitamente:

| Clave | Archivo | Estado |
|---|---|---|
| `qaway_volume` | `useVideoProgress.ts` | Preferencia de UI legítima. |
| notas `qaway_lesson_notes:*` | `LessonV2.tsx` | **Local-only** (guardado en este dispositivo). No se presenta como progreso. Deuda: tabla `acad_lesson_notes` con RLS si se quiere sincronizar. |
| rutas `SAVED_PATHS_KEY` | `LearningPaths.tsx` | Local-only de momento. Deuda: migrar a tabla de usuario o rotular como local. |
| `qaway-cart-v1` | `commerceBridge.ts` | Local-only; no es fuente de verdad de compra. Deuda: carrito central o reconciliación con el servidor. |

Ningún cálculo de acceso, progreso, certificado o compra depende de
`localStorage`.

## 7. Validación ejecutada

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` | Verde, 0 errores |
| `grep '<iframe'` en `src` | 0 coincidencias |
| `grep 'qrusdsqgygfolxfrafyd\|sb_publishable_'` en `src` | Solo queda el project ref en un comentario de `supabase.ts`; **0** credenciales |
| `grep 'supabase\.co'` en `src` | 0 |
| `mask-image-left` definido en `academy.css` | Sí, scoped a `.academy-app-root` |

No se ejecutó `npm run build` ni se aplicó SQL.

## 8. Deuda que queda (con dueño de acción)

1. **Verificación pública de certificados** (§5): crear ruta + RPC de lectura.
2. **Transcript** (`src/lib/services/transcript.ts:55-62`): aún lee
   `VITE_SUPABASE_URL` y usa `fetch` a la Edge Function sin JWT. No se tocó en
   esta fase; conviene migrarlo a `supabase.functions.invoke` en un pase
   posterior (fuera del alcance actual).
3. **`check_user_course_access`**: el cliente ya viaja con sesión, pero la
   función sigue confiando en `p_user_id` y siendo `SECURITY DEFINER` sin
   `search_path`. El endurecimiento está como borrador en
   `sql/02-endurecer-check-user-course-access.sql`; **no ejecutado**.
4. **`acad_resolve_course_access`**: sigue sin existir en Central; el cliente usa
   la alternativa sin DDL (`Promise.allSettled`) y `accessType: 'unknown'` ante
   fallo.
5. **`localStorage`** de notas/rutas/carrito (§6).
6. **`showEnrollments`** en `StudentLayout.tsx`: rama muerta, pendiente por
   cambios locales del usuario.
