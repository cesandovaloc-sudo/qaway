export { validateCronogramaItem, type CronogramaItemPayload, type ValidationResult } from './cronograma.schema';
export { validateTareaPayload, type TareaPayload } from './tareas.schema';
export { validateIntegrantePayload, type IntegrantePayload } from './equipo.schema';
export { validateAgendaItem, type AgendaItemPayload } from './agenda.schema';
export { validateSedePayload, type SedePayload } from './sedes.schema';
export { validateReporteSedePayload, type ReporteSedePayload } from './reportes.schema';
export { validateConfiguracionCronograma, type ConfiguracionCronogramaPayload } from './configuracion.schema';

import { validateAgendaItem } from './agenda.schema';
import { validateConfiguracionCronograma } from './configuracion.schema';
import { validateCronogramaItem } from './cronograma.schema';
import { validateIntegrantePayload } from './equipo.schema';
import { validateReporteSedePayload } from './reportes.schema';
import { validateSedePayload } from './sedes.schema';
import { validateTareaPayload } from './tareas.schema';

/**
 * Registro maestro que garantiza cobertura 100% de módulos en `src/modules/`.
 * Si se crea un módulo nuevo de negocio, debe registrarse aquí (validado por `moduleCoverage.test.ts`).
 */
export const MODULE_VALIDATORS = {
  agenda: validateAgendaItem,
  configuracion: validateConfiguracionCronograma,
  cronograma: validateCronogramaItem,
  equipos: validateIntegrantePayload,
  reportes: validateReporteSedePayload,
  resumen: validateCronogramaItem,
  sedes: validateSedePayload,
  tareas: validateTareaPayload,
} as const;

export const VALIDATION_EXEMPT_MODULES = new Set<string>(['modulo-modelo']);
