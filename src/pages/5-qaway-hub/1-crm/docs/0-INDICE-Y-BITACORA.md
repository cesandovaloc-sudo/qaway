# 0. Índice y Bitácora — `1-qawayLab-CRM/docs/`

Carpeta de documentación del módulo CRM. Sigue el estándar correlativo
(`N-Nombre_corto_del_tema` + archivos `1-Diagnostico.md`, `2-Plan_de_accion.md`,
`3-Cambios_y_validacion.md`). Sin archivos sueltos.

## Iniciativas

| # | Carpeta | Tema | Estado |
|---|---------|------|--------|
| 1 | `1-Correccion_tabla_campaigns/` | Renombrar `public.campaigns` → `public.crm_campaigns` | **[EJECUTADO Y VALIDADO] 2026-12-02** — BD: crm_campaigns/tabla_vieja=NULL; migración en `supabase/migrations/20261202120000_...sql`; typecheck OK; grep OK |
| 2 | `2-Modulo_compartido_agentes/` | Capa compartida de agentes IA (`shared/agents` + `services/agents`) e integración por fases en CRM | **[FASES 1 y 2 VALIDADAS] 2026-12-02** — `useTenantAgent` + `ragBridge` + `AsistenteIAView` + Edge Function `agent-run`; typecheck OK; grep OK; pendiente `supabase functions deploy agent-run` |
| 3 | `3-Saneamiento_estructural_estandar/` | Saneamiento del CRM frente al estándar (`docs/13-Estandar.../2-Plan_de_accion.md` §1) | **DOCUMENTADO 2026-12-02** — diagnóstico: NO cumple (estructura, shell monolítico, config hardcodeada, frontera violada, Oswald mezclado, sin validations/tests). Plan por fases. Ejecución **pendiente** de "aplica" y decisiones R2/R3/R4 |
| 4 | `4-Shell_footer_y_atribucion/` | `WorkspaceShell`, `ModuleFooter`, `ModuleHeader` en Mensajes y leyenda del sidebar (§3.1) | **[EJECUTADO] 2026-12-03** — 10/10 módulos con footer; `max-w-*` retirados; typecheck CRM/base 0 errores; 7/7 pruebas; pendiente revisión visual y commit global |
| 5 | `5-Tipografia_escala_unica/` | Escala tipográfica única: mínimo 12 px y peso máximo 800 en todo el CRM | **[EJECUTADO] 2026-12-03** — 167 tamaños <12 px y 11 `font-black` normalizados; 0 restantes; typecheck 0 errores; 7/7 pruebas |
| 6 | `6-Estandarizacion_integral/` | Estandarización integral según `docs/13-Estandar...` §3 (estructura, views/, viewMode, services/, validaciones, ModuleHeader, tokens, barrido) | **[EJECUTADO] 2026-12-03** — renombrados 3 archivos; 10 views/ creadas; adapter movido; validaciones conectadas; typecheck 0; 7/7 pruebas |
| 7 | `7-Estandarizacion_DB_Supabase/` | Estandarización DB/Supabase CRM (prefijo crm_, empresa_id NOT NULL, columnas estándar, trigger, RLS estricto, índices) | **[EJECUTADO Y VALIDADO 2026-12-03]** — SQL aplicado en Supabase; migración `supabase/migrations/20261203130000_crm_estandarizacion_db.sql`; frontend actualizado a crm_leads/empresa_id; typecheck 0; 7/7 pruebas |

## Regla

Toda nueva corrección/migración/auditoría/implementación del CRM crea su subcarpeta
numerada aquí. Sin archivos sueltos.