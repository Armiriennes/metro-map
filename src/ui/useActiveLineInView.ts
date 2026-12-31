import { useEffect, useRef } from 'react';
import type { Line } from '../transit/types';

/** Ouvrir le plan d'une ligne raccourcit les panneaux : cette ligne doit rester visible dans le sien. */
export function useActiveLineInView(activeLine: Line | null) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    container.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [activeLine]);

  return container;
}
