import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { agregarHojaGantt } from './cronogramaExcelGantt';

describe('hoja Gantt del Excel del cronograma', () => {
  it('crea la hoja con una columna por mes y pinta la barra en los meses que ocupa', () => {
    const wb = new ExcelJS.Workbook();
    const creada = agregarHojaGantt(
      wb,
      [
        { codigo: '1', nombre: 'Componente', inicio: '2026-10-05', fin: '2026-12-20', avance: 40, estado: 'En curso' },
        { codigo: '1.1', nombre: 'Sin fechas', inicio: '', fin: '', avance: 0, estado: 'Pendiente' },
      ],
      { titulo: 'Gantt · Proyecto', hoyIso: '2026-12-13' }
    );

    expect(creada).toBe(true);
    const ws = wb.getWorksheet('Gantt');
    expect(ws).toBeDefined();
    if (!ws) return;

    // Oct, Nov, Dic: tres columnas de mes después de las seis de datos.
    expect(String(ws.getCell(3, 7).value)).toBe('oct 2026');
    expect(String(ws.getCell(3, 8).value)).toBe('nov 2026');
    // Diciembre es el mes de hoy y se marca.
    expect(String(ws.getCell(3, 9).value)).toBe('HOY · dic 2026');

    const fila = 4;
    expect(ws.getCell(fila, 1).value).toBe('1');
    expect(ws.getCell(fila, 5).value).toBeCloseTo(0.4, 5);

    const color = (col: number) => {
      const fill = ws.getCell(fila, col).fill as { fgColor?: { argb?: string } } | undefined;
      return fill?.fgColor?.argb;
    };
    expect(color(7)).toBe('FF3B82F6');
    expect(color(9)).toBe('FF3B82F6');
    // La fila sin fechas no se dibuja.
    expect(ws.getCell(fila + 1, 1).value ?? null).toBeNull();
  });

  it('no crea la hoja cuando ninguna fila tiene fechas', () => {
    const wb = new ExcelJS.Workbook();
    const creada = agregarHojaGantt(wb, [
      { codigo: '1', nombre: 'Sin fechas', inicio: '', fin: '', avance: 0, estado: 'Pendiente' },
    ]);
    expect(creada).toBe(false);
    expect(wb.getWorksheet('Gantt')).toBeUndefined();
  });
});
