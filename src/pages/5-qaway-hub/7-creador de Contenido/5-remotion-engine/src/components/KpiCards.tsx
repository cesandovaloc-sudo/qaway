import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { KpiMetricItem } from '../types/video.types';

interface KpiCardsProps {
  kpis?: KpiMetricItem[];
  fallbackElements: string[];
}

export const KpiCards: React.FC<KpiCardsProps> = ({ kpis, fallbackElements }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items: KpiMetricItem[] =
    kpis && kpis.length > 0
      ? kpis
      : fallbackElements.map((el, i) => ({
          label: el,
          value: (i + 1) * 42,
          delta: 'Objetivo cumplido',
        }));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {items.map((item, idx) => {
        const s = spring({
          frame: Math.max(0, frame - idx * 8),
          fps,
          config: { damping: 16, stiffness: 130 },
        });
        const count = Math.round(item.value * s);

        return (
          <div
            key={item.label}
            style={{
              backgroundColor: QAWAY_THEME.colors.navyElevated,
              border: `2px solid ${QAWAY_THEME.colors.steelBlue}`,
              borderRadius: 22,
              padding: '34px 38px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: s,
              transform: `translateX(${(1 - s) * -32}px)`,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: QAWAY_THEME.colors.white,
                }}
              >
                {item.label}
              </span>
              {item.delta && (
                <span style={{ fontSize: 22, color: QAWAY_THEME.colors.steelLight }}>
                  {item.delta}
                </span>
              )}
            </div>

            <span
              style={{
                fontSize: 60,
                fontWeight: 800,
                color: QAWAY_THEME.colors.white,
                fontFamily: QAWAY_THEME.typography.monoFamily,
              }}
            >
              {item.prefix || ''}
              {count.toLocaleString('es-PE')}
              {item.suffix || ''}
            </span>
          </div>
        );
      })}
    </div>
  );
};
