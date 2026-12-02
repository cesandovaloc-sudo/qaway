# Gestor de Proyectos 2 · Qaway Lab

## Propósito y Alcance
Módulo integral de Gestión de Proyectos Regionales (MINEDU · Dotación 2027) para seguimiento y coordinación territorial.
Incluye arquitectura de shell maestro persistente con Sidebar unificado, Topbar institucional con roles (Coordinador General / Gestora Territorial) y Canvas keep-alive.

## Mapeo de Enrutamiento y Slugs Canónicos
Cada módulo del gestor cuenta con su propio slug canónico en la URL bajo el prefijo `/gestor_proyectos` (sin `/hub`) para navegación directa e historial:
* `/gestor_proyectos/resumen`: Resumen del proyecto y métricas clave.
* `/gestor_proyectos/proyecto`: Cronograma maestro y perspectiva de Proyecto.
* `/gestor_proyectos/sedes`: Cronograma territorial y perspectiva de Sedes.
* `/gestor_proyectos/tareas`: Bandeja de tareas y tableros operativos.
* `/gestor_proyectos/componentes`: Componentes rectores e hitos (alias: `/hitos`).
* `/gestor_proyectos/reuniones`: Coordinación de reuniones, agenda, calendario y traslados.
* `/gestor_proyectos/reportes`: Reporteador territorial y analítica.
* `/gestor_proyectos/equipo`: Gestión de equipo técnico y usuarios regionales (alias: `/usuarios`).
* `/gestor_proyectos/actas`: Registro de actas y acuerdos (alias: `/actas-acuerdos`).
* `/gestor_proyectos/configuracion`: Configuración del sistema.

## Arquitectura y Reglas Técnicas
* **Keep-Alive**: Los lienzos permanecen montados en el DOM (`qm-pane` / `qm-pane-active` con `display: none`) para evitar parpadeos y preservar el estado vivo de filtros y vistas secundarias.
* **React Router v7**: Enrutamiento relativo y sincronizado con `location.pathname` y `localStorage`.
* **Candado Visual**: Respeto absoluto a la paleta institucional Slate/Navy, tokens tipográficos y diseño ergonómico aprobado.
* **Sistema Universal de Columnas, Filtros y Ordenamiento (`src/shared/table-engine`)**:
  - Modelo declarativo inspirado en Notion y Excel. Las columnas definen sus propiedades (`ColumnDef`), deduciendo automáticamente opciones de filtrado, operadores válidos y modos de orden.
  - Tipos soportados: `text`, `select`, `multiSelect`, `person`, `date`, `dateRange`, `number`, `percent`, `processState`, `relation`, `boolean`.
  - Jerarquía: Conserva la estructura de árbol (hijos bajo su padre) tanto en ordenamiento como en filtrado (preservando ancestros como contexto).
  - Componentes universales: `ColumnHeader`, `ColumnHeaderMenu`, `TableEngineStatus`, y hook `useTableEngine`.
  - Integrado de manera transversal en: Cronograma Gantt, Actas y Acuerdos, Directorio de Usuarios/Equipo, Reporteador Territorial, Resumen de Proyecto, Reuniones y Tareas.

## 🛡️ PROTOCOLO OBLIGATORIO: FASE E — DESVINCULACIÓN CONTROLADA (BLINDAJE MAESTRO)

Queda TERMINANTEMENTE PROHIBIDO que cualquier agente modifique, reemplace o destruya el módulo Sedes (`SedesView.tsx` / perspectiva territorial) o altere el shell maestro de navegación bajo pretexto de "desvincular", "desacoplar" o "optimizar".

El módulo Sedes debe conservar su estructura visual oficial completa (Gantt territorial, barras, celdas de fechas, avances y entregables), cargando sus propios datos territoriales limpios sin generar mezclas ni cargas cruzadas con el módulo Proyecto.

### Reglas Estrictas de la Fase E:
1. **Partir de un módulo nuevo ya validado:**
   - La copia literal debe haber pasado la comparación visual y funcional previa.
   - El módulo original de referencia permanece 100% INTACTO.

2. **Desacoplar ÚNICAMENTE el módulo nuevo:**
   - Desacoplar SOLO el contenido y la fuente de datos, JAMÁS la interfaz visual ni el cascarón.
   - Sustituir gradualmente sus imports, servicios, tipos y datos compartidos.
   - Crear versiones propias dentro de la carpeta del nuevo módulo cuando sea necesario.
   - Mantener la misma interfaz visual, funcional y ergonómica.

3. **No modificar módulos protegidos:**
   - Prohibido reemplazar vistas existentes (`SedesView`, `CronogramaGanttView`, `EquipoView`, etc.).
   - Prohibido cambiar componentes originales o inyectar vistas planas no autorizadas.
   - Prohibido alterar rutas, navegación del Sidebar, estilos globales o servicios compartidos sin autorización explícita.
   - Prohibido usar la desvinculación como excusa para rediseñar.

4. **Cambios permitidos en el nuevo módulo:**
   - Datos del dominio nuevo.
   - Servicios propios de base de datos.
   - Columnas y etiquetas específicas.
   - Permisos y roles.
   - Acciones específicas del panel.
   - Tipos y estados internos del módulo nuevo.

5. **Validación obligatoria previa:**
   - Comparar módulo original y módulo nuevo lado a lado.
   - Ejecutar `npx tsc --noEmit` (0 errores).
   - Ejecutar `npx vite build` (build exitoso).
   - Verificar estados de carga, vacío, error, responsive e interacciones.
   - Revisar `git diff` exhaustivamente para confirmar que los cambios están 100% limitados al módulo nuevo y a la integración autorizada.

## 🔒 Regla de Cobertura Transversal Obligatoria (100% de Módulos)
* **Prohibido aplicar cambios transversales por muestras o ejemplos:** Toda capa común (`src/validations/`, `src/config/`, `src/shared/`, `src/tests/`, `SaveHistoryToolbar`, `useModoSync`, reglas de rutas o CSS scoped) aplica **automáticamente al 100% de las carpetas en `src/modules/`** (excepto plantillas explícitas como `modulo-modelo`).
* **Inventario automático previo:** Antes de planificar o ejecutar un cambio transversal, el agente **DEBE** listar `src/modules/` completo y cubrir cada módulo sin omitir ninguno.
* **Candado en tests:** Todo módulo nuevo de negocio creado en `src/modules/` debe quedar registrado en `MODULE_VALIDATORS` (`src/validations/index.ts`); `src/tests/moduleCoverage.test.ts` verifica automáticamente que no falte ninguno.


