import React from 'react';
import { Img, staticFile, interpolate, useCurrentFrame } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';

interface OfficialAvatarProps {
  avatarFile?: string;
}

export const OfficialAvatar: React.FC<OfficialAvatarProps> = ({ avatarFile }) => {
  const frame = useCurrentFrame();
  const pulse = interpolate(Math.sin(frame / 10), [-1, 1], [0.96, 1.04]);

  return (
    <div
      style={{
        width: 148,
        height: 148,
        borderRadius: 24,
        backgroundColor: QAWAY_THEME.colors.navyElevated,
        border: `2px solid ${QAWAY_THEME.colors.steelBlue}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        position: 'relative',
      }}
    >
      {avatarFile ? (
        <Img
          src={staticFile(`avatar/${avatarFile}`)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        <svg width="92" height="92" viewBox="0 0 92 92" fill="none">
          <circle
            cx="46"
            cy="34"
            r="17"
            fill={QAWAY_THEME.colors.steelLight}
            opacity="0.92"
          />
          <path
            d="M18 78C18 62.536 30.536 50 46 50C61.464 50 74 62.536 74 78"
            stroke={QAWAY_THEME.colors.white}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle
            cx="46"
            cy="46"
            r="42"
            stroke={QAWAY_THEME.colors.steelBlue}
            strokeWidth="2"
            strokeDasharray="6 6"
            transform={`scale(${pulse})`}
            style={{ transformOrigin: '46px 46px' }}
          />
        </svg>
      )}
    </div>
  );
};
