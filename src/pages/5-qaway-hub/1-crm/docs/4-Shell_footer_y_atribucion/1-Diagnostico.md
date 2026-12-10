# 1. Diagnóstico — Shell, footer y atribución (CRM)

**Fecha:** 2026-12-03
**Alcance:** solo `src/pages/5-qaway-hub/1-qawayLab-CRM/`.
**Marco:** `docs/13-Estandar_creacion_apps_hub/2-Plan_de_accion.md` §3 y
`docs/13-Estandar_creacion_apps_hub/3-Cambios_y_validacion.md` (checklist).

## Hallazgos reales en código

| # | Incumplimiento | Evidencia |
|---|---|---|
| 1 | Sangrías desiguales entre módulos | `CRMPage.jsx` ponía `p-6 md:p-8` en el lienzo, pero `TareasView.jsx` y `AutomatizacionesView.jsx` añadían `max-w-7xl mx-auto` y `ConfiguracionView.jsx` añadía `max-w-4xl`/`max-w-3xl`: un módulo quedaba centrado y estrecho y otro pegado al borde. `CampaignsView.jsx` no declaraba `w-full min-w-0`. |
| 2 | Mensajes sin cabecera | `WhatsAppInboxView.jsx` no importaba ni renderizaba `ModuleHeader` (tampoco en su estado vacío). |
| 3 | Footer oficial ausente | Solo `ModuloModeloView.tsx` tenía un `<footer>` propio ("Mostrando 0–0 de 0 registros"); los otros 9 módulos no tenían footer. |
| 4 | Sidebar sin atribución | La zona inferior de `CRMPage.jsx` terminaba en `Configuración` sin la leyenda institucional. |

## Causa raíz

Cada vista replicaba su propio contenedor (padding, `max-width`, `mx-auto`) y no
existía un footer compartido: la app no tenía una única fuente de shell ni de pie,
así que cada módulo heredaba una sangría distinta y el pie se escribió solo en
uno. La corrección es estructural: un contenedor compartido, un footer compartido
y una atribución única en el sidebar.
