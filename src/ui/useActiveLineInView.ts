import { useEffect, useRef } from 'react';
import type { Line } from '../transit/types';
import { MOTION } from './motion';

/** Ouvrir le plan d'une ligne raccourcit les panneaux : cette ligne doit rester visible dans le sien. */
export function useActiveLineInView(activeLine: Line | null) {
  const container = useRef<HTMLDivElement>(null);
  const isOpening = useRef(true);

  useEffect(() => {
    // Un panneau qui vient de s'ouvrir montre tout de suite la bonne ligne, sans défiler.
    const behavior = isOpening.current ? 'instant' : 'auto';
    isOpening.current = false;

    const show = () =>
      container.current
        ?.querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ block: 'nearest', behavior });

    show();
    // Le panneau raccourcit en même temps, ce qui peut arrêter le défilement en route : on vérifie après.
    const timer = setTimeout(show, 2 * MOTION.duration);
    return () => clearTimeout(timer);
  }, [activeLine]);

  return container;
}
