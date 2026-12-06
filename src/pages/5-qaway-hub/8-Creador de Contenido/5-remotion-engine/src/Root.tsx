import React from 'react';
import { Composition } from 'remotion';
import { QawayVideoComposition } from './compositions/QawayVideoComposition';
import { VideoProjectConfig } from './types/video.types';
import { QAWAY_THEME } from './theme/qawayTheme';

import metricasVsKpi from './data/videos/metricas-vs-kpi.json';
import comoFuncionaCrm from './data/videos/como-funciona-crm.json';
import automatizarProceso from './data/videos/automatizar-proceso-administrativo.json';
import demoPowerbiImagen from './data/videos/demo-powerbi-imagen.json';

const VIDEOS: VideoProjectConfig[] = [
  metricasVsKpi as VideoProjectConfig,
  comoFuncionaCrm as VideoProjectConfig,
  automatizarProceso as VideoProjectConfig,
  demoPowerbiImagen as VideoProjectConfig,
];

const getTotalFrames = (config: VideoProjectConfig): number => {
  const fps = config.fps || QAWAY_THEME.layout.fps;
  const totalSec = config.escenas.reduce((acc, s) => acc + s.duracion, 0);
  return Math.max(1, Math.round(totalSec * fps));
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {VIDEOS.map((video) => (
        <Composition
          key={video.slug}
          id={video.slug}
          component={QawayVideoComposition}
          durationInFrames={getTotalFrames(video)}
          fps={video.fps || QAWAY_THEME.layout.fps}
          width={QAWAY_THEME.layout.width}
          height={QAWAY_THEME.layout.height}
          defaultProps={{ config: video }}
        />
      ))}
    </>
  );
};
