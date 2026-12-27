import { useCallback, useEffect, useReducer } from 'react';
import type { Line, Station } from './transit/types';

interface Panels {
  station: Station | null;
  line: Line | null;
  /** Dernier panneau ouvert : Échap ferme celui-là en premier. */
  latest: 'station' | 'line' | null;
}

type Action =
  | { type: 'openStation'; station: Station }
  | { type: 'openLine'; line: Line }
  | { type: 'closeStation' }
  | { type: 'closeLine' }
  | { type: 'closeLatest' };

/** Panneaux ouverts : la fiche d'une station à gauche, le plan d'une ligne en bas. */
export function usePanels() {
  const [{ station, line }, dispatch] = useReducer(reduce, {
    station: null,
    line: null,
    latest: null,
  });

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent) {
      // La photo en grand est un <dialog>, que le navigateur ferme lui-même.
      if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
        dispatch({ type: 'closeLatest' });
      }
    }

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  return {
    station,
    line,
    openStation: useCallback((station: Station) => dispatch({ type: 'openStation', station }), []),
    openLine: useCallback((line: Line) => dispatch({ type: 'openLine', line }), []),
    closeStation: useCallback(() => dispatch({ type: 'closeStation' }), []),
    closeLine: useCallback(() => dispatch({ type: 'closeLine' }), []),
  };
}

function reduce(panels: Panels, action: Action): Panels {
  switch (action.type) {
    case 'openStation':
      return {
        ...panels,
        station: action.station,
        // Changer de station dans une fiche déjà ouverte ne la fait pas passer devant la ligne.
        latest: panels.station ? panels.latest : 'station',
      };
    case 'openLine':
      return { ...panels, line: action.line, latest: panels.line ? panels.latest : 'line' };
    case 'closeStation':
      return { ...panels, station: null, latest: panels.line ? 'line' : null };
    case 'closeLine':
      return { ...panels, line: null, latest: panels.station ? 'station' : null };
    case 'closeLatest':
      if (!panels.latest) return panels;
      return reduce(panels, { type: panels.latest === 'line' ? 'closeLine' : 'closeStation' });
  }
}
