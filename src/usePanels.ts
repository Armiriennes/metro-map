import { useEffect, useMemo, useReducer } from 'react';
import type { TripEnds } from './transit/trips';
import type { Line, Station } from './transit/types';

interface Panels {
  station: Station | null;
  line: Line | null;
  /** Départ et arrivée de l'itinéraire. Null quand son panneau est fermé. */
  tripEnds: TripEnds | null;
  /** Identifiant du joueur que la carte suit. */
  followed: string | null;
  /** Ce qui est ouvert, du plus ancien au plus récent : Échap ferme le dernier. */
  order: PanelName[];
}

type PanelName = 'station' | 'line' | 'tripEnds' | 'followed';

type Action =
  | { type: 'selectStation'; station: Station }
  | { type: 'openStation'; station: Station }
  | { type: 'openLine'; line: Line }
  | { type: 'planTrip'; ends: Partial<TripEnds> }
  | { type: 'follow'; uuid: string }
  | { type: 'close'; panel: PanelName }
  | { type: 'closeLatest' };

const NO_ENDS: TripEnds = { from: null, to: null };

/**
 * Panneaux ouverts : l'itinéraire et la fiche d'une station à gauche, le plan d'une ligne en bas.
 * Ouvrir une fiche replie l'itinéraire, la fermer le rouvre.
 * Le suivi d'un joueur se traite comme un panneau : ouvrir autre chose l'arrête, Échap aussi.
 */
export function usePanels() {
  const [{ station, line, tripEnds, followed }, dispatch] = useReducer(reduce, {
    station: null,
    line: null,
    tripEnds: null,
    followed: null,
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
      follow: (uuid: string | null) =>
        dispatch(uuid ? { type: 'follow', uuid } : { type: 'close', panel: 'followed' }),
      stopFollowing: () => dispatch({ type: 'close', panel: 'followed' }),
      closeStation: () => dispatch({ type: 'close', panel: 'station' }),
      closeLine: () => dispatch({ type: 'close', panel: 'line' }),
      closeTrip: () => dispatch({ type: 'close', panel: 'tripEnds' }),
    }),
    [],
  );

  return { station, line, tripEnds, followed, ...actions };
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
      return open(close(panels, 'followed'), 'station', action.station);
    case 'openLine':
      return open(close(panels, 'followed'), 'line', action.line);
    case 'planTrip':
      return open(
        close(close(panels, 'followed'), 'station'),
        'tripEnds',
        mergeEnds(panels.tripEnds ?? NO_ENDS, action.ends),
      );
    case 'follow':
      return open(panels, 'followed', action.uuid);
    case 'close':
      return close(panels, action.panel);
    case 'closeLatest': {
      const latest = panels.order.at(-1);
      return latest ? close(panels, latest) : panels;
    }
  }
}

/** Changer le contenu d'un panneau déjà ouvert ne le fait pas passer devant les autres. */
function open<P extends PanelName>(panels: Panels, panel: P, content: Panels[P]): Panels {
  const { order } = panels;
  return { ...panels, [panel]: content, order: order.includes(panel) ? order : [...order, panel] };
}

function close(panels: Panels, panel: PanelName): Panels {
  return { ...panels, [panel]: null, order: panels.order.filter((other) => other !== panel) };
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
