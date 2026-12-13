# DOC2 · Índice maestro y bitácora del Gestor de Proyectos 2

**Este es el archivo que se abre primero.** Dice qué es cada documento, en qué orden se leen,
en qué etapa estamos y cuál es el siguiente archivo a crear.

Última actualización: **11-12-2026** (bloque 21: selector Sucursal/Anexo)

---

## 1. Regla de nomenclatura (para que nunca haya "30 archivos en desorden")

```
doc2/
  N-<Nombre-de-la-carpeta>/        ← bloque temático, en orden de lectura
     N.M-<Nombre-descriptivo>.<ext>  ← documento dentro del bloque
     sql/                            ← excepción: nombres con fecha, no se renombran
```

- **El número manda.** Si dudas cuál sigue, es el número mayor creado + 1, dentro del bloque.
- **El nombre describe el contenido en 3–7 palabras.** Nunca `doc_final_v3_ok.md`.
- **Un bloque terminado no se renumera.** Se agrega `N.M+1`, no se reordena.
- **Los SQL conservan `20261112_0001_...`** porque es la convención de migraciones de Supabase;
  su orden ya está en el nombre.
- Si un documento se reemplaza, **no se borra**: se marca `[SUPERADO por N.M]` en su primera línea.

---

## 2. Mapa actual (lo que existe hoy)

