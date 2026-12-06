import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { VennSetData } from '../types/video.types';

interface VennDiagramProps {
  venn?: VennSetData;
  fallbackElements: string[];
}

export const VennDiagram: React.FC<VennDiagramProps> = ({
  venn,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const data: VennSetData = venn || {
    leftLabel: fallbackElements[0] || 'Datos',
    leftItems: ['Registro diario', 'Volumen'],
    rightLabel: fallbackElements[1] || 'Objetivos',
    rightItems: ['Margen', 'Retención'],
    overlapLabel: fallbackElements[2] || 'KPI',
    overlapItems: ['Decisión accionable'],
  };

  const s = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
        opacity: s,
        transform: `scale(${0.92 + 0.08 * s})`,
      }}
    >
      <div style={{ position: 'relative', width: 900, height: 520 }}>
        <div
          style={{
            position: 'absolute',
            left: 20,
            top: 40,
            width: 480,
            height: 440,
            borderRadius: '50%',
            backgroundColor: 'rgba(44, 91, 158, 0.28)',
            border: `2.5px solid ${QAWAY_THEME.colors.steelBlue}`,
            padding: '70px 44px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 800, color: QAWAY_THEME.colors.white }}>
            {data.leftLabel}
          </span>
          {data.leftItems.map((it) => (
            <span key={it} style={{ fontSize: 23, color: QAWAY_THEME.colors.grayLight }}>
              • {it}
            </span>
          ))}
        </div>

        <div
          style={{
            position: 'absolute',
            right: 20,
            top: 40,
            width: 480,
            height: 440,
            borderRadius: '50%',
            backgroundColor: 'rgba(74, 122, 181, 0.24)',
            border: `2.5px solid ${QAWAY_THEME.colors.steelLight}`,
            padding: '70px 44px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            textAlign: 'right',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 30, fontWeight: 800, color: QAWAY_THEME.colors.white }}>
            {data.rightLabel}
          </span>
          {data.rightItems.map((it) => (
            <span key={it} style={{ fontSize: 23, color: QAWAY_THEME.colors.grayLight }}>
              {it} •
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          backgroundColor: QAWAY_THEME.colors.navyElevated,
          border: `2px solid ${QAWAY_THEME.colors.steelLight}`,
          borderRadius: 18,
          padding: '22px 34px',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 26, fontWeight: 800, color: QAWAY_THEME.colors.steelLight }}>
          Intersección: {data.overlapLabel}
        </div>
        <div style={{ fontSize: 24, color: QAWAY_THEME.colors.white, marginTop: 6 }}>
          {data.overlapItems.join(' · ')}
        </div>
      </div>
    </div>
  );
};
