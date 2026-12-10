# 5. Academy: código real vs backend caído, y los 4 elementos de la raíz

**Fecha:** 02-dic-2026
**Alcance:** `src/pages/4-academy/2-qawaylab-app-academy-real/` y la raíz `C:\LEO\EMPRESAS\QAWAY LAB` (`5-Backups\git-backup-2026-06-30.zip`, `nul`, `.env`, `.gitignore`).
**Pregunta que responde:** ¿la Academy de `2-qawaylab-app-academy-real` es la real y la que funciona en `http://localhost:4100/academy/app/acceder`?

---

## 1. Veredicto en una línea

**El código sí es el real y el más actual, y su backend existe: el proyecto `Qaway-Academy` está en estado `COMING_UP` (restaurándose).** La pantalla de acceso carga; iniciar sesión y ver cursos depende de que termine de arrancar.

> **Actualización del mismo día (21:26):** el proyecto **no está borrado**. `supabase projects list` lo devuelve en la organización `qyxidaknqturwwxkumli` con nombre `Qaway-Academy`, creado el 06-jul-2026, estado `COMING_UP`. El DNS ya volvió a resolver (`172.64.149.246`, `104.18.38.10`) y la API responde **HTTP 521** mientras el origen termina de levantar. El diagnóstico inicial de "dominio inexistente" era correcto en ese momento: el host no estaba publicado porque el proyecto estaba dormido/restaurándose.

| Capa | Estado | Evidencia |
|---|---|---|
| Código montado en el web | ✅ Es el vigente | 156 archivos, 8.62 MB, último cambio 21-sep-2026. El respaldo externo `1-QawayLab-Digital\2-qawaylab-app-academy-real` tiene 151 archivos, 8.58 MB y último cambio 09-sep-2026. |
| Rutas en el 4100 | ✅ Responden 200 | `/academy/app/acceder`, `/registro`, `/recuperar`, `/cursos` devuelven 200 y montan `.academy-app-root`, 0 errores de JS. |
| Backend de datos | ⏳ Proyecto dormido | 21:15 → `jkstekoaiwdjpivkrsil.supabase.co` era NXDOMAIN. 21:26 → el proyecto aparece como `COMING_UP`, el DNS resuelve y la API devuelve `HTTP 521` (origen arrancando). |
| Consecuencia temporal | ⏳ Sin login ni catálogo mientras arranca | 16 peticiones `ERR_NAME_NOT_RESOLVED` (medición de 21:12); la vista queda en "Cargando cursos...". Debe reintentarse cuando el estado pase a `ACTIVE_HEALTHY`. |

**Matiz importante:** la página de acceso *se ve*, pero autenticar requiere que el proyecto esté despierto. `src/lib/supabase.ts` apunta a `https://jkstekoaiwdjpivkrsil.supabase.co`; mientras esté en `COMING_UP` no habrá login ni catálogo. No es un problema de estilos ni de rutas.

**Lo que sí sigue funcionando:** la landing pública `/academy` del web principal, porque `src/features/academy-catalog` encadena *datos en vivo → caché → fallback estático* y no depende de que el host responda.

### Piezas del engranaje

```
/academy/app/*  ->  AcademyAppPage.jsx
                    └── src/lib/supabase.ts  ->  https://jkstekoaiwdjpivkrsil.supabase.co  (proyecto Qaway-Academy, COMING_UP)

/academy        ->  features/academy-catalog
                    └── integrations/academy/academy.client.ts
                        ├── VITE_ACADEMY_SUPABASE_URL (mismo proyecto) -> timeout -> caché -> fallback
                        └── datos de la web principal (qrusdsqgygfolxfrafyd) intactos
```

### La BD principal no tiene el esquema LMS

En `qrusdsqgygfolxfrafyd.supabase.co` (viva, responde 401 sin clave) la única tabla relacionada es `subscription_plan_courses`. No existen `courses`, `lessons`, `modules`, `enrollments`, `certificates`, `profiles` ni similares. El dump `5-Backups\NO BORRAR WEB QAWAY 2026_ANTIGUA\base_datos_qawaylab_09-07-2026.gz` (2.8 MB) tampoco contiene tablas de Academy.

---

## 2. Opciones para recuperar la Academy

