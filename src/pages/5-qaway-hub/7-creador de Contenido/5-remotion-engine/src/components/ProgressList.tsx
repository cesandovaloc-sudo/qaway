import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { ProgressBarItem } from '../types/video.types';

interface ProgressListProps {
  items?: ProgressBarItem[];
  fallbackElements: string[];
}

export const ProgressList: React.FC<ProgressListProps> = ({
  items,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();

  const list: ProgressBarItem[] =
    items && items.length > 0
      ? items
      : fallbackElements.map((el, i) => ({
          label: el,
          percent: Math.min(95, 45 + i * 20),
          valueLabel: `${Math.min(95, 45 + i * 20)}%`,
        }));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 28 }}>
      {list.map((item, idx) => {
        const w = interpolate(frame, [idx * 8, idx * 8 + 26], [0, item.percent], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

        return (
          <div
            key={item.label}
            style={{
              backgroundColor: QAWAY_THEME.colors.navySurface,
              border: `1.5px solid ${QAWAY_THEME.colors.grayBorder}`,
              borderRadius: 18,
              padding: '26px 30px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
                {item.label}
              </span>
              <span
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: QAWAY_THEME.colors.steelLight,
                  fontFamily: QAWAY_THEME.typography.monoFamily,
                }}
              >
                {item.valueLabel}
              </span>
            </div>

            <div
              style={{
                width: '100%',
                height: 18,
                borderRadius: 999,
                backgroundColor: 'rgba(121, 164, 214, 0.16)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${w}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: QAWAY_THEME.colors.steelLight,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
