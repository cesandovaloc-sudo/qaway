import { describe, expect, it } from 'vitest';
import { MODULE_VALIDATORS } from '../validations';

describe('validations', () => {
  it('acepta un payload válido por módulo', () => {
    const validPayloads: Record<keyof typeof MODULE_VALIDATORS, unknown> = {
      resumen: { timeRange: '30d', role: 'management' },
      leads: { name: 'Ada Lovelace', whatsapp: '+51 999 888 777', status: 'new' },
      pipeline: { leadId: 'lead-1', stage: 'propuesta', position: 2 },
      clientes: { name: 'Estudio Digital', contact: '+51 999 888 777', status: 'activo' },
      automatizaciones: { name: 'Auto respuesta', trigger: 'mensaje', enabled: true },
      tareas: { title: 'Llamar hoy', dueDate: '2026-12-04', status: 'pendiente' },
      mensajes: { to: '+51 999 888 777', type: 'text', text: 'Hola' },
      campaigns: { name: 'Qaway Lab_Ventas', status: 'Activa', budget: 450 },
      configuracion: { companyName: 'Qaway Lab E.I.R.L.', currency: 'PEN', timezone: 'America/Lima' },
    };

    for (const [module, payload] of Object.entries(validPayloads)) {
      const result = MODULE_VALIDATORS[module as keyof typeof MODULE_VALIDATORS](payload);
      expect(result.valid, `${module} rechazó un payload válido: ${result.errors.join(', ')}`).toBe(true);
      expect(result.errors).toEqual([]);
    }
  });

  it('rechaza payloads incompletos o con valores fuera de catálogo', () => {
    const invalidPayloads: Record<keyof typeof MODULE_VALIDATORS, unknown> = {
      resumen: { timeRange: 'todos' },
      leads: { name: '', whatsapp: 'abc' },
      pipeline: { leadId: '', stage: 'etapa-inventada' },
      clientes: { name: 'Estudio Digital' },
      automatizaciones: { name: 'Auto respuesta', trigger: 'otro', enabled: 'sí' },
      tareas: { title: '', dueDate: '' },
      mensajes: { to: 'abc', type: 'fax' },
      campaigns: { name: '', status: 'archivada' },
      configuracion: { companyName: '', currency: 'BTC' },
    };

    for (const [module, payload] of Object.entries(invalidPayloads)) {
      const result = MODULE_VALIDATORS[module as keyof typeof MODULE_VALIDATORS](payload);
      expect(result.valid, `${module} aceptó un payload inválido`).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    }
  });
});
