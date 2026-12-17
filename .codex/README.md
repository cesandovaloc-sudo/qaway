# Configuración multi-herramienta (Codex CLI / OpenCode / FreeBuff)

Las reglas maestras del proyecto viven en `AGENTS.md`, los agentes canónicos en `.agents/agents/`, los hooks en `.agents/hooks/` y las skills en `C:\Users\csand\.agents\skills\`.

## Agentes disponibles
- `.agents/agents/`: `orchestrator`, `business-logic`, `ui-layout-guard`, `frontend-ts`, `qa-visual-check`.
- `.codex/agents/`: `e2e-runner` (agente piloto en Codex para rutas funcionales Playwright con consumo mínimo de tokens).

## Skills clave para pruebas y auditoría
- `qaway-app-bootstrap` — Saneamiento completo de una app
- `qaway-validation-gate` — Consultas, RLS y rendimiento
- `realistic-load-test` — Capacidad y pruebas de carga k6
- `security-audit` — Auditoría de seguridad con informe
- `supabase-postgres-best-practices` — Revisión SQL y esquema

## Hooks disponibles en `.agents/hooks/`
1. `1-guard-git-build.mjs` — Bloquea comandos destructivos de Git y `npm run build`.
2. `2-guard-ui-layout.mjs` — Bloquea rutas protegidas, `text-[9|10|11px]`, `@ts-ignore`, `font-mono`, `text-xs` fuera de `.badge` y `alert/confirm/prompt` en `3-academy`.
3. `3-guard-supabase-sql.mjs` — Controla operaciones SQL sobre Supabase.
4. `4-guard-anti-loop.mjs` — Corta bucles repetitivos en comandos.

## FreeBuff (Desktop / CLI)
FreeBuff lee automáticamente `AGENTS.md` de la raíz y las skills bajo demanda desde `C:\Users\csand\.agents\skills\`.
Para activar los bloqueos automáticos en FreeBuff Desktop, registra en **Settings > Hooks** los 4 scripts de `.agents/hooks/` (no editar `.freebuff/project-id` ni `.freebuff/.gitignore`).
