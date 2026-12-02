import { describe, expect, it } from 'vitest';
import {
  buildElementDetailUrl,
  isElementDetailPath,
  resolveModuleFromPath,
} from '../config/routes';

describe('config/routes', () => {
  it('construye URLs de ficha sin el prefijo gantt', () => {
    const url = buildElementDetailUrl('comp-1');
    expect(url).toBe('/hub/gestor_proyectos/proyecto/elemento/comp-1');
    expect(url).not.toContain('/gantt/');
  });

  it('reconoce rutas de ficha canónicas y legadas', () => {
    expect(isElementDetailPath('/hub/gestor_proyectos/proyecto/elemento/comp-1')).toBe(true);
    expect(isElementDetailPath('/hub/gestor_proyectos/proyecto/gantt/elemento/comp-1')).toBe(true);
    expect(isElementDetailPath('/hub/gestor_proyectos/proyecto')).toBe(false);
  });

  it('resuelve slugs canónicos a su ModuleKey', () => {
    expect(resolveModuleFromPath('/hub/gestor_proyectos/tareas')).toBe('tareas2');
    expect(resolveModuleFromPath('/hub/gestor_proyectos/reuniones')).toBe('reuniones2');
    expect(resolveModuleFromPath('/hub/gestor_proyectos/sedes')).toBe('sedes');
  });
});