| # | Opción | Qué implica | Riesgo / coste |
|---|---|---|---|
| A | **Esperar a que el proyecto termine de arrancar** | `Qaway-Academy` está en `COMING_UP`. Cuando pase a `ACTIVE_HEALTHY`, `/academy/app/*` debería volver a funcionar sin tocar código. | Ninguno. Solo requiere esperar y volver a probar. |
| A2 | **Reactivar/despertar desde el panel** | Si tarda o vuelve a dormirse: dashboard → proyecto `Qaway-Academy` (`jkstekoaiwdjpivkrsil`) → restaurar. | Bajo. Es el proyecto original, con sus 15 cursos. |
| B | **Recrear el esquema LMS en la BD principal** | Aplicar `supabase/migrations/00001`–`00023` + `supabase/seed.sql` en `qrusdsqgygfolxfrafyd` y repuntar `VITE_ACADEMY_SUPABASE_URL` a esa BD. | Alto: mezcla el dominio Academy con leads/blog/orders, exige revisar RLS y storage, y el `seed.sql` habría que adaptarlo. |
| C | **Dejar la Academy en modo catálogo estático** | El Hub muestra la landing con el fallback y se oculta o deshabilita `/academy/app/*`. | Bajo coste, pero se pierde el producto: sin login, sin progreso, sin certificados. |
| D | **Retirar la Academy del Hub hasta tener backend** | Sacar las rutas `/academy/app/*` y dejar solo la landing pública. | Ordenado, pero es una decisión de producto, no de carpetas. |

**Recomendación:** **A** (esperar el arranque) y, si no completa, **A2** (despertarlo desde el panel). **B** solo tendría sentido si el proyecto se pierde definitivamente, y aun así conviene un proyecto Supabase dedicado, no la BD de la web. No se tocó nada de esto: esta iniciativa es de ordenamiento, no de infraestructura.

---

## 3. Los 4 elementos de la raíz `C:\LEO\EMPRESAS\QAWAY LAB`

| Elemento | Qué es | ¿Se usa hoy? | Veredicto |
|---|---|---|---|
| `5-Backups\git-backup-2026-06-30.zip` | 962.7 MB. Contiene **solo** una carpeta `.git\` (26 656 entradas, 1 040.6 MB descomprimidos). `HEAD` = `feature/sistemas-hover-reveal`; sin `remote` en `config`; último registro 30-jun-2026. | No. El repo activo es `1-qawaylab-web`, rama `main-web` (commit `4f87c1e3`). | Red de seguridad de un historial **ya superado**. No es código fuente. Se puede archivar o borrar cuando el usuario lo confirme. |
| `nul` | Archivo de 0 bytes creado por Windows al redirigir mal una salida (`> nul` dentro de una ruta). | No. | Artefacto del sistema. Ya está ignorado en `.gitignore` (líneas 51-53). Se puede borrar; volverá a aparecer si se repite el comando. |
| `.env` (raíz) | 955 bytes. Solo tiene marca: `VITE_BRAND_NAME`, `VITE_BRAND_SUFFIX`, `VITE_BRAND_TAGLINE`, `VITE_BRAND_COLOR`, `VITE_BRAND_COLOR_DARK`, `VITE_BRAND_LOGO`. **Vacías:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WEB3FORMS_ACCESS_KEY`. | No. El web lee su propio `.env` en `1-qawaylab-web\.env`. | Plantilla/borrador de configuración. No aporta secretos. |
| `.gitignore` (raíz) | 574 bytes. Ignora backups y comprimidos, `node_modules`, `dist`, `.env*`, logs, archivos de sistema y `nul`. | No. En esa raíz **no hay** `.git`. | Inofensivo pero inerte: gobierna un repo que no existe. Se puede conservar como referencia o mover a `docs/`. |

**Nada de esto afecta a lo que se ve en el 4100.** El servidor sirve `1-qawaylab-web`, que tiene su propio `.env`, su propio `.git` y su propio `.gitignore`.

---

## 4. Deuda nueva registrada

| # | Deuda | Detalle |
|---|---|---|
| 30 | ⏳ En curso | Proyecto `Qaway-Academy` (`jkstekoaiwdjpivkrsil`) en estado `COMING_UP`. Estaba dormido; el DNS ya resuelve y la API devuelve 521 mientras arranca. Reintentar `/academy/app/cursos` cuando pase a `ACTIVE_HEALTHY`. |
| 31 | `git-backup-2026-06-30.zip` (962.7 MB) | Historial `.git` obsoleto, sin remoto. Candidato a borrado tras confirmación del usuario. |
| 32 | `nul` en la raíz | Artefacto Windows de 0 bytes, ya ignorado. Borrado trivial, pendiente de confirmar. |
| 33 | `.env` y `.gitignore` de la raíz | Sin uso real. Decidir si se conservan como plantilla/documentación o se eliminan. |

---

## 5. Qué NO se tocó

- No se modificó ni un archivo de `2-qawaylab-app-academy-real`.
- No se aplicaron migraciones ni se escribió en ninguna base de datos.
- No se movió ni borró nada de `5-Backups`.
- No se tocaron los archivos de la raíz `QAWAY LAB`.

**Evidencia:** `evidencias/5-academy-y-raiz.txt`.
