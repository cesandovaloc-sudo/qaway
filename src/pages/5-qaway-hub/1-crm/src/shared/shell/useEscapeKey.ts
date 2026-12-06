import { useEffect } from 'react';

/**
 * Cierra un panel/drawer con Escape mientras esté abierto.
 * Un único hook compartido evita repetir el listener en cada vista.
 */
export function useEscapeKey(active: boolean, onClose: () => void): void {
  useEffect(() => {
    if (!active) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [active, onClose]);
}
