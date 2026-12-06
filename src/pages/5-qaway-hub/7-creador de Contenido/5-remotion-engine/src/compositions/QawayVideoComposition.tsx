import React from 'react';
import { AbsoluteFill, Audio, Series, staticFile } from 'remotion';
import { VideoProjectConfig } from '../types/video.types';
import { SceneRenderer } from '../scenes/SceneRenderer';

export interface QawayVideoProps {
  config?: VideoProjectConfig;
}

export const QawayVideoComposition: React.FC<QawayVideoProps> = ({ config }) => {
  if (!config) {
    return null;
  }
  const fps = config.fps || 30;

  return (
    <AbsoluteFill>
      {config.audio && <Audio src={staticFile(`audio/${config.audio}`)} />}

      <Series>
        {config.escenas.map((scene, index) => {
          const durationInFrames = Math.max(1, Math.round(scene.duracion * fps));
          return (
            <Series.Sequence key={scene.id} durationInFrames={durationInFrames}>
              {config.sfxTransition && index > 0 && (
                <Audio src={staticFile(`sfx/${config.sfxTransition}`)} volume={0.35} />
              )}
              <SceneRenderer
                scene={scene}
                sceneIndex={index}
                totalScenes={config.escenas.length}
                avatarFile={config.avatarFile}
              />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