| Orden | Archivo / carpeta | Qué es | Estado |
|---|---|---|---|
| 0 | `0-INDICE-Y-BITACORA.md` | Este archivo: mapa, estado y siguiente paso. | ✅ vigente |
| **1** | **`1-Auditoria-y-decision/`** | **Por qué se descarta la infraestructura actual y qué se conserva.** | |
| 1.1 | `1.1-Hallazgos-criticos-y-eliminar-todo-menos-infraestructura.txt` | Hallazgos que obligan el rediseño: `anon key` expuesta, RLS `using(true)`, PK = código de negocio, esquema no versionado. Conclusión: eliminar todo menos infraestructura. | ✅ cerrado (insumo histórico) |
| **2** | **`2-Modelo-de-datos/`** | **La propuesta de modelo relacional, antes de escribir SQL.** | |
| 2.1 | `2.1-Modelo-relacional-v2.md` | Principios, entidades, claves, RLS y estrategia de migración. Primer borrador del v2. | ⚠️ superado en detalle por 3.1 y 3.6; se conserva como historia |
| 2.2 | `2.2-Mapeo-legacy-a-v2-y-plan-de-migracion.md` | De dónde sale cada dato (`localStorage`, `gestor_*`) y cómo se migra sin cortar el servicio. | ⚠️ ajustado por 3.6 §7.5 |
| **3** | **`3-Diseno-de-base-de-datos/`** | **El diseño definitivo y cómo se integra con el Qaway Hub.** | |
| 3.1 | `3.1-Diseno-definitivo-etapa-2A.md` | Diseño cerrado de las tablas `gp_*`: entidades, columnas, claves. | ⚠️ pendiente de aplicar el recorte de 3.6 (§7) |
| 3.2 | `3.2-ERD-relaciones-y-cardinalidades.md` | Diagrama lógico y cardinalidades de todo el esquema. | ⚠️ ídem |
| 3.3 | `3.3-Diccionario-de-datos.md` | Columna por columna, tabla por tabla: tipo, nulo, default, descripción. | ⚠️ ídem |
| 3.4 | `3.4-Correspondencia-antiguo-nuevo.md` | Tabla vieja → tabla nueva, para el backfill. | ⚠️ ídem |
| 3.5 | `3.5-Preparacion-de-pruebas-etapa-2C.md` | Cómo validar en un entorno aislado, sin tocar producción. | ⚠️ ídem |
| 3.6 | `3.6-Evaluacion-de-pertinencia-Hub.md` | **Documento clave:** las 41 tablas `gp_*` contrastadas contra el Hub real. 33 crear, 1 adaptar, 7 eliminar. FKs, RLS, bug de seguridad y diff a los SQL. | ✅ **vigente — es el que manda** |
| 3.7 | `3.7-SQL-propuesto-sin-ejecutar/` | Los 4 SQL de migración + backfill. **Propuestos: nunca ejecutados.** | ⚠️ pendiente de aplicar §7 de 3.6 |
| 3.7.1 | `.../20261112_0001_gp_catalogos_base.sql` | Catálogos y seeds. | ⚠️ a recortar (3 tablas fuera) |
| 3.7.2 | `.../20261112_0002_gp_entidades_principales.sql` | Proyectos, personas, fases, EDT, tareas, equipos. | ⚠️ a ajustar |
| 3.7.3 | `.../20261112_0003_gp_entidades_operativas_y_relaciones.sql` | Entregables, líneas base, avances, reuniones, relaciones. | ⚠️ a ajustar |
| 3.7.4 | `.../20261112_0004_gp_funciones_triggers_rls_indices.sql` | Funciones, triggers, RLS, índices. | ⚠️ a reescribir RLS (bug) |
| 3.7.5 | `.../backfill/20261112_0100_backfill_idempotente.sql` | Carga inicial desde el modelo antiguo. | ✅ **EJECUTADO (ajustado) 18-nov-2026** (Etapa 7 Fase 1): tenant DIGERE MINEDU, WBS efectivo único por proyecto (vacío→id, duplicado→`code::id`) sin mutar legado; ver bitácora `20261118-etapa7-fase1-backfill-0100-aplicado.md`. Pendientes: merges P-1..P-7 y cutover app. |
| **9** | **`9-Credenciales-y-auditoria/`** | **Nuevo bloque: credenciales compartidas del Hub (no solo Gestor 2). Pasa a la carta general (usauripos).** | ✅ creado 19-nov-2026 |
| 9.1 | `9.1-Plan-y-decisiones-de-seguridad.md` | Por qué: hallazgos H-1..H-6 (migración 20261116 nunca aplicada, sin auditoría, sin bloqueo), decisiones D-1..D-8 con razón, pendientes y ruta a la carta general. | ✅ vigente |
| 9.2 | `9.2-Ejecucion-y-verificacion.md` | Bitácora: SQL aplicado, verificación en vivo, backfill de 1 evento con evidencia, rollback documentado. | ✅ vigente |
| 9.3 | `9.3-Intentos-de-acceso-y-recuperacion.md` | Bloqueo **6 intentos** (2 libres + avisos 3/2/1) → 15 min con ruta de recuperación; mensajes correo vs clave; límite 5 cambios/hora; Edge `auth-login-guard` **v4** activa; pasos de prueba y riesgos. **§10:** doble cliente Supabase borraba el hash del recovery y fallback de 10 s abría `/hub/panel` sin permisos → corregido. | ✅ vigente (ajustado 20-nov) |
| **10** | **`10-Estandar-tablas-y-nomenclatura/`** | **Nuevo bloque: estándar de tablas y nomenclatura. Aquí se registran las decisiones reales sobre tablas del Gestor y su relación con la configuración global del Hub.** | ✅ creado 20-nov-2026 |
| 10.1 | `10.1-estandar-tablas-y-nomenclatura.md` | Principio de dependencia funcional para elegir tabla; regla `gp_*` vs nombres globales (pendiente de aprobación); teléfono canónico en `public.users.phone` distinto de `tenants.content.contact.phone`; `updated_at` agregado con `handle_updated_at()`; pendientes de multi-teléfono y excepciones heredadas. | ✅ vigente |
| **19** | **`19-Correccion_cronograma_timeout/`** | **Cronograma no carga en el tenant MINEDU: la política RLS evalúa 3 funciones por fila (18,4 s sobre 6.704 filas).** | ✅ **cerrado 09-12-2026** (18.382 → 6,583 ms, filas 6704 = 6704) |
| 19.1 | `19.1-Diagnostico.md` | Medición con y sin RLS (4,5 ms vs 18.382 ms), causa raíz por fila, por qué no es índice ni dato, y por qué antes cargaba. | ✅ vigente |
| 19.2 | `19.2-Plan_de_accion.md` | Fase 1 solo `gp_nodos_edt`: helpers de conjunto, índices, política equivalente; más el arreglo de la vista. Verificación de paridad de filas y rollback. | ✅ vigente |
| 19.3 | `19.3-Cambios_y_validacion.md` | Cambios aplicados en código (error de lectura en vez de "proyecto vacío") y evidencia del SQL: tiempo y paridad de filas. | ✅ **validado 09-12-2026** (typecheck 0) |
| 19.4 | `4-SQL-propuesto/20261209_0100_rls_gp_nodos_edt_conjunto.sql` | Propuesta original del SQL: helpers `gp_mis_empresas`/`gp_mis_proyectos`, índices y política de conjunto con rollback. | ✅ **[EJECUTADO Y VALIDADO 09-12-2026]** — final en `supabase/migrations/20261209120000_gp_nodos_edt_rls_conjunto.sql` (18.382 ms → 6,583 ms; 6704 = 6704). **No re-ejecutar.** |
| **21** | **`21-Separacion_tipo_codigo_sede_y_area/`** | **Separa sedes físicas de áreas del organigrama y define los tipos de sede.** | ✅ vigente |
| 21.1 | `1-Diagnostico.md` | Causa raíz: áreas y sedes compartían `gp_sedes`; se separan por `tipo_codigo`. | ✅ vigente |
| 21.2 | `2-Plan_de_accion.md` | Registro de `sucursal`/`area` en `gp_tipos_sede_c`, migración de tipos y ajustes de UI. | ✅ vigente |
| 21.3 | `3-Cambios_y_validacion.md` | **Selector Sucursal/Anexo en Paso 1**; inserta `anexo` y define `sede_padre_id`. Catálogo `anexo` ejecutado (migración `20261211120000`). | ✅ **ejecutado y validado 11-12-2026** |
| **23** | **`23-Variaciones_areas_por_sucursal_UGEL/`** | **Soporte futuro de áreas propias por sucursal/UGEL sin alterar la Matriz: columna `sede_id` en `gp_areas`.** | ✅ **vigente — áreas por sede implementadas** |
| 23.1 | `1-Diagnostico.md` | Situación actual (`gp_areas` sin `sede_id`), herencia virtual con `replicar_estructura_sedes` y requerimiento de organigramas por sede. | ✅ vigente |
| 23.2 | `2-Plan_de_accion.md` | Migración propuesta (borrador sin ejecutar), cambios en `OrganizacionTab.tsx`/`PermisosTab.tsx` y criterios de validación. | ✅ vigente |
| 23.3 | `supabase/migrations/20261211130000_gp_areas_sede_id.sql` | `gp_areas.sede_id`, índices únicos por ámbito y trigger de `parent_id`. | ✅ **ejecutado y validado 11-12-2026** |
| 23.4 | `3-Cambios_y_validacion.md` | Clonación de áreas base a una sede, contador y acción **Personalizar áreas**, consumo por sede en Permisos. §6: regla única de herencia (el check es el interruptor) y arreglo de herencia en sedes con anexos. §8: los dos checks pasan a ser independientes y cada sede muestra su estado (hereda, áreas propias o sin áreas). | ✅ typecheck OK; falta probar en la app |
| 23.5 | `4-Auditoria-reglas-tablas-nuevas.md` | Auditoría de las 49 tablas `gp_*` contra las reglas de creación. Brechas: `gp_areas` (glosario, trigger `updated_at`, FK de `empresa_id`), `gp_sede_miembros` (glosario, trigger) y `gp_tipos_avance_c` (glosario). Causa raíz: el bucle de `20261122000000` corrió antes de crear esas tablas. | ✅ corregido 12-12-2026 |
| 23.6 | `supabase/migrations/20261212100000_gp_areas_y_sede_miembros_reglas_tablas.sql` | Cierra las tres brechas: FK `empresa_id` a `tenants`, triggers `trg_*_updated_at` y glosarios. | ✅ **[EJECUTADO Y VALIDADO 12-12-2026]** — `Success. No rows returned`; verificación `fk_areas=1`, `trg_areas=1`, `trg_miembros=1`, los 3 glosarios `true`. Las 49 tablas cumplen. **No re-ejecutar.** |
| 23.7 | `5-Delegacion_organizacion.md` | Llave `gp.administrar_organizacion` para delegar áreas y sedes sin dar rol admin; nombres de rol en español (`Administrador`, `Visor`, `Invitado`); usuario nuevo nace en **Visor** sin llaves marcadas. | ✅ typecheck OK; SQL pendiente de ejecutar |
| 23.8 | `supabase/migrations/20261212110000_gp_organizacion_llave_delegacion.sql` | Tres políticas aditivas (`gp_areas`, `gp_sedes`, `gp_config_gestion_proyectos`) con `gp_empresa_has_permission(...,'gp.administrar_organizacion')`. No toca las existentes. | ✅ **[EJECUTADO Y VALIDADO 12-12-2026]** — las 3 políticas existen con `verifica_llave = true` (`gp_areas`, `gp_sedes`, `gp_config_gestion_proyectos`). No re-ejecutar. |
| 23.9 | `supabase/migrations/20261212120000_gp_permisos_minimos_por_rol.sql` | Trigger `trg_uar_gp_permisos_minimos`: al crear un usuario del Gestor le suma las llaves mínimas de su rol (Editor = editar proyecto + administrar EDT). Solo en `INSERT`; no quita llaves. | ✅ **[EJECUTADO Y VALIDADO 12-12-2026]** — `pg_trigger` devuelve `trg_uar_gp_permisos_minimos → gp_permisos_minimos_por_rol`. Fuera de alcance: los 3 editores previos (relleno en 23.10). No re-ejecutar. |
| 23.11 | `docs/23-Variaciones_areas_por_sucursal_UGEL/6-Gantt_en_descargas.md` + `src/services/cronogramaExcelGantt.ts` | Las descargas del cronograma llevan el Gantt: hoja «Gantt» aparte en el Excel (la hoja Cronograma queda intacta para reimportar) y bloque de barras con escala de meses y línea de Hoy en el PDF. El Excel abre en la pestaña «Gantt» y la hoja tiene cuadrícula con borde por celda, cebras, columna de hoy y leyenda. | ✅ implementado 13-12-2026 · `typecheck` OK · test 2/2 · `activeTab` verificado con la plantilla real |
| 23.12 | `docs/23-Variaciones_areas_por_sucursal_UGEL/7-Aviso_de_guardado.md` + `src/services/gestorCronogramaService.ts` | El aviso de «No se pudieron guardar algunos cambios» ahora muestra el motivo real (BD, proyecto no encontrado o elementos inválidos) en lugar de un texto genérico. | ✅ implementado 13-12-2026 · `typecheck` OK · falta el texto del aviso en pantalla para corregir la causa |
| 23.13 | `docs/23-Variaciones_areas_por_sucursal_UGEL/6-Gantt_en_descargas.md` (cambios 5 y 6) + `src/services/cronogramaExcelGantt.ts` + `src/services/cronogramaExcelService.ts` + `src/modules/cronograma/CronogramaView.tsx` | Hoja Gantt sin bordes en la línea de tiempo, columnas de mes de ancho 12, leyenda estilo Microsoft Project; el PDF abre con la hoja Gantt y el nombre del archivo iguala al del Excel (`Cronograma_<Proyecto>_<fecha>`). | ✅ implementado 13-12-2026 · `typecheck` OK · test 2/2 · falta prueba visual |
| 23.10 | `supabase/migrations/20261212130000_gp_permisos_minimos_backfill_editores.sql` | Relleno único de llaves mínimas para los editores del Gestor que ya existían con `permissions = {}`. No quita llaves. | ✅ **[EJECUTADO Y VALIDADO 12-12-2026]** — `actualizados = 3`. Verificación final: `trigger_minimos = 1`, `politicas_delegacion = 3`, `editores_sin_llaves = 0`. No re-ejecutar. |

