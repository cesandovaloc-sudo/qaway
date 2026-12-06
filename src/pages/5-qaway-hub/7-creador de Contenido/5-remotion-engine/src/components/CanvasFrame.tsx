import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { SubtitleOverlay } from './SubtitleOverlay';
import { OfficialAvatar } from './OfficialAvatar';

interface CanvasFrameProps {
  kicker?: string;
  title: string;
  subtitle: string;
  sceneIndex?: number;
  totalScenes?: number;
  avatarFile?: string;
  children: React.ReactNode;
}

export const CanvasFrame: React.FC<CanvasFrameProps> = ({
  kicker,
  title,
  subtitle,
  avatarFile,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const fadeOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - 10), durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: QAWAY_THEME.colors.navyBg,
        backgroundImage: `
          linear-gradient(${QAWAY_THEME.colors.gridLine} 1.5px, transparent 1.5px),
          linear-gradient(90deg, ${QAWAY_THEME.colors.gridLine} 1.5px, transparent 1.5px)
        `,
        backgroundSize: '54px 54px',
        fontFamily: QAWAY_THEME.typography.fontFamily,
        color: QAWAY_THEME.colors.white,
        boxSizing: 'border-box',
        padding: `${QAWAY_THEME.layout.paddingY}px ${QAWAY_THEME.layout.paddingX}px`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        opacity: fadeOut,
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {kicker && (
          <span
            style={{
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: 1.4,
              textTransform: 'uppercase',
              color: QAWAY_THEME.colors.steelLight,
            }}
          >
            {kicker}
          </span>
        )}
        <h1
          style={{
            margin: 0,
            fontSize: 64,
            lineHeight: 1.1,
            fontWeight: 800,
            letterSpacing: -1.4,
            color: QAWAY_THEME.colors.white,
            opacity: titleSpring,
            transform: `translateY(${(1 - titleSpring) * 20}px)`,
          }}
        >
          {title}
        </h1>
      </div>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: 28,
          paddingBottom: 28,
        }}
      >
        {children}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <OfficialAvatar avatarFile={avatarFile} />
        <SubtitleOverlay text={subtitle} />
      </div>
    </AbsoluteFill>
  );
};
