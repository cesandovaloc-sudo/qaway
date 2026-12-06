import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { QAWAY_THEME } from '../theme/qawayTheme';
import { ProcessStep } from '../types/video.types';

interface ProcessDiagramProps {
  steps?: ProcessStep[];
  fallbackElements: string[];
}

export const ProcessDiagram: React.FC<ProcessDiagramProps> = ({
  steps,
  fallbackElements,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items: ProcessStep[] =
    steps && steps.length > 0
      ? steps
      : fallbackElements.map((el, i) => ({
          title: el,
          detail: `Etapa operativa 0${i + 1}`,
        }));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {items.map((step, idx) => {
        const s = spring({
          frame: Math.max(0, frame - idx * 10),
          fps,
          config: { damping: 16, stiffness: 130 },
        });
        return (
          <React.Fragment key={step.title}>
            <div
              style={{
                backgroundColor: QAWAY_THEME.colors.navySurface,
                border: `2px solid ${QAWAY_THEME.colors.steelBlue}`,
                borderRadius: 20,
                padding: '28px 32px',
                display: 'flex',
                alignItems: 'center',
                gap: 24,
                opacity: s,
                transform: `translateY(${(1 - s) * 20}px)`,
              }}
            >
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  backgroundColor: QAWAY_THEME.colors.mediumBlue,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  fontWeight: 800,
                  color: QAWAY_THEME.colors.white,
                  fontFamily: QAWAY_THEME.typography.monoFamily,
                  flexShrink: 0,
                }}
              >
                0{idx + 1}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 32, fontWeight: 700, color: QAWAY_THEME.colors.white }}>
                  {step.title}
                </span>
                <span style={{ fontSize: 24, color: QAWAY_THEME.colors.grayLight }}>
                  {step.detail}
                </span>
              </div>
            </div>

            {idx < items.length - 1 && (
              <div
                style={{
                  alignSelf: 'center',
                  width: 4,
                  height: 28,
                  backgroundColor: QAWAY_THEME.colors.steelLight,
                  opacity: s,
                }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
