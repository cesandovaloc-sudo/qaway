import React from 'react';
import { VideoSceneConfig } from '../types/video.types';
import { CanvasFrame } from '../components/CanvasFrame';
import { ComparisonSplit } from '../components/ComparisonSplit';
import { DashboardPanel } from '../components/DashboardPanel';
import { KpiCards } from '../components/KpiCards';
import { ConversionFunnel } from '../components/ConversionFunnel';
import { ProcessDiagram } from '../components/ProcessDiagram';
import { Charts } from '../components/Charts';
import { DataTable } from '../components/DataTable';
import { VennDiagram } from '../components/VennDiagram';
import { ProgressList } from '../components/ProgressList';
import { ImageShowcase } from '../components/ImageShowcase';

interface SceneRendererProps {
  scene: VideoSceneConfig;
  sceneIndex: number;
  totalScenes: number;
  avatarFile?: string;
}

export const SceneRenderer: React.FC<SceneRendererProps> = ({
  scene,
  sceneIndex,
  totalScenes,
  avatarFile,
}) => {
  const renderBody = () => {
    switch (scene.tipo) {
      case 'comparacion':
        return (
          <ComparisonSplit
            left={scene.datos?.comparison?.left}
            right={scene.datos?.comparison?.right}
            fallbackElements={scene.elementos}
          />
        );
      case 'dashboard':
        return (
          <DashboardPanel
            kpis={scene.datos?.kpis}
            fallbackElements={scene.elementos}
          />
        );
      case 'kpi_cards':
        return (
          <KpiCards
            kpis={scene.datos?.kpis}
            fallbackElements={scene.elementos}
          />
        );
      case 'embudo':
        return (
          <ConversionFunnel
            stages={scene.datos?.funnel}
            fallbackElements={scene.elementos}
          />
        );
      case 'proceso':
        return (
          <ProcessDiagram
            steps={scene.datos?.steps}
            fallbackElements={scene.elementos}
          />
        );
      case 'graficos':
        return (
          <Charts
            title={scene.datos?.chart?.title}
            points={scene.datos?.chart?.points}
            fallbackElements={scene.elementos}
          />
        );
      case 'tabla':
        return (
          <DataTable
            headers={scene.datos?.table?.headers}
            rows={scene.datos?.table?.rows}
            fallbackElements={scene.elementos}
          />
        );
      case 'conjuntos':
        return (
          <VennDiagram
            venn={scene.datos?.venn}
            fallbackElements={scene.elementos}
          />
        );
      case 'progreso':
        return (
          <ProgressList
            items={scene.datos?.progress}
            fallbackElements={scene.elementos}
          />
        );
      case 'imagen':
        return (
          <ImageShowcase
            image={scene.datos?.image}
            fallbackElements={scene.elementos}
          />
        );
    }
  };

  return (
    <CanvasFrame
      kicker={scene.kicker}
      title={scene.titulo}
      subtitle={scene.subtitulo}
      sceneIndex={sceneIndex}
      totalScenes={totalScenes}
      avatarFile={avatarFile}
    >
      {renderBody()}
    </CanvasFrame>
  );
};