> Carpetas `11-` a `18-`, `20` y `22` existen en disco y aún no tienen fila en este mapa; se indexan en la próxima revisión (21 ya está indexado).

**Leyenda de estado:** ✅ vigente y correcto · ⚠️ vigente pero requiere cambio ya especificado · ❌ superado.

---

## 3. Dónde estamos

| Etapa | Contenido | Estado |
|---|---|---|
| ETAPA 0 | Auditoría del modelo actual | ✅ |
| ETAPA 1 | Taxonomía EDT / reglas de dominio | ✅ |
| ETAPA 2A | Diseño definitivo de tablas | ✅ (a recortar) |
| ETAPA 2B | Migraciones SQL + backfill | ✅ (a recortar) |
| ETAPA 2C | Preparación de pruebas | ✅ |
| **ETAPA 2C-bis** | **Evaluación de pertinencia frente al Hub** | ✅ **3.6 entregado** |
| Aprobación | Recorte 41 → 34 tablas | ✅ aplicado en `0001`–`0003` de 3.7 (`0004` RLS queda para el final) |
| **ETAPA 3** | **Creación de las 34 tablas en Supabase, una por una** | 🟡 **en curso — bloque `4-`** |
| **ETAPA 4** | **Unidades seguras e integradas con el Hub** (implementación definitiva: cliente/sesión compartida, `contextoSesion`, servicios fail-closed, `0004` v3, `0006a`/`0006b`, pruebas, `3.9`) | 🟢 **entregado — pendiente de aplicación SQL y verificación en vivo (procedimiento en `3.9`)** |
| ETAPA 2D | Integración real con el Hub (sesión compartida, slug en `app_catalog`, RLS activa) | 🟢 absorbida por ETAPA 4 (queda la verificación en vivo) |
| **ETAPA 5** | **Creación progresiva de tablas `gp_*`** (tracker `5.2`) | 🟢 **34/34 numeradas** — BLOQUE A 12/12 + BLOQUE B 6/6 + BLOQUE C+D 16/16 (17-nov, vía MCP; evidencia en bitácoras `20261117-*`) · **36 físicas en vivo** (34 + extras `5b`/`7.1`) · RLS tenant-scoped granular en TODAS (145 políticas; §9: sin_rls=0 · permisivas=0 · anon=0) · helper `gp_is_project_member` creado y conectado a las `_select` de entidades (17-nov) |
| **ETAPA 6** | **Vinculación de catálogos GP con la app** (`doc2/6.1`) | 🟡 6.1 pendiente verificación viva; **6.2/6.3/6.4** documentadas; **6-A** (17-nov) Tipo reunión←catálogo; **6-B** (17-nov) permisos granulares UI + 14/14; **6-E** (18-nov) FASE 0-4 aplicada (`0005`/`0006b`/`0010`); **6-D** (18-nov) identidad real shell + "Crear nuevo proyecto" por capacidad (`typecheck` OK). **Pendientes:** 6-C (alcance C1/C2/C3), Etapa 7 (merges/cutover), `3.9` §6.2. Evidencias en `7-Bitacoras/`. |
| **ETAPA 7** | **Poblado y cutover a `gp_*`** | 🟡 **Fase 1 APLICADA 18-nov-2026** (DML, "opcion a"): backfill `0100` (tenant DIGERE MINEDU `8bbc04cb-f030-48cc-904e-954c5b5af813`, WBS efectivo único vacío→id/dup→`code::id`). Corrida `gp_backfill_v3_20261113_0100` **completada** (6956: 1 proyecto, 6704 nodos, 251 unidades); conteos=legado, huérfanos 0, WBS duplicados 0. Pendientes: P-1/P-2 (`is_entregable`/`edt_type_cached`/`task_type`/`icon`), P-3..P-7, Fase 3 cutover por módulos. Evidencia: `7-Bitacoras/20261118-etapa7-fase1-backfill-0100-aplicado.md`. |

