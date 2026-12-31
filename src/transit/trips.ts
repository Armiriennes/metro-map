/**
 * Calcul d'itinéraire, par tours. Chaque tour ajoute un véhicule :
 *
 * 1. Au premier tour, on note en combien de temps on atteint chaque station sans changer.
 * 2. Aux tours suivants, on repart des stations notées au tour d'avant avec un véhicule de plus.
 *    Si l'on arrive quelque part plus tôt qu'avant, le nouveau temps remplace l'ancien.
 * 3. On s'arrête quand un tour n'améliore plus rien.
 *
 * On propose le meilleur trajet de chaque tour : celui qui a le moins de correspondances, puis ceux
 * qui en ont plus mais qui vont plus vite. C'est le principe de l'algorithme RAPTOR.
 */
import { getRides, getWalk } from './rides';
import type { Leg } from './rides';
import type { Station } from './types';

/** Descendre, changer de quai et remonter, en secondes. */
const TRANSFER_DURATION = 30;

/** Un gain plus petit, en secondes, n'est qu'une erreur d'arrondi du calcul. */
const ROUNDING_ERROR = 0.001;

/** Départ et arrivée d'un itinéraire. Ils valent null tant qu'ils ne sont pas choisis. */
export interface TripEnds {
  from: Station | null;
  to: Station | null;
}

/** Ce que l'on accepte de prendre, et ce que l'on préfère. */
export interface TripOptions {
  /** Modes de transport à ne pas prendre, par leur nom. */
  excludedModes: string[];
  /** Met en premier le trajet qui a le moins de correspondances, même s'il est plus long. */
  areTransfersAvoided: boolean;
  isAccessibleOnly: boolean;
}

export const DEFAULT_TRIP_OPTIONS: TripOptions = {
  excludedModes: [],
  areTransfersAvoided: false,
  isAccessibleOnly: false,
};

export interface Trip {
  legs: Leg[];
  /** Durée totale en secondes, correspondances comprises. */
  duration: number;
  transferCount: number;
}

/** Station atteinte : en combien de temps, et par où l'on est passé. */
interface Arrival {
  time: number;
  leg?: Leg;
  previous?: Arrival;
}

type LegFilter = (leg: Leg) => boolean;

/** Trajets proposés entre deux stations, le meilleur d'abord. */
export function findTrips(from: Station, to: Station, options: TripOptions): Trip[] {
  const { excludedModes, areTransfersAvoided, isAccessibleOnly } = options;
  const isUsable = (station: Station) => station.isAccessible || !isAccessibleOnly;
  if (from === to || !isUsable(from) || !isUsable(to)) return [];

  const isExcluded = ({ line }: Leg) =>
    line !== undefined && excludedModes.includes(line.mode.label);
  const isAllowed: LegFilter = (leg) => isUsable(leg.to) && !isExcluded(leg);

  let trips = search(from, to, (leg) => isAllowed(leg) && !isLocal(leg));
  if (trips.length === 0) {
    // Rien d'autre ne dessert le départ ou l'arrivée : on accepte un mode lent, mais seulement là.
    const isAtEnd = (leg: Leg) => leg.from === from || leg.to === to;
    trips = search(from, to, (leg) => isAllowed(leg) && (!isLocal(leg) || isAtEnd(leg)));
  }
  return areTransfersAvoided ? trips : trips.reverse();
}

/** Durée de la correspondance juste avant une étape. Marcher ou monter dans le premier véhicule n'en est pas une. */
export function getTransferDuration({ legs }: Trip, leg: Leg): number {
  const isFirstRide = leg === legs.find(({ line }) => line);
  return leg.line && !isFirstRide ? TRANSFER_DURATION : 0;
}

/**
 * Le calcul décrit en haut de ce fichier, limité aux étapes permises. Chaque trajet de la liste a
 * plus de correspondances que le précédent, et va plus vite.
 */
function search(from: Station, to: Station, isAllowed: LegFilter): Trip[] {
  const arrivals = new Map<Station, Arrival>([[from, { time: 0 }]]);
  const trips: Trip[] = [];
  const getTime = (station: Station) => arrivals.get(station)?.time ?? Infinity;

  /** Fait une étape de plus, et la retient si elle mène quelque part plus tôt. */
  function take(leg: Leg, previous: Arrival, wait: number, improved: Map<Station, Arrival>) {
    const time = previous.time + wait + leg.duration;
    // Une station plus lointaine que la meilleure arrivée connue ne mènera à rien.
    const limit = Math.min(getTime(leg.to), getTime(to)) - ROUNDING_ERROR;
    if (time >= limit || !isAllowed(leg)) return;

    const arrival = { time, leg, previous };
    arrivals.set(leg.to, arrival);
    improved.set(leg.to, arrival);
  }

  /** Termine un tour : on peut encore marcher, puis on retient le trajet s'il est meilleur. */
  function finishRound(improved: Map<Station, Arrival>) {
    for (const [station, arrival] of [...improved]) {
      const walk = getWalk(station);
      if (walk) take(walk, arrival, 0, improved);
    }
    const best = improved.get(to);
    if (best) trips.push(toTrip(best));
  }

  let improved = new Map(arrivals);
  finishRound(improved);

  for (let round = 1; improved.size > 0; round++) {
    const wait = round === 1 ? 0 : TRANSFER_DURATION;
    const next = new Map<Station, Arrival>();
    for (const [station, arrival] of improved) {
      for (const ride of getRides(station)) take(ride, arrival, wait, next);
    }
    finishRound(next);
    improved = next;
  }
  return trips;
}

/** Remonte d'une arrivée jusqu'au départ. */
function toTrip(arrival: Arrival): Trip {
  const legs: Leg[] = [];
  for (let step: Arrival | undefined = arrival; step?.leg; step = step.previous) {
    legs.unshift(step.leg);
  }
  const rideCount = legs.filter((leg) => leg.line).length;
  return { legs, duration: arrival.time, transferCount: Math.max(0, rideCount - 1) };
}

function isLocal({ line }: Leg): boolean {
  return line?.mode.isLocal ?? false;
}
