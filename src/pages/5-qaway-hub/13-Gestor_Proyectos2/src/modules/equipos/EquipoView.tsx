import React from 'react';
import CronogramaView from '../cronograma/CronogramaView';

export default function EquipoView({
  activeProject,
  onActions,
  isActive = true,
  ...rest
}: {
  activeProject?: any;
  onActions?: (h: { notify: (m: string) => void }) => void;
  isActive?: boolean;
  [key: string]: any;
}) {
  return (
    <CronogramaView
      perspective="equipo"
      activeProject={activeProject}
      onActions={onActions}
      isActive={isActive}
      {...rest}
    />
  );
}
