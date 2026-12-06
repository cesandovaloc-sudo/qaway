import { describe, expect, it, vi } from 'vitest';
import { upsertEquipoIntegrantesInSupabase } from '../services/gestorEquipoService';

vi.mock('../services/supabaseClient', () => ({
  supabase: null,
}));

describe('gestorEquipoService', () => {
  it('retorna true cuando no hay integrantes pendientes', async () => {
    await expect(upsertEquipoIntegrantesInSupabase([])).resolves.toBe(true);
  });

  it('retorna false de forma segura si no hay cliente Supabase activo', async () => {
    await expect(
      upsertEquipoIntegrantesInSupabase([
        {
          id: 'u-1',
          codigo: 'USR-1',
          nombre: 'Ana',
          apellidos: 'Torres',
          nombreCompleto: 'Ana Torres',
          email: 'ana@minedu.gob.pe',
          telefono: '',
          documentoIdentidad: '12345678',
          iniciales: 'AT',
          estadoOperativo: 'En funciones',
          estadoCuenta: 'Habilitada',
          rolSeguridad: 'Gestor',
          cargo: 'Especialista',
          areaId: 'area-01',
          areaNombre: 'Dirección',
          sedeId: 'sede-1',
          sedeNombre: 'UGEL Huancayo',
          capacidadNominalHorasSemana: 40,
          fechaIngreso: '2026-10-01',
        },
      ]),
    ).resolves.toBe(false);
  });
});
