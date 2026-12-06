import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { ComparisonSide } from '../types/video.types';

interface ComparisonSplitProps {
  left?: ComparisonSide;
  right?: ComparisonSide;
  fallbackElements: string[];
}

const renderColumn = (
  side: ComparisonSide,
  progress: number,
  isHighlighted: boolean
) => (
  <div
    style={{
      flex: 1,
      backgroundColor: isHighlighted
        ? QAWAY_THEME.colors.navyElevated
        : QAWAY_THEME.colors.navySurface,
      border: `2px solid ${
        isHighlighted
          ? QAWAY_THEME.colors.steelLight
          : QAWAY_THEME.colors.grayBorder
      }`,
      borderRadius: QAWAY_THEME.layout.borderRadius,
      padding: '38px 32px',
      display: 'flex',
      flexDirection: 'column',
      gap: 24,
      opacity: progress,
      transform: `translateY(${(1 - progress) * 26}px)`,
    }}
  >
    <span
      style={{
        alignSelf: 'flex-start',
        fontSize: 20,
        fontWeight: 700,
        letterSpacing: 1.2,
        textTransform: 'uppercase',
        padding: '8px 16px',
        borderRadius: 999,
        backgroundColor: isHighlighted
          ? QAWAY_THEME.colors.mediumBlue
          : 'rgba(148, 163, 184, 0.14)',
        color: isHighlighted
          ? QAWAY_THEME.colors.white
          : QAWAY_THEME.colors.grayLight,
      }}
    >
      {side.badge}
    </span>

    <h2
      style={{
        margin: 0,
        fontSize: 40,
        fontWeight: 800,
        color: QAWAY_THEME.colors.white,
      }}
    >
      {side.heading}
    </h2>

    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {side.points.map((pt, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 14,
            fontSize: 28,
            lineHeight: 1.35,
            color: QAWAY_THEME.colors.grayLight,
          }}
        >
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              marginTop: 12,
              flexShrink: 0,
              backgroundColor: isHighlighted
                ? QAWAY_THEME.colors.steelLight
                : QAWAY_THEME.colors.grayMuted,
            }}
          />
          <span>{pt}</span>
        </div>
      ))}
    </div>
  </div>
);

export const ComparisonSplit: React.FC<ComparisonSplitProps> = ({
  left,
  right,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const leftSpring = spring({ frame, fps, config: { damping: 18, stiffness: 130 } });
  const rightSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  const leftData: ComparisonSide = left || {
    heading: fallbackElements[0] || 'Enfoque A',
    badge: 'Actividad',
    points: ['Mide volumen operativo', 'Sin meta directa'],
  };

  const rightData: ComparisonSide = right || {
    heading: fallbackElements[1] || 'Enfoque B',
    badge: 'Decisión',
    points: ['Conectado a objetivos', 'Guía acciones semanales'],
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 26 }}>
      {renderColumn(leftData, leftSpring, false)}
      {renderColumn(rightData, rightSpring, true)}
    </div>
  );
};
