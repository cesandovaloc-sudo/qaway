import { useEffect, useState } from 'react';
import {
  EVENTO_PARAMS_CRONOGRAMA,
  getParametrosCronograma,
  type ModoSincronizacionCronograma,
} from '../../services/gpCronogramaConfigService';

/**
 * Hook compartido en `src/shared/project-shell` que expone el modo de sincronización
 * (`manual` | `auto`) configurado para toda la aplicación y se actualiza reactivamente
 * cuando cambian los parámetros en Configuración.
 */
export function useModoSync(): ModoSincronizacionCronograma {
  const [modoSync, setModoSync] = useState<ModoSincronizacionCronograma>(
    () => getParametrosCronograma().modoSincronizacionCronograma,
  );

  useEffect(() => {
    const sync = () => {
      setModoSync(getParametrosCronograma().modoSincronizacionCronograma);
    };
    window.addEventListener(EVENTO_PARAMS_CRONOGRAMA, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENTO_PARAMS_CRONOGRAMA, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return modoSync;
}
