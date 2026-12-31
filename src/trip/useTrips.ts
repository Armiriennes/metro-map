import { useMemo, useState } from 'react';
import { findTrips } from '../transit/trips';
import type { Trip, TripEnds } from '../transit/trips';

/** Trajets proposés entre deux stations, et celui que l'on regarde. */
export function useTrips(ends: TripEnds | null, isAccessibleOnly: boolean) {
  const { from, to } = ends ?? {};
  const trips = useMemo(
    () => (from && to ? findTrips(from, to, isAccessibleOnly) : []),
    [from, to, isAccessibleOnly],
  );

  // Dès que la liste change, le trajet choisi n'en fait plus partie : on revient au plus rapide.
  const [chosen, setChosen] = useState<Trip | null>(null);
  const trip = chosen && trips.includes(chosen) ? chosen : (trips.at(0) ?? null);

  return { trips, trip, selectTrip: setChosen };
}
