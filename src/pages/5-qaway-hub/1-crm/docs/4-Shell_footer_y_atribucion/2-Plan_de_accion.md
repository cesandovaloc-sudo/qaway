# 2. Plan de acción — Shell, footer y atribución (CRM)

**Fecha:** 2026-12-03
**Estado:** aprobado por el usuario ("si") y aplicado en el mismo cierre.

## Piezas compartidas (únicas)

1. `src/shared/shell/WorkspaceShell.tsx`: contenedor único con el padding
   `px-5 md:px-8 py-6`, `w-full min-w-0` y `gap-6`. Usado en `CRMPage.jsx`
   alrededor del `AnimatePresence`, de modo que el 100% de los módulos se
   renderiza dentro del mismo contenedor (sin copias por módulo).
2. `src/shared/shell/ModuleFooter.tsx`: footer funcional `<footer className="footer">` con
   izquierda `Mostrando X–Y de Z {label}` y derecha las acciones del módulo;
   `sticky bottom-0`, fondo translúcido y resguardo derecho `pr-24 md:pr-32`
   frente a los dos botones flotantes (IA y Chatbot).
3. `src/shared/table-engine/exportCsv.ts`: `exportRowsToCsv()` para las acciones
   `Exportar` (sin dependencias nuevas).
4. `src/shared/styles/crm.css`: tokens `.footer` para `data-mode="oscuro"` y
   `data-mode="contraste"` bajo `.crm-v1`.

## Adopción por módulo (10/10)

| Módulo | Contador | Acciones del footer |
|---|---|---|
| Resumen | `filteredLeads` / `leads` | Exportar CSV |
| Pipeline | tarjetas visibles / `leads` | Ver Detalle / Cerrar detalle |
| Leads | `filteredLeads` / `leads` | Exportar CSV |
| Clientes | `filteredClients` / `clientsList` | Cerrar detalle (si abierto) + Exportar |
| Tareas | `filteredTasks` / `tasks` | Nueva Tarea (movido del cuerpo al pie) |
| Automatizaciones | `flows` | Exportar CSV |
| Campañas | `displayCampaigns` | Exportar CSV |
| Mensajes | `leads` (conversaciones) | Exportar conversación |
| Configuración | 5 paneles | Guardar cambios (movido de la cabecera al pie) |
| Módulo Modelo | 0 campos | Módulo listo + Agregar Componente (CTA movido del lienzo) |

## Otros cambios

- `CRMPage.jsx`: leyenda `Sistema creado por Qaway Lab · Derechos reservados`
  bajo `Configuración`, solo en sidebar expandido, con variante oscura.
- Mensajes: `ModuleHeader` (también en el estado vacío) y alto del lienzo
  `calc(100dvh-310px)` para que entren cabecera y pie.
- Se eliminaron `max-w-7xl mx-auto`, `max-w-4xl` y `max-w-3xl` de los módulos.

## Fuera de alcance

- GP (`13-Gestor_Proyectos`, `11-gestor-de-proyectos`) no se toca.
- No hay build ni commit; `docs/` sigue en `.gitignore`.
