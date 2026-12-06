import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { FunnelStage } from '../types/video.types';

interface ConversionFunnelProps {
  stages?: FunnelStage[];
  fallbackElements: string[];
}

export const ConversionFunnel: React.FC<ConversionFunnelProps> = ({
  stages,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items: FunnelStage[] =
    stages && stages.length > 0
      ? stages
      : fallbackElements.map((el, i) => ({
          label: el,
          value: `${Math.max(10, 100 - i * 35)}%`,
          percent: Math.max(32, 100 - i * 24),
        }));

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
      }}
    >
      {items.map((stage, idx) => {
        const s = spring({
          frame: Math.max(0, frame - idx * 9),
          fps,
          config: { damping: 17, stiffness: 120 },
        });
        return (
          <div
            key={stage.label}
            style={{
              width: `${stage.percent}%`,
              minWidth: 360,
              backgroundColor:
                idx === items.length - 1
                  ? QAWAY_THEME.colors.mediumBlue
                  : QAWAY_THEME.colors.navyElevated,
              border: `2px solid ${QAWAY_THEME.colors.steelLight}`,
              borderRadius: 20,
              padding: '32px 36px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              opacity: s,
              transform: `scale(${0.9 + 0.1 * s})`,
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
              {stage.label}
            </span>
            <span
              style={{
                fontSize: 34,
                fontWeight: 800,
                color: QAWAY_THEME.colors.white,
                fontFamily: QAWAY_THEME.typography.monoFamily,
              }}
            >
              {stage.value}
            </span>
          </div>
        );
      })}
    </div>
  );
};
