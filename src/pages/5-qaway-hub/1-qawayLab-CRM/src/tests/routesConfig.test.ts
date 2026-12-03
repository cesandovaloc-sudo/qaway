import { describe, expect, it } from 'vitest';
import {
  buildModulePath,
  isModulePath,
  resolveModuleFromPath,
} from '../config/routes';

describe('config/routes', () => {
  it('construye la ruta canónica de cada módulo', () => {
    expect(buildModulePath('resumen')).toBe('/hub/crm/resumen');
    expect(buildModulePath('pipeline')).toBe('/hub/crm/pipeline');
    expect(buildModulePath('mensajes')).toBe('/hub/crm/mensajes');
    expect(buildModulePath('campaigns')).toBe('/hub/crm/campaigns');
  });

  it('resuelve slugs canónicos desde la URL', () => {
    expect(resolveModuleFromPath('/hub/crm/leads')).toBe('leads');
    expect(resolveModuleFromPath('/hub/crm/clientes/')).toBe('clientes');
    expect(resolveModuleFromPath('/hub/crm/configuracion')).toBe('configuracion');
  });

  it('resuelve pestañas y enlaces antiguos sin romper accesos', () => {
    expect(resolveModuleFromPath('/hub/crm?tab=dashboard')).toBe('resumen');
    expect(resolveModuleFromPath('/hub/crm#kanban')).toBe('pipeline');
    expect(resolveModuleFromPath('/hub/crm/whatsapp')).toBe('mensajes');
    expect(resolveModuleFromPath('/hub/crm/reportes')).toBe('campaigns');
  });

  it('no trata la raíz ni la shell como módulo', () => {
    expect(resolveModuleFromPath('/hub/crm')).toBeNull();
    expect(resolveModuleFromPath('/hub/crm-shell')).toBeNull();
    expect(isModulePath('/hub/crm/leads')).toBe(true);
  });
});
