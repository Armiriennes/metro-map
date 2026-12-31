import { useEffect, useMemo, useReducer } from 'react';
import type { TripEnds } from './transit/trips';
import type { Line, Station } from './transit/types';

interface Panels {
  station: Station | null;
  line: Line | null;
  /** Départ et arrivée de l'itinéraire. Null quand son panneau est fermé. */
  tripEnds: TripEnds | null;
  /** Panneaux ouverts, du plus ancien au plus récent : Échap ferme le dernier. */
  order: PanelName[];
}

type PanelName = 'station' | 'line' | 'tripEnds';

type Action =
  | { type: 'selectStation'; station: Station }
  | { type: 'openStation'; station: Station }
  | { type: 'openLine'; line: Line }
  | { type: 'planTrip'; ends: Partial<TripEnds> }
  | { type: 'close'; panel: PanelName }
  | { type: 'closeLatest' };

const NO_ENDS: TripEnds = { from: null, to: null };

/**
 * Panneaux ouverts : l'itinéraire et la fiche d'une station à gauche, le plan d'une ligne en bas.
 * Ouvrir une fiche replie l'itinéraire, la fermer le rouvre.
 */
export function usePanels() {
  const [{ station, line, tripEnds }, dispatch] = useReducer(reduce, {
    station: null,
    line: null,
    tripEnds: null,
    order: [],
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

  // Toujours les mêmes fonctions : ouvrir un panneau ne redessine pas tout le réseau.
  const actions = useMemo(
    () => ({
      /** Clic sur une station : elle remplit l'itinéraire s'il en attend une, sinon sa fiche s'ouvre. */
      selectStation: (station: Station) => dispatch({ type: 'selectStation', station }),
      openStation: (station: Station) => dispatch({ type: 'openStation', station }),
      openLine: (line: Line) => dispatch({ type: 'openLine', line }),
      /** Ouvre l'itinéraire, ou change son départ ou son arrivée. */
      planTrip: (ends: Partial<TripEnds>) => dispatch({ type: 'planTrip', ends }),
      closeStation: () => dispatch({ type: 'close', panel: 'station' }),
      closeLine: () => dispatch({ type: 'close', panel: 'line' }),
      closeTrip: () => dispatch({ type: 'close', panel: 'tripEnds' }),
    }),
    [],
  );

  return { station, line, tripEnds, ...actions };
}

function reduce(panels: Panels, action: Action): Panels {
  switch (action.type) {
    case 'selectStation': {
      const { station } = action;
      const end = getAwaitedEnd(panels);
      const isOtherEnd = station === panels.tripEnds?.from || station === panels.tripEnds?.to;
      return end && !isOtherEnd
        ? reduce(panels, { type: 'planTrip', ends: { [end]: station } })
        : reduce(panels, { type: 'openStation', station });
    }
    case 'openStation':
      return { ...panels, station: action.station, order: withPanel(panels.order, 'station') };
    case 'openLine':
      return { ...panels, line: action.line, order: withPanel(panels.order, 'line') };
    case 'planTrip': {
      const withoutStation = reduce(panels, { type: 'close', panel: 'station' });
      return {
        ...withoutStation,
        tripEnds: mergeEnds(panels.tripEnds ?? NO_ENDS, action.ends),
        order: withPanel(withoutStation.order, 'tripEnds'),
      };
    }
    case 'close':
      return {
        ...panels,
        [action.panel]: null,
        order: panels.order.filter((panel) => panel !== action.panel),
      };
    case 'closeLatest': {
      const latest = panels.order.at(-1);
      return latest ? reduce(panels, { type: 'close', panel: latest }) : panels;
    }
  }
}

/** Champ vide que le prochain clic sur une station remplira. Aucun quand l'itinéraire est replié. */
function getAwaitedEnd({ station, tripEnds }: Panels): keyof TripEnds | undefined {
  if (!tripEnds || station) return undefined;
  if (!tripEnds.from) return 'from';
  return tripEnds.to ? undefined : 'to';
}

/** Une station ne peut pas être aux deux bouts : le dernier choix l'emporte, l'autre champ se vide. */
function mergeEnds(ends: TripEnds, changes: Partial<TripEnds>): TripEnds {
  const { from, to } = { ...ends, ...changes };
  if (from !== to) return { from, to };
  return changes.from ? { from, to: null } : { from: null, to };
}

/** Changer le contenu d'un panneau déjà ouvert ne le fait pas passer devant les autres. */
function withPanel(order: PanelName[], panel: PanelName): PanelName[] {
  return order.includes(panel) ? order : [...order, panel];
}
