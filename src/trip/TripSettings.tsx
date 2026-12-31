import { groupByMode } from '../transit/modes';
import { lines } from '../transit/network';
import type { TripOptions } from '../transit/trips';
import { AccessibleIcon, DirectIcon } from '../ui/icons';
import { Switch } from '../ui/Switch';
import styles from './TripSettings.module.css';

const modes = groupByMode(lines).map(({ label }) => label);

interface TripSettingsProps {
  options: TripOptions;
  onChange: (options: TripOptions) => void;
}

/** Réglages de l'itinéraire : les modes de transport à prendre, puis deux préférences. */
export function TripSettings({ options, onChange }: TripSettingsProps) {
  const { excludedModes, areTransfersAvoided, isAccessibleOnly } = options;

  /** Exclut un mode, ou le reprend s'il l'était. La liste garde l'ordre d'affichage. */
  function toggle(mode: string) {
    const isExcluded = (other: string) => excludedModes.includes(other) !== (other === mode);
    onChange({ ...options, excludedModes: modes.filter(isExcluded) });
  }

  return (
    <div className={styles.settings}>
      <div className={styles.modes} role="group" aria-label="Modes de transport à prendre">
        {modes.map((mode) => {
          const isTaken = !excludedModes.includes(mode);
          return (
            <button
              key={mode}
              className={styles.mode}
              aria-pressed={isTaken}
              title={isTaken ? `Exclure : ${mode}` : `Reprendre : ${mode}`}
              onClick={() => toggle(mode)}
            >
              {mode}
            </button>
          );
        })}
      </div>

      <Switch
        isOn={areTransfersAvoided}
        onChange={(isOn) => onChange({ ...options, areTransfersAvoided: isOn })}
      >
        <DirectIcon />
        Le moins de correspondances
      </Switch>
      <Switch
        isOn={isAccessibleOnly}
        onChange={(isOn) => onChange({ ...options, isAccessibleOnly: isOn })}
      >
        <AccessibleIcon width={14} />
        Stations accessibles seulement
      </Switch>
    </div>
  );
}