> **CUTOVER DE SEDES APLICADO 02-DIC-2026 (cierra el pendiente de Etapa 7 · Fase 3 para sedes):**
> la migración `supabase/migrations/20261202000000_cutover_gp_sedes_drop_gestor_unidades.sql`
> fue **[EJECUTADO Y VALIDADO]** en el proyecto `qrusdsqgygfolxfrafyd`: `gestor_unidades` y
> `gestor_unidad_miembros` quedaron **eliminadas (`DROP TABLE`)**; los datos se migraron a
> `gp_sedes` (269 filas) y `gp_sede_miembros` (7 registros) y las FKs de
> `gp_config_gestion_proyectos`, `gp_nodos_edt`, `gp_personas`, `gp_proyecto_unidades_r` y
> `user_invites` se repuntaron a `gp_sedes(id)`. **Desde esa fecha `gp_sedes` es la única
> fuente de sedes**: los conteos con `gestor_unidades` que aparecen más abajo en esta bitácora
> (p. ej. "251 estampadas" en Etapa 7 · Fase 1) son registro histórico, no estado vigente.
> Detalle y evidencia: `12-Consolidacion_GP_y_corte_GP11/3-Cambios_y_validacion.md`.
>
> **LIMPIEZA DE RESIDUOS 08-DIC-2026:** se corrigieron 4 comentarios de cabecera que seguían
> describiendo `gestor_unidades` como tabla viva (`organizacionEscritura.ts`,
> `organizacionJerarquia.ts`, `organizacionJerarquiaLectura.ts`, `SedesGeneralView.tsx`) y se
> marcó `supabase/03_gestor_unidades.sql` como **[SUPERADO — NO EJECUTAR]**. Verificación:
> `grep -rn "gestor_unidad" src` sin coincidencias de consulta (solo el nombre del archivo de
> migración dentro del error `MIGRACION_0005_PENDIENTE`). Evidencia en el mismo `3-Cambios_y_validacion.md`.

