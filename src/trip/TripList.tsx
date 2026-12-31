import { Fragment } from 'react';
import { formatCount, formatDuration } from '../transit/format';
import type { Trip } from '../transit/trips';
import { ChevronIcon, WalkIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import styles from './TripList.module.css';

interface TripListProps {
  trips: Trip[];
  selected: Trip;
  onSelect: (trip: Trip) => void;
}

/** Trajets proposés : la durée de chacun, puis les lignes qu'il emprunte. */
export function TripList({ trips, selected, onSelect }: TripListProps) {
  return (
    <ul className={styles.list} aria-label="Trajets proposés">
      {trips.map((trip, index) => (
        <li key={index}>
          <button
            className={styles.trip}
            aria-label={describe(trip)}
            aria-pressed={trip === selected}
            onClick={() => onSelect(trip)}
          >
            <span className={styles.duration}>{formatDuration(trip.duration)}</span>
            <span className={styles.lines}>
              {trip.legs.map((leg, position) => (
                <Fragment key={position}>
                  {position > 0 && <ChevronIcon width={5} />}
                  {leg.line ? <LineBadge line={leg.line} size={22} /> : <WalkIcon width={12} />}
                </Fragment>
              ))}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function describe({ duration, transferCount, legs }: Trip): string {
  const names = legs.map(({ line }) => line?.name ?? 'à pied').join(', ');
  const transfers = transferCount > 0 ? `, ${formatCount(transferCount, 'correspondance')}` : '';
  return `${formatDuration(duration)}${transfers} : ${names}`;
}
