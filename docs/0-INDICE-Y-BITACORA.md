# 0. Índice y Bitácora General — `docs/`

Carpeta `docs/` en la raíz del proyecto. **Versionada en git** (dejó de estar ignorada el 2026-12-10; ver `.gitignore`).

Cada iniciativa vive en su propia subcarpeta numerada `N-Nombre_corto_del_tema`.
No se dejan archivos sueltos en la raíz de `docs/`.

## Convención de carpetas de documentación

| Ubicación | Contenido | Cuándo se usa |
|---|---|---|
| `docs/` (raíz) | Iniciativas transversales, estándares, reglas, decisiones | Cuando el tema cruza varios módulos |
| `src/pages/<módulo>/docs/` | Documentación de ese módulo: `README.md`, `APP-IMPLEMENTACION.md`, `bitacora.md` + `.gitignore` con filtros de credenciales | Cuando el tema pertenece a un módulo |

- **Único nombre válido: `docs/`.** No se usa `_docs/` (unificado el 2026-12-10).
- Vite nunca compila `.md` de `src/` a `dist/`: documentar junto al código no cuesta nada en producción.
- Prohibido dejar `.md` sueltos en la raíz de un módulo y prohibido alojar documentación interna en `public/`.

## Iniciativas registradas

| # | Ubicación | Tema | Estado |
|---|-----------|------|--------|
| 1 | `src/pages/5-qaway-hub/1-crm/docs/1-Correccion_tabla_campaigns/` | Renombrar `public.campaigns` → `public.crm_campaigns` (CRM) | **[EJECUTADO Y VALIDADO] 2026-12-02** — BD OK; migración en `supabase/migrations/20261202120000_...sql` |
| 2 | `src/pages/5-qaway-hub/1-crm/docs/2-Modulo_compartido_agentes/` | Capa compartida de agentes IA + integración planeada en CRM | **DOCUMENTADO 2026-12-02** — capa base validada; integración CRM pendiente |
| 3 | `src/pages/5-qaway-hub/1-crm/docs/3-Saneamiento_estructural_estandar/` | Saneamiento estructural del CRM vs. estándar | **DOCUMENTADO 2026-12-02** — NO cumple; plan por fases |
| 4 | `docs/15-Estandarizacion_tabla_clientes_hub/` | `public.customers` como tabla maestra + hardening `anon` en Inventario | **[EJECUTADO Y VALIDADO] 2026-12-04** — `anon_privileges: []` |
| 5 | `docs/17-Rediseno_Web_V2/` | Rediseño Web v2: tokens azules encapsulados (`.qw-v2`) y migración de la web pública naranja → azul | **EN CURSO 2026-12-10** — v2 aislada y validada; migración por página en ejecución |
| 6 | `docs/19-Qaway_Visual_Docs/` | MVP local de instructivos visuales (Playwright + Jinja2 + python-docx + FFmpeg) | **[VALIDADO] 2026-12-13** — 5 pasos reales, HTML/PDF/DOCX/MP4 e incremental comprobados |
| 7 | `src/pages/5-qaway-hub/16-Creador de Isntructivos/docs/1-Integracion_React_motor/` | Panel React de Qaway Visual Docs conectado al motor local (`/hub/visual-docs`) | **[VALIDADO] 2026-12-13** — 7 vistas, ejecución real, DOCX/MP4/capturas reales e incremental comprobado |
| 8 | `docs/24-Endurecimiento_seguridad_core_tenants_y_logos/` | Endurecimiento `core_tenants` (trigger columnas sensibles) + RLS `storage.objects` logos | **[EJECUTADO Y VALIDADO] 2026-12-17** — migracion `20261217180000_core_tenants_and_logos_rls_hardening.sql`; pendiente acad_covers, acad_resources, products |
| 9 | `docs/25-Endurecimiento_Storage_acad_y_products/` | Endurecimiento Storage acad_covers, acad_resources, products (tenant scoping) | **[EJECUTADO Y VALIDADO] 2026-12-17** — migracion `20261217190000_storage_other_policies_hardening.sql` |

## Documentación de páginas web

Las páginas estáticas documentan dentro de su propia carpeta (`src/pages/<página>/docs/`):

- `src/pages/1-inicio/docs/`
- `src/pages/6-recursos/docs/`
- `src/pages/7-blog/docs/`
- `src/pages/8-landings/8-desarollo web/docs/`
- `src/pages/auth/docs/`

## Subcarpetas del sistema (no iniciativas)

`1-core/`, `2-rules/`, `4-agents/`, `5-workflows/`, `6-memory/`, `7-security/`, `8-modulos/`,
`9-Skills_ubicacion_unica/`, `10-Orden_carpetas_hub/`, `11-Soluciones_incidentes_hub/`,
`13-Estandar_creacion_apps_hub/`, `14-Motor_Remotion_Creador_Contenido/`,
`15-Estandarizacion_tabla_clientes_hub/`, `16-Unificacion_Academy_Supabase_Central/`,
`decisions/`, `integrations/`

## Historial de saneamiento documental

**2026-12-10** — Unificación a `docs/`:

- `_docs/` → `docs/` en `6-recursos`, `7-blog`, `auth`, `8-landings/8-desarollo web`.
- `doc/` (singular, 9 archivos sueltos) disuelto y clasificado:
  - `orquestacion_multiagente.md` → `docs/4-agents/`
  - 5 pautas del Gestor de Proyectos → `src/pages/5-qaway-hub/4-gestor_proyectos/docs/20-Pautas_historicas_migradas/`
  - pauta RAG → `src/pages/5-qaway-hub/10-rag-hub/docs/5-Busqueda_criterios_rag/`
  - bitácora Yape (Inventi Pro) → `src/pages/5-qaway-hub/8-inventario/docs/3-Bitacoras_previas/`
- Archivos sueltos de `docs/` reclasificados:
  - `inicio-copy-plan-editable.md` → `docs/8-modulos/1-inicio/`
  - `plan_mejora_copys_estudio.md`, `resumen_cambios_estudio.md` → `docs/8-modulos/2-estudio/`
  - `sistemas-desplegables-editable.md` → `docs/8-modulos/3-sistemas-digitales/`
  - `fase_b_accesos_por_rol_supabase.md` → `docs/7-security/`
- `.gitignore`: se retiró `docs/` (bloqueaba en silencio la documentación nueva estando ya trackeada) y se corrigió la ruta muerta de `13-Gestor_Proyectos` por `4-gestor_proyectos`, excluyendo archivo histórico y credenciales.

## Regla

Toda nueva corrección, migración, auditoría o implementación crea su subcarpeta numerada
dentro del `docs/` del módulo correspondiente, y se registra aquí si es transversal.
Sin archivos sueltos.