### Siguiente acción concreta

> **ESTÁNDAR DE TABLAS 20-NOV-2026 (bloque `10-`, nuevo):** el responsable pidió registrar aquí, en `doc2`, todo lo relacionado a tablas. Creado `10-Estandar-tablas-y-nomenclatura/10.1-estandar-tablas-y-nomenclatura.md` con el criterio de dependencia funcional (dato de usuario → `users`; usuario+empresa → `gp_*`; empresa → `tenants`), la regla de nomenclatura pendiente y el teléfono canónico en `public.users.phone`. Aplicado en la misma tanda: `phone` + `updated_at`/trigger en `users`, campo en Mi Perfil y `wa.me` con número real. El documento antes creado en `14-Librerías/Documentación/` fue eliminado; esa carpeta es sólo del framework de notificaciones/imágenes. Evidencia SQL en el documento `10.1` y bitácora de ejecución `7-Bitacoras/20261120-estandar-tablas-users-phone-wa-me.md`.

> **CREDENCIALES ENDURECIDAS 19-NOV-2026 (bloque `9-`, infra compartida):** orden del responsable de documentar, no solo crear la migración. Aplicada `20261119_password_change_hardening`: columnas `must_change_password`/`password_changed_at` en `public.users`, tabla `user_password_events` con RLS de solo lectura, trigger en `auth.users` y un evento histórico verificado para Roberto. La migración `20261116120000_assisted_provisioning.sql` queda marcada `[SUPERADO]` (nunca se aplicó). **Cierre 19-nov:** límite de cambios y bloqueo por intentos ya implementados y probados por HTTP (`9.3`). Pendiente: complejidad remota de Auth, CAPTCHA y entrega real del correo de recuperación. Evidencia: `9-Credenciales-y-auditoria/9.2` y `9.3`.
> 
> **INCIDENTE RESUELTO 18-NOV-2026 (fuera del plan `gp_*`):** el checkout guest de commerce fallaba desde el 19-sep (`REVOKE SELECT ON orders FROM anon` sin ajustar la política de INSERT de `order_items`). Aplicada migración `20261118152905` (`can_insert_order_item` `SECURITY DEFINER` + política reescrita), verificada con tres escenarios en vivo (guest ✅ / ajeno bloqueado ✅ / propio autenticado ✅) y `rollback`. Evidencia: `7-Bitacoras/20261118-fix-order-items-insert-anon-guest.md`. **Etapa 6 conserva su estado** (incidente ajeno al plan `gp_*`).

> **6-E APLICADO 18-NOV-2026:** orden "si aplica 6 E" del responsable. Paquete auditado `6.4` FASE 0-4: `0005`, `0006b`, `0010` (FASE 2/3 ya vivas desde Etapa 5; `0011` opcional no aplicado). Barrera servidor del ciclo de vida en vivo y verificada con 5 escenarios, todos con `rollback`. Evidencia: `7-Bitacoras/20261118-etapa6-e-fase-0-4-aplicada.md`.
> 
> **6-D APLICADO 18-NOV-2026:** orden "procede 6d completo" del responsable. Identidad real del shell y "Crear nuevo proyecto" por capacidad real; sin cambio de autorización. Evidencia: `7-Bitacoras/20261118-etapa6-d-identidad-real-shell.md`.
> 
> **ETAPA 7 · FASE 1 APLICADA 18-NOV-2026:** orden "opcion a" del responsable (tenant DIGERE MINEDU `8bbc04cb-f030-48cc-904e-954c5b5af813`). Backfill `0100` ejecutado con ajuste de WBS efectivo único (6614 `code` vacío→id, 3 duplicados `1.8`→`code::id`, sin mutar legado). Corrida `gp_backfill_v3_20261113_0100` **completada** (6956): `gp_proyectos` 1, `gp_nodos_edt` 6704, `gestor_unidades` estampadas 251; conteos = legado, huérfanos 0, WBS duplicados 0. Evidencia: `7-Bitacoras/20261118-etapa7-fase1-backfill-0100-aplicado.md`.
> **Siguientes pendientes:** Fase 2 merges (P-1 localStorage, P-2 `edt_type_cached`, P-3..P-7 controlados) y Fase 3 cutover app módulo por módulo a `gp_*` (exponer código antes de escribir, aprobar por fases); **6-C** "Mis asignaciones" (alcance por definir: C1/C2/C3 o diferir) y **`3.9` §6.2** (RLS identidades reales; no declarar validada sin evidencia).

