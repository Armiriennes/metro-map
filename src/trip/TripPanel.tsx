import type { Trip, TripEnds } from '../transit/trips';
import type { Line, Station } from '../transit/types';
import { CloseButton } from '../ui/CloseButton';
import { AccessibleIcon } from '../ui/icons';
import { Switch } from '../ui/Switch';
import { NoTrip } from './NoTrip';
import { TripForm } from './TripForm';
import { TripList } from './TripList';
import styles from './TripPanel.module.css';
import { TripSteps } from './TripSteps';

interface TripPanelProps {
  ends: TripEnds;
  trips: Trip[];
  /** Trajet détaillé dans le panneau et dessiné sur la carte. */
  trip: Trip | null;
  /** Ligne dont le plan est ouvert en bas de l'écran. */
  activeLine: Line | null;
  isAccessibleOnly: boolean;
  onChangeEnds: (ends: Partial<TripEnds>) => void;
  onToggleAccessible: (isAccessibleOnly: boolean) => void;
  onSelectTrip: (trip: Trip) => void;
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
  onClose: () => void;
}

/** Itinéraire : le départ et l'arrivée, les trajets proposés, et les étapes de celui que l'on choisit. */
export function TripPanel({
  ends,
  trips,
  trip,
  activeLine,
  isAccessibleOnly,
  onChangeEnds,
  onToggleAccessible,
  onSelectTrip,
  onSelectStation,
  onSelectLine,
  onClose,
}: TripPanelProps) {
  const { from, to } = ends;

  return (
    <section className={styles.panel} aria-label="Itinéraire">
      <h2 className={styles.title}>Itinéraire</h2>
      <TripForm ends={ends} isAccessibleOnly={isAccessibleOnly} onChange={onChangeEnds} />

      <div className={styles.option}>
        <Switch isOn={isAccessibleOnly} onChange={onToggleAccessible}>
          <AccessibleIcon width={14} />
          Stations accessibles seulement
        </Switch>
      </div>

      {(!from || !to) && (
        <p className={styles.hint}>Tape un nom, ou clique une station sur la carte.</p>
      )}
      {from && to && !trip && (
        <NoTrip from={from} to={to} isAccessibleOnly={isAccessibleOnly} onChange={onChangeEnds} />
      )}
      {trip && (
        <>
          <TripList trips={trips} selected={trip} onSelect={onSelectTrip} />
          <div className={styles.scroller}>
            <TripSteps
              trip={trip}
              activeLine={activeLine}
              onSelectStation={onSelectStation}
              onSelectLine={onSelectLine}
            />
          </div>
        </>
      )}

      <CloseButton label="Fermer l'itinéraire" onClick={onClose} />
    </section>
  );
}
