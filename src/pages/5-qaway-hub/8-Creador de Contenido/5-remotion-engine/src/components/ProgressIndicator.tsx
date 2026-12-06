import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';

interface ProgressIndicatorProps {
  currentSceneIndex: number;
  totalScenes: number;
  sceneTitle: string;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  currentSceneIndex,
  totalScenes,
  sceneTitle,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const barProgress = interpolate(frame, [0, durationInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const badgeScale = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', gap: 10, width: '100%' }}>
        {Array.from({ length: totalScenes }).map((_, idx) => {
          const fill =
            idx < currentSceneIndex ? 1 : idx === currentSceneIndex ? barProgress : 0;
          return (
            <div
              key={idx}
              style={{
                flex: 1,
                height: 6,
                borderRadius: 999,
                backgroundColor: 'rgba(121, 164, 214, 0.2)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${fill * 100}%`,
                  height: '100%',
                  backgroundColor: QAWAY_THEME.colors.steelLight,
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transform: `scale(${0.96 + 0.04 * badgeScale})`,
        }}
      >
        <span
          style={{
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: 1.4,
            textTransform: 'uppercase',
            color: QAWAY_THEME.colors.steelLight,
          }}
        >
          {sceneTitle}
        </span>
        <span
          style={{
            fontSize: 22,
            fontWeight: 600,
            color: QAWAY_THEME.colors.grayMuted,
            fontFamily: QAWAY_THEME.typography.monoFamily,
          }}
        >
          {String(currentSceneIndex + 1).padStart(2, '0')} /{' '}
          {String(totalScenes).padStart(2, '0')}
        </span>
      </div>
    </div>
  );
};