> **ESTADO REAL MEDIDO EL 17-NOV-2026 (vía MCP de Supabase, verificación viva):**
> **BLOQUE A COMPLETO — 12/12 catálogos** con el patrón del Hub (RLS true · 4 políticas por
> tabla · lectura `user_can_use_app('gestor-proyectos')` · escritura `is_platform_admin()` ·
> `anon` sin política, probado 200 + `[]`). Tablas 9–11 verificadas en vivo con códigos
> exactos de `0022` (`gp_tipos_reunion_c` 8, `gp_estados_reunion_c` 6, `gp_tipos_avance_c` 6).
> Tabla 12 `gp_tipos_archivo_c` **creada hoy vía MCP** con `0023` verbatim (10 cols · 7 filas
> PMI/PMBOK · COMMENT ON TABLE único · 0 alias nulos) — cierra la decisión abierta de `4.2` §85
> (lista vs mime: LISTA) y el "sin seed hasta definición" de `3.8`. Sin referentes en la app
> actual ⇒ definido aquí, autorizado por el responsable. Evidencia: `7-Bitacoras/20261117-aplicacion-tabla-12-gp_tipos_archivo_c.md`.
> BLOQUE B aplicado el mismo día (`0002` verbatim + 6 COMMENT ON TABLE; tablas 13–18 verificadas:
> columnas exactas, 22 FKs ok, FK diferida del responsable creada, 4 índices únicos, anon 200+`[]`;
> evidencia: `7-Bitacoras/20261117-aplicacion-bloque-b-0002-entidades.md`). **RLS del Bloque B
> aplicada y refinada el mismo día** — del patrón 1–9 al **modelo tenant-scoped granular** del
> responsable (`0004a`): roles `admin/editor/operativo/visor` + permisos delicados granulares +
> `gp_personas.unidad_id`; script §0–§9 en verde + anon 200+`[]` en las 6 (evidencia:
> `7-Bitacoras/20261117-aplicacion-0004a-rls-tenant-granular.md`).
> **BLOQUE C+D APLICADO el mismo día (`0003` VERBATIM: tablas 19–34 — 16 tablas + FK diferida
> `gp_archivos_reunion_fk` + 16 COMMENT ON TABLE + infra de `0004`: triggers `updated_at`,
> índices, políticas de `gp_corridas_migracion`) con RLS granular (60 políticas): EDT DELICADO
> (`gp_edt_responsables_r`, `gp_nodo_dependencias_r` → solo `admin` o `gp.administrar_edt`),
> `operativo` registra avances/archivos (cada quien edita lo suyo), auditoría escrita SOLO
> plataforma (`service_role`); bloques gruesos de `0004` OMITIDOS por conflicto con el modelo.
> Verificación: 36 físicas, §9 verde (`tablas_gp=36 · sin_rls=0 · permisivas=0 · anon=0`,
> 145 políticas) + anon 200+`[]` en las 16. **CIERRA ETAPA 5: 34/34 numeradas.** ✅
> `gp_is_project_member` CREADA y CONECTADA el mismo día (helper verbatim de `0004` + rama en las
> 12 `_select` de entidades; §9: 145 políticas, drop+create 1:1; anon 200+`[]` en las 12; evidencia:
> `7-Bitacoras/20261117-helper-gp_is_project_member-rama-select.md`). Evidencia C+D:
> `7-Bitacoras/20261117-aplicacion-bloques-cd-0003-rls-granular.md`.
> El estado del 16-nov queda como historia.
>
> **ESTADO REAL MEDIDO EL 16-NOV-2026** (evidencia: `7-Bitacoras/20261116-auditoria-4-catalogos-gp.md`):
> existen **5 de 12** catálogos del BLOQUE A — `gp_estados_proyecto_c` (5), `gp_tipos_proyecto_c` (6),
> `gp_estados_ejecucion_c` (6), `gp_prioridades_c` (4) y `gp_roles_proyecto_c` (6, creada el 16-nov,
> marcada DEUDA en `0013`) — con RLS activa y el patrón del Hub. Además se creó
> `gp_roles_proyecto_v2_c` (4 roles internacionales owner/manager/member/viewer + alias en
> español), que es el catálogo canónico a partir de ahora.
> (lectura con `user_can_use_app('gestor-proyectos')`, escritura con `is_platform_admin()`).
> La discrepancia de `gp_roles_proyecto_c` queda **disuelta** (no existía y ya se creó limpia). `0007` y `0009`
> ya están reflejados en vivo; `0008` deja de ser necesario. `0004` fue **corregido** para no
> duplicar ni ampliar políticas ⇒ **ya es aplicable**. Por tanto, la secuencia FASE por FASE de
> `6.4` sigue siendo válida, pero debe omitir lo que ya está aplicado (`0001` tablas 1-4, `0007`,
> `0009`) y puede saltar `0008`.
>
> **Responsable:**
> **1) Prerrequisitos de la Etapa 4** (procedimiento exacto en `3.9`): aplicar en
> Supabase, en este orden, los SQL de `3.7-SQL-propuesto-sin-ejecutar/` —
> `20261114_0006a` (registro en `app_catalog`) → `20261114_0005` (columna `orden`)
> → `20261114_0006b` (RLS definitiva de `gestor_unidades`) — y después `0004`
> (v3, cuando toque la capa `gp_*`). Queries de contraste: `5.4` §1.
> **2) Etapa 5 — creación progresiva de tablas:** aplicar la tabla 4
> `gp_prioridades_c` (APROBADA) con el paquete completo
> **`5.5-Paquete-aplicacion-tabla-4-gp_prioridades_c.md`** (consulta previa → SQL
> `0007` → verificaciones V-1..V-8 → criterios exactos → registro). No tocar
> `gp_roles_proyecto_c` (tabla 5, **congelada** por discrepancia — dump de
> contraste y decisiones en `5.4` §3). Tras validar la tabla 4, continuar con la
> tabla 6 `gp_tipos_dependencia_c`.
> **3) Etapa 6 — vinculación de catálogos con la app** (`doc2/6.1`): integración de
> lectura entregada (selector de prioridad ← `gp_prioridades_c` vía servicio con el
> cliente compartido). Para VERLA funcionar en producción: aplicar `0007` (punto 2),
> ejecutar la query de acceso de `6.1` §4 y comprobar el hover/Network según `6.1` §6.
> El resto de catálogos tiene su punto de conexión mapeado y decisiones abiertas
> (`6.1` §7). Nada se declara operativo sin verificación viva.
> **4) Etapa 6.2 — arquitectura de configuración y ciclo de vida** (`doc2/6.2`):
> ✅ **APROBADA** por el responsable (decisiones ratificadas: estado se cambia desde
> la FICHA Resumen, no desde Configuración; historial reutiliza `gp_eventos_auditoria`
> sin tablas nuevas; tipo = clasificación administrativa sin efecto automático en
> EDT/cronograma; resolver `5.4 §3` (roles) de forma no destructiva antes del Paso 3).
> **5) Etapa 6.3 — implementación de clasificación y ciclo de vida** (`doc2/6.3`,
> ✅ ENTREGADA): servicio central `gpCicloVidaService` (núcleo puro probado + única
> vía de escritura = RPC atómica), componentes `TipoProyectoCatalogoSelect` /
> `CicloVidaEstadoChip` / `PanelCicloVidaProyecto`, cableado en creación del
> proyecto, ficha Resumen y Configuración (Clasificación + Estado solo lectura +
> Equipo y accesos con banner de bloqueo), historial en Auditoría, **44/44
> pruebas** del núcleo (módulo 192/194; 2 fallos PRE-existentes de cronograma,
> fuera de alcance) y **3 SQL listos, SIN EJECUTAR**:
> `20261115_0008` (resolución aditiva roles 9↔10 + seed con `permisos jsonb`) →
> `20261115_0009` (seed 6 tipos) → `20261115_0010` (RPCs SECURITY DEFINER
> atómicas). ⚠️ **SUPERADO por 6.4:** la cadena `0006a → 0005 → 0006b → 0004 →
> 0008 → 0009 → 0010` propuesta aquí resultó INCOMPLETA en la auditoría 6.4
> (omitía `0007`, `0001`, `0002`, `0003` y colocaba `0004` antes de sus tablas).
> NO aplicar tal cual: el orden definitivo y el paquete verbatim están en
> `doc2/6.4` §1 y §4.
> **6) Etapa 6.4 — paquete de ejecución en producción** (`doc2/6.4`,
> ✅ ENTREGADO): auditoría íntegra de los 12 SQL (`0006a`, `0005`, `0006b`,
> `0001`, `0007`, `0008`, `0009`, `0002`, `0003`, `0004`, `0010` + `0011`
> opcional): **cero operaciones destructivas sobre datos**; inconsistencias
> resueltas por ORDEN (R-1: `0007` antes de `0002` por el FK de prioridad;
> R-2: `0008` antes de `0003` por `UNIQUE(codigo)`; `0002`/`0003` faltaban en
> TODA secuencia anterior y `0010` §1 aborta sin ellas) y hallazgo R-4
> (bypass de `estado_codigo` por UPDATE directo) mitigado con `0011` opcional.
> PRÓXIMA ACCIÓN DEL RESPONSABLE: aplicar el paquete `6.4` FASE por FASE —
> FASE 0 diagnósticos D-1..D-8 con dumps de respaldo → FASE 1 `0006a` →
> acciones admin del Hub (suscripción + rol) → `0005` → `0006b` → FASE 2
> `0001` → `0007` → `0008` → `0009` → FASE 3 `0002` → `0003` → `0004` →
> FASE 4 `0010` → (`0011` si se decide) — con las verificaciones V de `6.4`
> §5, cada migración envuelta en BEGIN/COMMIT (`6.4` §7) y todo registrado en
> `7-Bitacoras/`. Backfill `0100` y cutover quedan para la Etapa 7.
> **Sin evidencia real pegada en bitácora, nada se marca ✅.**

