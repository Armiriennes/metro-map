import { formatNumber } from '../transit/format';
import { getRides, getWalk } from '../transit/rides';
import { findNearest } from '../transit/search';
import { findTrips } from '../transit/trips';
import type { TripEnds, TripOptions } from '../transit/trips';
import type { Station } from '../transit/types';
import { EndMarker } from '../ui/EndMarker';
import styles from './NoTrip.module.css';

interface NoTripProps {
  from: Station;
  to: Station;
  options: TripOptions;
  onChangeEnds: (ends: Partial<TripEnds>) => void;
  onChangeOptions: (options: TripOptions) => void;
}

/** Dit pourquoi il n'y a pas de trajet, et propose de quoi en trouver un. */
export function NoTrip({ from, to, options, onChangeEnds, onChangeOptions }: NoTripProps) {
  const { excludedModes, isAccessibleOnly } = options;

  if (isAccessibleOnly && !(from.isAccessible && to.isAccessible)) {
    return (
      <div className={styles.message} role="status">
        {!from.isAccessible && (
          <Replacement end="from" station={from} other={to} onChange={onChangeEnds} />
        )}
        {!to.isAccessible && (
          <Replacement end="to" station={to} other={from} onChange={onChangeEnds} />
        )}
      </div>
    );
  }

  const allModes = { ...options, excludedModes: [] };
  if (excludedModes.length > 0 && findTrips(from, to, allModes).length > 0) {
    return (
      <div className={styles.message} role="status">
        <div>
          <strong className={styles.title}>Aucun trajet sans {excludedModes.join(' ni ')}</strong>
          <button className={styles.remedy} onClick={() => onChangeOptions(allModes)}>
            Reprendre tous les modes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.message} role="status">
      <p>
        <strong className={styles.title}>Aucun trajet</strong>
        {explain(from, to, isAccessibleOnly)}
      </p>
    </div>
  );
}

function explain(from: Station, to: Station, isAccessibleOnly: boolean): string {
  const isolated = [from, to].find(
    (station) => getRides(station).length === 0 && !getWalk(station),
  );
  if (isolated) return `${isolated.name} n'est sur le tracé d'aucune ligne.`;
  return isAccessibleOnly
    ? 'Il manque une correspondance accessible en chemin.'
    : 'Aucune ligne ne relie ces deux stations.';
}

interface ReplacementProps {
  end: keyof TripEnds;
  station: Station;
  /** L'autre bout du trajet, que l'on ne peut pas proposer. */
  other: Station;
  onChange: (ends: Partial<TripEnds>) => void;
}

/** Station accessible la plus proche d'une autre qui ne l'est pas. */
function Replacement({ end, station, other, onChange }: ReplacementProps) {
  const nearest = findNearest(station, (some) => some.isAccessible && some !== other);

  return (
    <div>
      <strong className={styles.title}>{station.name} n'est pas accessible</strong>
      {nearest && (
        <button className={styles.remedy} onClick={() => onChange({ [end]: nearest.station })}>
          <EndMarker end={end} size={12} />
          <span>Plutôt {nearest.station.name}</span>
          <span className={styles.distance}>à {formatNumber(nearest.distance)} blocs</span>
        </button>
      )}
    </div>
  );
}
