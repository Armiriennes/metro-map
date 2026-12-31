/** Étapes possibles d'un itinéraire : une ligne prise sans en descendre, ou un bout de chemin à pied. */
import { getLength, getPathLength } from './geometry';
import { getRoutes } from './linePlan';
import { getStopsOn, isStation, lines } from './network';
import type { Line, Station, TrackNode } from './types';

/** Vitesse de marche dans Minecraft, en blocs par seconde. */
const WALKING_SPEED = 4.317;

export interface Leg {
  from: Station;
  to: Station;
  /** Absente quand on marche. */
  line?: Line;
  /** Nœuds traversés, départ et arrivée compris. */
  path: TrackNode[];
  /** Arrêts desservis, départ et arrivée compris. */
  stops: Station[];
  /** Terminus dans le sens du trajet : plusieurs tant que la ligne ne s'est pas divisée. */
  termini: Station[];
  /** Longueur, en blocs. */
  length: number;
  /** Durée, en secondes. */
  duration: number;
}

const rides = collectRides();

/** Tout ce que l'on peut atteindre depuis une station sans changer de véhicule. */
export function getRides(station: Station): Leg[] {
  return rides.get(station) ?? [];
}

/** Chemin vers la station voisine, si les deux sont reliées à pied. */
export function getWalk(from: Station): Leg | undefined {
  const to = from.walkingTransfer;
  if (!to) return undefined;

  const length = getLength({ from, to });
  const both = [from, to];
  return {
    from,
    to,
    path: both,
    stops: both,
    termini: [],
    length,
    duration: length / WALKING_SPEED,
  };
}

function collectRides(): Map<Station, Leg[]> {
  const found = new Map<Station, Leg[]>();
  for (const ride of lines.flatMap(getLineRides)) {
    found.set(ride.from, [...(found.get(ride.from) ?? []), ride]);
  }
  return found;
}

/** Trajets directs d'une ligne, dans les deux sens : un seul entre deux stations, le plus court. */
function getLineRides(line: Line): Leg[] {
  const best = new Map<string, Leg>();

  for (const route of getRoutes(line).flatMap((route) => [route, [...route].reverse()])) {
    for (const ride of readRides(line, route)) {
      const key = `${ride.from.id}-${ride.to.id}`;
      const known = best.get(key);
      if (!known || ride.length < known.length) best.set(key, ride);
      // Avant de se diviser, une ligne mène à plusieurs terminus par le même chemin.
      else if (ride.length === known.length) {
        known.termini = [...new Set([...known.termini, ...ride.termini])];
      }
    }
  }
  return [...best.values()];
}

/** Trajets d'un arrêt vers tous les suivants, sur un tracé que l'on suit dans l'ordre. */
function readRides(line: Line, route: TrackNode[]): Leg[] {
  const served = getStopsOn(route, line);
  // Une ligne circulaire passe deux fois par la même station : on retient des places, pas des stations.
  const places = route.flatMap((node, place) =>
    isStation(node) && served.includes(node) ? place : [],
  );

  return places.flatMap((start, order) =>
    places
      .slice(order + 1)
      .filter((end) => route[end] !== route[start])
      .map((end) => {
        const path = route.slice(start, end + 1);
        const stops = getStopsOn(path, line);
        const length = getPathLength(path);
        return {
          from: stops[0],
          to: stops[stops.length - 1],
          line,
          path,
          stops,
          termini: served.slice(-1),
          length,
          duration: length / line.mode.speed,
        };
      }),
  );
}
