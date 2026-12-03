export { type ValidationResult } from './result';
export { validateLeadPayload, leadSchema, type LeadPayload } from './leads.schema';
export { validatePipelinePayload, pipelineSchema, type PipelinePayload } from './pipeline.schema';
export { validateClientePayload, clienteSchema, type ClientePayload } from './clientes.schema';
export {
  validateAutomatizacionPayload,
  automatizacionSchema,
  type AutomatizacionPayload,
} from './automatizaciones.schema';
export { validateTareaPayload, tareaSchema, type TareaPayload } from './tareas.schema';
export { validateMensajePayload, mensajeSchema, type MensajePayload } from './mensajes.schema';
export { validateCampaignPayload, campaignSchema, type CampaignPayload } from './campaigns.schema';
export {
  validateConfiguracionPayload,
  configuracionSchema,
  type ConfiguracionPayload,
} from './configuracion.schema';
export { validateResumenFilter, resumenFilterSchema, type ResumenFilterPayload } from './resumen.schema';

import { validateAutomatizacionPayload } from './automatizaciones.schema';
import { validateCampaignPayload } from './campaigns.schema';
import { validateClientePayload } from './clientes.schema';
import { validateConfiguracionPayload } from './configuracion.schema';
import { validateLeadPayload } from './leads.schema';
import { validateMensajePayload } from './mensajes.schema';
import { validatePipelinePayload } from './pipeline.schema';
import { validateResumenFilter } from './resumen.schema';
import { validateTareaPayload } from './tareas.schema';

/**
 * Registro maestro que garantiza cobertura 100% de módulos en `src/modules/`.
 * Si se crea un módulo de negocio nuevo, debe registrarse aquí (lo valida
 * `src/tests/moduleCoverage.test.ts`).
 */
export const MODULE_VALIDATORS = {
  resumen: validateResumenFilter,
  leads: validateLeadPayload,
  pipeline: validatePipelinePayload,
  clientes: validateClientePayload,
  automatizaciones: validateAutomatizacionPayload,
  tareas: validateTareaPayload,
  mensajes: validateMensajePayload,
  campaigns: validateCampaignPayload,
  configuracion: validateConfiguracionPayload,
} as const;

export type ModuleValidatorKey = keyof typeof MODULE_VALIDATORS;

/** Solo `modulo` queda exento: es la plantilla interna sin payload de negocio. */
export const VALIDATION_EXEMPT_MODULES = new Set<string>(['modulo']);
