import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { KpiMetricItem } from '../types/video.types';

interface DashboardPanelProps {
  kpis?: KpiMetricItem[];
  fallbackElements: string[];
}

export const DashboardPanel: React.FC<DashboardPanelProps> = ({
  kpis,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items: KpiMetricItem[] =
    kpis && kpis.length > 0
      ? kpis
      : fallbackElements.map((el, i) => ({
          label: el,
          value: (i + 1) * 320,
          delta: '+14%',
        }));

  const cardEntrance = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  const bars = [38, 52, 47, 68, 63, 84, 92];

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
        gap: 30,
        opacity: cardEntrance,
        transform: `translateY(${(1 - cardEntrance) * 24}px)`,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: `1px solid ${QAWAY_THEME.colors.grayBorder}`,
          paddingBottom: 20,
        }}
      >
        <span style={{ fontSize: 26, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
          Tablero Operativo
        </span>
        <span
          style={{
            fontSize: 20,
            color: QAWAY_THEME.colors.steelLight,
            fontFamily: QAWAY_THEME.typography.monoFamily,
          }}
        >
          VISTA SEMANAL
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {items.map((item, idx) => {
          const itemSpring = spring({
            frame: Math.max(0, frame - idx * 6),
            fps,
            config: { damping: 16, stiffness: 120 },
          });
          const animatedVal = Math.round(item.value * itemSpring);

          return (
            <div
              key={item.label}
              style={{
                backgroundColor: QAWAY_THEME.colors.navyCard,
                border: `1.5px solid ${QAWAY_THEME.colors.grayBorder}`,
                borderRadius: 18,
                padding: '24px 26px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <span style={{ fontSize: 22, color: QAWAY_THEME.colors.grayMuted }}>
                {item.label}
              </span>
              <span
                style={{
                  fontSize: 48,
                  fontWeight: 800,
                  color: QAWAY_THEME.colors.white,
                  fontFamily: QAWAY_THEME.typography.monoFamily,
                }}
              >
                {item.prefix || ''}
                {animatedVal.toLocaleString('es-PE')}
                {item.suffix || ''}
              </span>
              {item.delta && (
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: QAWAY_THEME.colors.steelLight,
                  }}
                >
                  {item.delta} vs periodo anterior
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div
        style={{
          backgroundColor: QAWAY_THEME.colors.navyCard,
          border: `1.5px solid ${QAWAY_THEME.colors.grayBorder}`,
          borderRadius: 18,
          padding: '26px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        <span style={{ fontSize: 22, color: QAWAY_THEME.colors.grayLight, fontWeight: 600 }}>
          Tendencia de rendimiento
        </span>
        <div
          style={{
            height: 220,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          {bars.map((val, i) => {
            const h = interpolate(frame, [i * 4, i * 4 + 22], [0, val], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  alignItems: 'flex-end',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${h}%`,
                    borderRadius: '10px 10px 4px 4px',
                    backgroundColor:
                      i >= 5
                        ? QAWAY_THEME.colors.steelLight
                        : QAWAY_THEME.colors.mediumBlue,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
