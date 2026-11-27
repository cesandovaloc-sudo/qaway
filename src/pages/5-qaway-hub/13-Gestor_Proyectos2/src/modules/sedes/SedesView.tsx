import React from 'react';
import CronogramaView from '../cronograma/CronogramaView';

export default function SedesView({
  activeProject,
  activeProjectId,
  onActions,
  isActive = true,
}: {
  activeProject?: any;
  activeProjectId?: string;
  onActions?: (h: any) => void;
  isActive?: boolean;
}) {
  return (
    <CronogramaView
      activeProject={activeProject}
      perspective="territorial"
      onActions={onActions}
      isActive={isActive}
    />
  );
}
