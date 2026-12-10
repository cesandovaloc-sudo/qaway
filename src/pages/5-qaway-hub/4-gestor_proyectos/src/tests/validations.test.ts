import { describe, expect, it } from 'vitest';
import {
  validateAgendaItem,
  validateConfiguracionCronograma,
  validateCronogramaItem,
  validateIntegrantePayload,
  validateReporteSedePayload,
  validateSedePayload,
  validateTareaPayload,
} from '../validations';

describe('validations schemas', () => {
  it('valida elemento de cronograma correcto y rechaza fechas invertidas o avance fuera de rango', () => {
    const ok = validateCronogramaItem({
      id: 'comp-1',
      name: '  Componente 1  ',
      start: '2027-01-10',
      end: '2027-02-15',
      progress: 45,
    });
    expect(ok).toEqual({
      ok: true,
      data: {
        id: 'comp-1',
        name: 'Componente 1',
        start: '2027-01-10',
        end: '2027-02-15',
        progress: 45,
      },
    });

    const bad = validateCronogramaItem({
      id: '',
      name: '   ',
      start: '2027-05-01',
      end: '2027-04-01',
      progress: 120,
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.length).toBe(4);
    }
  });

  it('valida tarea y rechaza título vacío o fecha inválida', () => {
    expect(validateTareaPayload({ title: 'Revisar acta', due: '2027-03-01' }).ok).toBe(true);
    const bad = validateTareaPayload({ title: '', due: '01/03/2027' });
    expect(bad.ok).toBe(false);
  });

  it('valida integrante de equipo y rechaza email inválido o falta de sede', () => {
    expect(
      validateIntegrantePayload({
        id: 'u-1',
        nombreCompleto: 'Ana Torres',
        email: 'ana@qaway.pe',
        sedeId: 'sede-1',
      }).ok,
    ).toBe(true);

    const bad = validateIntegrantePayload({
      id: 'u-1',
      nombreCompleto: '',
      email: 'correo-malo',
      sedeId: '',
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.errors.length).toBe(3);
    }
  });

  it('valida agenda, sedes, reportes y configuracion', () => {
    expect(validateAgendaItem({ id: 'ag-1', name: 'Comité semanal', start: '2027-02-01', end: '2027-02-02' }).ok).toBe(true);
    expect(validateAgendaItem({ id: '', name: '' }).ok).toBe(false);

    expect(validateSedePayload({ name: 'Sede Huancayo', unitType: 'operativa' }).ok).toBe(true);
    expect(validateSedePayload({ name: '', unitType: 'otra' }).ok).toBe(false);

    expect(validateReporteSedePayload({ id: 'rep-1', name: 'Sede Regional Norte', progress: 80 }).ok).toBe(true);
    expect(validateReporteSedePayload({ id: '', name: '', progress: 150 }).ok).toBe(false);

    expect(validateConfiguracionCronograma({ modoSincronizacionCronograma: 'manual' }).ok).toBe(true);
  });
});