---

## 4. Numeración reservada (para que el próximo archivo no aparezca suelto)

| Bloque | Tema previsto | Estado |
|---|---|---|
| `4-Creacion-guiada-en-Supabase/` | **EN USO:** las 34 tablas, una por una, ejecutadas por el responsable en el SQL Editor. Arranca en `4.1-Paso-0-Verificar-terreno.md`. | 🟡 en curso |
| `5-Implementacion-y-cutover/` | Plan de cutover: doble escritura, verificación de conteos, retiro de `localStorage`. | ⬜ reservado |
| `6-Integracion-con-el-Hub/` | ETAPA 2D: sesión compartida con el Hub, slug `gestor-proyectos` en `app_catalog`, activación de RLS, resolución de usuario en el Gestor 2. | ⬜ reservado |
| `7-Bitacoras/` | Registro de ejecuciones reales en Supabase (fecha, migración, resultado, rollback). | 🟡 en uso — primer registro: `20261116-auditoria-4-catalogos-gp.md`; último: `20261118-etapa7-fase1-backfill-0100-aplicado.md` |
| `9-Credenciales-y-auditoria/` | **EN USO:** credenciales del Hub (compartidas, luego carta general). `9.1` decisiones · `9.2` ejecución · `9.3` intentos/recuperación. | ✅ creado 19-nov-2026 |

