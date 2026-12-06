import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { TableRowData } from '../types/video.types';

interface DataTableProps {
  headers?: string[];
  rows?: TableRowData[];
  fallbackElements: string[];
}

export const DataTable: React.FC<DataTableProps> = ({
  headers,
  rows,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cols = headers && headers.length > 0 ? headers : ['Indicador', 'Tipo', 'Impacto'];
  const dataRows: TableRowData[] =
    rows && rows.length > 0
      ? rows
      : fallbackElements.map((el) => ({ cells: [el, 'Operativo', 'Alto'] }));

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: QAWAY_THEME.colors.navySurface,
        border: `2px solid ${QAWAY_THEME.colors.grayBorder}`,
        borderRadius: 22,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
          backgroundColor: QAWAY_THEME.colors.navyElevated,
          padding: '24px 28px',
          borderBottom: `2px solid ${QAWAY_THEME.colors.steelBlue}`,
        }}
      >
        {cols.map((h) => (
          <span
            key={h}
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: QAWAY_THEME.colors.steelLight,
              textTransform: 'uppercase',
              letterSpacing: 1,
            }}
          >
            {h}
          </span>
        ))}
      </div>

      {dataRows.map((row, rIdx) => {
        const s = spring({
          frame: Math.max(0, frame - rIdx * 7),
          fps,
          config: { damping: 18, stiffness: 140 },
        });
        return (
          <div
            key={rIdx}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols.length}, 1fr)`,
              padding: '26px 28px',
              borderBottom:
                rIdx < dataRows.length - 1
                  ? `1px solid ${QAWAY_THEME.colors.grayBorder}`
                  : 'none',
              opacity: s,
              transform: `translateX(${(1 - s) * 20}px)`,
            }}
          >
            {row.cells.map((cell, cIdx) => (
              <span
                key={cIdx}
                style={{
                  fontSize: 26,
                  fontWeight: cIdx === 0 ? 700 : 500,
                  color:
                    cIdx === 0
                      ? QAWAY_THEME.colors.white
                      : QAWAY_THEME.colors.grayLight,
                }}
              >
                {cell}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
};
