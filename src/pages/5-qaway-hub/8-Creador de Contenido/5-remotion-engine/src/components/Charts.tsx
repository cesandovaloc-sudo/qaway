import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { ChartPoint } from '../types/video.types';

interface ChartsProps {
  title?: string;
  points?: ChartPoint[];
  fallbackElements: string[];
}

export const Charts: React.FC<ChartsProps> = ({
  title,
  points,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items: ChartPoint[] =
    points && points.length > 0
      ? points
      : fallbackElements.map((el, i) => ({
          label: el,
          barValue: 35 + i * 22,
          lineValue: 45 + i * 18,
        }));

  const maxVal = Math.max(...items.map((p) => Math.max(p.barValue, p.lineValue ?? 0)), 100);
  const entrance = spring({ frame, fps, config: { damping: 18, stiffness: 130 } });

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: QAWAY_THEME.colors.navySurface,
        border: `2px solid ${QAWAY_THEME.colors.grayBorder}`,
        borderRadius: 24,
        padding: 36,
        display: 'flex',
        flexDirection: 'column',
        gap: 32,
        opacity: entrance,
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
        {title || 'Evolución de Indicadores'}
      </div>

      <div
        style={{
          height: 440,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-around',
          gap: 24,
          borderBottom: `2px solid ${QAWAY_THEME.colors.grayBorder}`,
          paddingBottom: 18,
        }}
      >
        {items.map((pt, idx) => {
          const anim = interpolate(frame, [idx * 6, idx * 6 + 24], [0, pt.barValue], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const pct = (anim / maxVal) * 100;

          return (
            <div
              key={pt.label}
              style={{
                flex: 1,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: QAWAY_THEME.colors.steelLight,
                  fontFamily: QAWAY_THEME.typography.monoFamily,
                }}
              >
                {Math.round(anim)}
              </span>
              <div
                style={{
                  width: '72%',
                  height: `${pct}%`,
                  borderRadius: '14px 14px 4px 4px',
                  backgroundColor: QAWAY_THEME.colors.mediumBlue,
                  borderTop: `4px solid ${QAWAY_THEME.colors.steelLight}`,
                }}
              />
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-around', gap: 16 }}>
        {items.map((pt) => (
          <span
            key={pt.label}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 24,
              fontWeight: 600,
              color: QAWAY_THEME.colors.grayLight,
            }}
          >
            {pt.label}
          </span>
        ))}
      </div>
    </div>
  );
};
