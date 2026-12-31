/** Ce qui ressort sur la carte, par-dessus le reste du réseau : la ligne ouverte ou le trajet choisi. */
import { getFullPaths, getPartialPath, getStationSpan, getStopPosition } from '../transit/bundles';
import type { StationSpan } from '../transit/bundles';
import { getStops } from '../transit/network';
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

const ONE_LANE: StationSpan = { lanes: 0, angle: 0 };

export function highlightLine(line: Line, laneSize: number): Highlight {
  return {
    tracks: [{ line, paths: getFullPaths(line, laneSize) }],
    stops: getStops(line).map((station) => toStop(station, line, laneSize)),
  };
}

/** Un trajet, ou seulement son départ ou son arrivée tant que l'autre n'est pas choisi. */
export function highlightTrip(ends: TripEnds, trip: Trip | null, laneSize: number): Highlight {
  const legs = trip?.legs ?? [];

  const passed = legs.flatMap(({ line, stops }) =>
    line ? stops.slice(1, -1).map((station) => toStop(station, line, laneSize)) : [],
  );
  const stops = [
    ...passed,
    ...legs.slice(1).map(({ from }) => toHub(from, 'transfer')),
    ...(ends.from ? [toHub(ends.from, 'departure')] : []),
    ...(ends.to ? [toHub(ends.to, 'arrival')] : []),
  ];

  return {
    tracks: legs.map(({ line, path }) => ({
      line,
      paths: [line ? getPartialPath(line, path, laneSize) : path],
    })),
    // Une pastille par station : le dernier rôle, plus important, remplace les autres.
    stops: [...new Map(stops.map((stop) => [stop.station, stop])).values()],
  };
}

function toStop(station: Station, line: Line, laneSize: number): HighlightedStop {
  const position = getStopPosition(station, line, laneSize);
  return { station, role: 'stop', position, span: ONE_LANE };
}

function toHub(station: Station, role: HighlightedStop['role']): HighlightedStop {
  return { station, role, position: station, span: getStationSpan(station) };
}
