import type { Trip, TripEnds, TripOptions } from '../transit/trips';
import type { Line, Station } from '../transit/types';
import { CloseButton } from '../ui/CloseButton';
import { useActiveLineInView } from '../ui/useActiveLineInView';
import { NoTrip } from './NoTrip';
import { TripForm } from './TripForm';
import { TripList } from './TripList';
import styles from './TripPanel.module.css';
import { TripSettings } from './TripSettings';
import { TripSteps } from './TripSteps';

interface TripPanelProps {
  ends: TripEnds;
  options: TripOptions;
  trips: Trip[];
  /** Trajet détaillé dans le panneau et dessiné sur la carte. */
  trip: Trip | null;
  /** Ligne dont le plan est ouvert en bas de l'écran. */
  activeLine: Line | null;
  onChangeEnds: (ends: Partial<TripEnds>) => void;
  onChangeOptions: (options: TripOptions) => void;
  onSelectTrip: (trip: Trip) => void;
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
  onClose: () => void;
}

/** Itinéraire : le départ et l'arrivée, les réglages, les trajets proposés, et les étapes de celui que l'on choisit. */
export function TripPanel({
  ends,
  options,
  trips,
  trip,
  activeLine,
  onChangeEnds,
  onChangeOptions,
  onSelectTrip,
  onSelectStation,
  onSelectLine,
  onClose,
}: TripPanelProps) {
  const { from, to } = ends;
  const steps = useActiveLineInView(activeLine);

  return (
    <section className={styles.panel} aria-label="Itinéraire">
      <h2 className={styles.title}>Itinéraire</h2>
      <TripForm ends={ends} isAccessibleOnly={options.isAccessibleOnly} onChange={onChangeEnds} />

      <div className={styles.body} data-scroller>
        <TripSettings options={options} onChange={onChangeOptions} />

        {(!from || !to) && (
          <p className={styles.hint}>Tape un nom, ou clique une station sur la carte.</p>
        )}
        {from && to && !trip && (
          <NoTrip
            from={from}
            to={to}
            options={options}
            onChangeEnds={onChangeEnds}
            onChangeOptions={onChangeOptions}
          />
        )}
        {trip && (
          <>
            <TripList trips={trips} selected={trip} onSelect={onSelectTrip} />
            <div ref={steps} className={styles.steps}>
              <TripSteps
                trip={trip}
                activeLine={activeLine}
                onSelectStation={onSelectStation}
                onSelectLine={onSelectLine}
              />
            </div>
          </>
        )}
      </div>

      <CloseButton label="Fermer l'itinéraire" onClick={onClose} />
    </section>
  );
}
