import { formatDuration } from '../transit/format';
import type { Trip, TripEnds } from '../transit/trips';
import { ChevronIcon, TripIcon } from '../ui/icons';
import styles from './FoldedTrip.module.css';

interface FoldedTripProps {
  ends: TripEnds;
  trip: Trip | null;
  onUnfold: () => void;
}

/** Itinéraire replié en une ligne, pendant qu'une fiche de station est ouverte. */
export function FoldedTrip({ ends: { from, to }, trip, onUnfold }: FoldedTripProps) {
  return (
    <button className={styles.bar} aria-expanded={false} onClick={onUnfold}>
      <TripIcon />
      <span className={styles.ends}>{from && to ? `${from.name} → ${to.name}` : 'Itinéraire'}</span>
      {trip && <span className={styles.duration}>{formatDuration(trip.duration)}</span>}
      <ChevronIcon width={6} />
    </button>
  );
}