**Nada se crea fuera de estos bloques.** Si aparece un tema nuevo, se crea `N-<Nombre>/` con su `N.1`.

---

## 5. Reglas de la casa (válidas para todo el módulo)

1. **No ejecutar migraciones, DDL, `DROP` ni `TRUNCATE`** sin la palabra **"aplica"** del responsable.
2. **No modificar infraestructura compartida** del Hub (`auth`, `users`, `tenants`, `app_catalog`,
   `user_app_roles`, `gestor_unidades`) sin aprobación explícita y coordinación con las otras apps.
3. **No retirar `localStorage`** ni hacer cutover hasta que la nueva persistencia esté migrada y verificada.
4. **Commit numerado:** `N_HH:MM DD-MM-YYYY_ motivo`. El número continúa el último del repo.
5. **Documento nuevo = número nuevo.** Nunca sobrescribir un documento cerrado: se marca `[SUPERADO]`.

---

## 6. Decisiones que dependen de ti (detalle en `3.6` §8)

1. Slug `gestor-proyectos` en `app_catalog` (sin él, la RLS solo deja pasar al platform admin).
2. Aceptar las 2 columnas aditivas y el `CHECK unit_type` en `gestor_unidades`.
3. ¿Un `admin`/`editor` de la app administra toda la cartera o solo sus proyectos?
4. Confirmar que el Gestor registra personas sin cuenta (`gp_personas.user_id` opcional).
5. Sesión compartida Hub ↔ Gestor 2 (requisito de la ETAPA 2D, no de esta).
6. Bucket de archivos: reusar `resources` con prefijo `gp/<empresa_id>/` o crear uno propio.

---

## 7. Limpieza de datos fijos de cliente (2026-12-08)

Se retiraron del código los conteos fijos de un cliente concreto. Ya no existen en `src/`:

- `countTerritorial || 251` en los pies de paginación de Cronograma, Equipo, Resumen y Sedes:
  el total ahora sale solo de la BD.
- Comentarios que citaban ese número en Agenda, Cronograma, Equipo, Resumen, Sedes y Tareas.
- `crearSemillas251()` y las aserciones por 251 en `organizacionEscritura.test.ts` y
  `organizacionSeguridad.test.ts`: el fixture usa ahora `TOTAL_CATALOGO`.

Detalle y validación: `16-Eliminacion_datos_fijos_de_cliente/1-Diagnostico.md` y `2-Cambios_y_validacion.md`.

En la misma fecha se retiró la rama fija `Mostrando 1–28 de 28 entidades y unidades asignadas`
(las cuatro vistas usan el pie dinámico) y se sustituyó el vocabulario de dominio de un cliente
concreto por terminología genérica en textos visibles y comentarios: sin «DRE», «UGEL»,
«territorial» ni «macrorregión» en etiquetas, botones, tablas, títulos, mensajes ni comentarios.
Se conservan solo los valores de datos persistidos (`tipo_codigo`/`unitType` = `'dre'`/`'ugel'`)
y los nombres de sede que llegan de `gp_sedes`; renombrarlos exige migración de datos.

---

## 8. Retiro de catálogos semilla de cliente (2026-12-08)

Se eliminaron del código los catálogos semilla UGEL/DRE/MINEDU y la única tabla no `gp_` que la
app consumía:

- `mineduUnidades.ts`, `sedesCatalogSeeds.ts` (2 copias), `regionalCoordinationModel.ts` (2 copias)
  y el catálogo EDT fijo de `edtPmbokModel.ts`.
- `territory_ugel_monitoring` y la pestaña «Reporte de Avance UGEL» (`territory-reporter/`).
  El SQL de retiro físico queda como propuesta, sin ejecutar.
- `TENANT_MINEDU_PRINCIPAL`, la migración del storage legado y las listas de personas/cargos fijos.

Reportes se alimenta ahora de `gp_nodos_edt`; las regiones y sus responsables, de `gp_sedes`.
Detalle y validación: `17-Retiro_catalogos_semilla_cliente/`.
