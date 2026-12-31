import { useEffect, useRef } from 'react';
import type { TripEnds } from '../transit/trips';
import { EndMarker } from '../ui/EndMarker';
import { SwapIcon } from '../ui/icons';
import { StationPicker } from '../ui/StationPicker';
import styles from './TripForm.module.css';

interface TripFormProps {
  ends: TripEnds;
  isAccessibleOnly: boolean;
  onChange: (ends: Partial<TripEnds>) => void;
}

/** Les deux champs, départ et arrivée. */
export function TripForm({ ends: { from, to }, isAccessibleOnly, onChange }: TripFormProps) {
  const fromInput = useRef<HTMLInputElement>(null);
  const toInput = useRef<HTMLInputElement>(null);

  // Le curseur va de lui-même dans le premier champ vide.
  useEffect(() => {
    if (!from) fromInput.current?.focus();
    else if (!to) toInput.current?.focus();
  }, [from, to]);

  return (
    <div className={styles.form}>
      <div className={styles.fields}>
        <StationPicker
          className={styles.field}
          label="Départ"
          icon={<EndMarker end="from" />}
          inputRef={fromInput}
          station={from}
          excluded={to}
          isAccessibleOnly={isAccessibleOnly}
          onPick={(station) => onChange({ from: station })}
        />
        <StationPicker
          className={styles.field}
          label="Arrivée"
          icon={<EndMarker end="to" />}
          inputRef={toInput}
          station={to}
          excluded={from}
          isAccessibleOnly={isAccessibleOnly}
          onPick={(station) => onChange({ to: station })}
        />
      </div>

      <button
        className={styles.swap}
        aria-label="Inverser le départ et l'arrivée"
        title="Inverser"
        onClick={() => onChange({ from: to, to: from })}
      >
        <SwapIcon />
      </button>
    </div>
  );
}
