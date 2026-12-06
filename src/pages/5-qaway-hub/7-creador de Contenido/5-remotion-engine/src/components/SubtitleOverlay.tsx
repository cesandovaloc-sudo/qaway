import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';

interface SubtitleOverlayProps {
  text: string;
}

export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const words = text.split(' ').filter(Boolean);
  const entrance = spring({
    frame,
    fps,
    config: { damping: 20, stiffness: 150 },
  });

  const activeWordFloat = interpolate(
    frame,
    [10, Math.max(20, durationInFrames - 15)],
    [0, words.length],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <div
      style={{
        flex: 1,
        backgroundColor: 'rgba(13, 27, 54, 0.92)',
        border: `1.5px solid ${QAWAY_THEME.colors.grayBorder}`,
        borderRadius: 20,
        padding: '24px 30px',
        opacity: entrance,
        transform: `translateY(${(1 - entrance) * 16}px)`,
      }}
    >
      <div
        style={{
          fontSize: 32,
          lineHeight: 1.38,
          fontWeight: 600,
          color: QAWAY_THEME.colors.white,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px 10px',
        }}
      >
        {words.map((word, index) => {
          const isReached = index <= activeWordFloat;
          return (
            <span
              key={`${word}-${index}`}
              style={{
                color: isReached
                  ? QAWAY_THEME.colors.white
                  : QAWAY_THEME.colors.grayMuted,
                transition: 'color 120ms ease',
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
