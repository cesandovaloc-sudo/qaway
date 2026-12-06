import React from 'react';
import { Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { ImageSceneData } from '../types/video.types';

interface ImageShowcaseProps {
  image?: ImageSceneData;
  fallbackElements: string[];
}

export const ImageShowcase: React.FC<ImageShowcaseProps> = ({
  image,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const entrada = image?.entrada || 'desde-abajo';
  const progress = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const translateMap: Record<NonNullable<ImageSceneData['entrada']>, string> = {
    'desde-arriba': `translateY(${(1 - progress) * -140}px)`,
    'desde-abajo': `translateY(${(1 - progress) * 140}px)`,
    'desde-izquierda': `translateX(${(1 - progress) * -140}px)`,
    'desde-derecha': `translateX(${(1 - progress) * 140}px)`,
    'zoom-suave': `scale(${0.86 + 0.14 * progress})`,
  };

  const kenBurnsScale = image?.zoom
    ? interpolate(frame, [0, durationInFrames], [1, 1.08], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;

  const calloutSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 140 },
  });

  const calloutText = image?.callout || fallbackElements[0];

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        opacity: progress,
        transform: translateMap[entrada],
      }}
    >
      <div
        style={{
          width: '100%',
          backgroundColor: QAWAY_THEME.colors.navySurface,
          border: `2px solid ${QAWAY_THEME.colors.steelBlue}`,
          borderRadius: 24,
          padding: 18,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: '100%',
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: '#050c1a',
          }}
        >
          {image?.file ? (
            <Img
              src={staticFile(`images/${image.file}`)}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                transform: `scale(${kenBurnsScale})`,
                transformOrigin: 'center center',
              }}
            />
          ) : (
            <div
              style={{
                height: 460,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: QAWAY_THEME.colors.grayMuted,
                fontSize: 26,
              }}
            >
              Coloca tu imagen en public/images/
            </div>
          )}
        </div>
      </div>

      {calloutText && (
        <div
          style={{
            backgroundColor: QAWAY_THEME.colors.navyElevated,
            border: `2px solid ${QAWAY_THEME.colors.steelLight}`,
            borderRadius: 18,
            padding: '22px 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            opacity: calloutSpring,
            transform: `translateY(${(1 - calloutSpring) * 18}px)`,
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
            {calloutText}
          </span>
          {image?.caption && (
            <span
              style={{
                fontSize: 22,
                color: QAWAY_THEME.colors.steelLight,
                fontFamily: QAWAY_THEME.typography.monoFamily,
              }}
            >
              {image.caption}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
