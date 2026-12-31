/** Ce qui ressort sur la carte, par-dessus le reste du réseau : la ligne ouverte ou le trajet choisi. */
import { getStationPosition, getStationSpan, getStopPosition, ONE_LANE } from '../transit/bundles';
import type { StationSpan } from '../transit/bundles';
import { getStops } from '../transit/network';
import type { ShownNetwork } from '../transit/shownNetwork';
import { getFullPaths, getPartialPath } from '../transit/tracks';
import type { Trip, TripEnds } from '../transit/trips';
import type { BlockPosition, Line, Station } from '../transit/types';

export interface Highlight {
  tracks: HighlightedTrack[];
  stops: HighlightedStop[];
}

export interface HighlightedTrack {
  /** Absente pour un chemin à pied. */
  line?: Line;
  paths: BlockPosition[][];
}

export interface HighlightedStop {
  station: Station;
  role: 'stop' | 'transfer' | 'departure' | 'arrival';
  /** Sur le trait de la ligne, donc parfois un peu à côté de la station. */
  position: BlockPosition;
  /** Une pastille s'allonge pour couvrir toutes les lignes d'une voie partagée. */
  span: StationSpan;
}

export function highlightLine(network: ShownNetwork, line: Line, laneSize: number): Highlight {
  return {
    tracks: [{ line, paths: getFullPaths(network, line, laneSize) }],
    stops: getStops(line).map((station) => toStop(network, station, line, laneSize)),
  };
}

/** Un trajet, ou seulement son départ ou son arrivée tant que l'autre n'est pas choisi. */
export function highlightTrip(
  network: ShownNetwork,
  ends: TripEnds,
  trip: Trip | null,
  laneSize: number,
): Highlight {
  const legs = trip?.legs ?? [];

  const passed = legs.flatMap(({ line, stops }) =>
    line ? stops.slice(1, -1).map((station) => toStop(network, station, line, laneSize)) : [],
  );
  const stops = [
    ...passed,
    ...legs.slice(1).map(({ from }) => toHub(network, from, 'transfer', laneSize)),
    ...(ends.from ? [toHub(network, ends.from, 'departure', laneSize)] : []),
    ...(ends.to ? [toHub(network, ends.to, 'arrival', laneSize)] : []),
  ];

  return {
    tracks: legs.map(({ line, path }) => ({
      line,
      paths: [line ? getPartialPath(network, line, path, laneSize) : path],
    })),
    // Une pastille par station : le dernier rôle, plus important, remplace les autres.
    stops: [...new Map(stops.map((stop) => [stop.station, stop])).values()],
  };
}

function toStop(
  network: ShownNetwork,
  station: Station,
  line: Line,
  laneSize: number,
): HighlightedStop {
  const position = getStopPosition(network, station, line, laneSize);
  return { station, role: 'stop', position, span: ONE_LANE };
}

function toHub(
  network: ShownNetwork,
  station: Station,
  role: HighlightedStop['role'],
  laneSize: number,
): HighlightedStop {
  const position = getStationPosition(network, station, laneSize);
  return { station, role, position, span: getStationSpan(network, station) };
}
