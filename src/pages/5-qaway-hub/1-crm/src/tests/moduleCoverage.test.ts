import { describe, expect, it } from 'vitest';
import { MODULE_VALIDATORS, VALIDATION_EXEMPT_MODULES } from '../validations';

const moduleViews = import.meta.glob('../modules/*/*.{jsx,tsx}');

describe('moduleCoverage', () => {
  it('garantiza que todo módulo real en src/modules/ tenga su validador en src/validations/', () => {
    const moduleFolders = [
      ...new Set(Object.keys(moduleViews).map((filePath) => filePath.split('/')[2])),
    ].filter((name): name is string => Boolean(name) && !VALIDATION_EXEMPT_MODULES.has(name));

    const registered = new Set(Object.keys(MODULE_VALIDATORS));
    const missing = moduleFolders.filter((name) => !registered.has(name));

    // Sin esto, un glob roto daría verde sin revisar ningún módulo.
    expect(moduleFolders.length).toBe(registered.size);
    expect(missing).toEqual([]);
  });
});
