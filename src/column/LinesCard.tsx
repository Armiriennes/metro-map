import { groupByMode } from '../transit/modes';
import { lines } from '../transit/network';
import type { Line } from '../transit/types';
import { LineBadge } from '../ui/LineBadge';
import { Switch } from '../ui/Switch';
import { LayerCard } from './LayerCard';
import styles from './LinesCard.module.css';

const groups = groupByMode(lines);

interface LinesCardProps {
  activeLine: Line | null;
  isSharingColumn: boolean;
  /** Modes de transport affichés sur la carte, par leur nom. */
  shownModes: string[];
  areNamesShown: boolean;
  onSelectLine: (line: Line) => void;
  onToggleLines: (areShown: boolean) => void;
  onToggleMode: (mode: string, isShown: boolean) => void;
  onToggleNames: (areShown: boolean) => void;
}

/** Toutes les lignes, par mode de transport. Sert de légende, ouvre le plan d'une ligne et masque un mode. */
export function LinesCard({
  activeLine,
  isSharingColumn,
  shownModes,
  areNamesShown,
  onSelectLine,
  onToggleLines,
  onToggleMode,
  onToggleNames,
}: LinesCardProps) {
  const areLinesShown = shownModes.length > 0;

  return (
    <LayerCard
      title="Lignes"
      isShown={areLinesShown}
      onToggle={onToggleLines}
      isSharingColumn={isSharingColumn}
    >
      <dl className={styles.groups}>
        {groups.map((group) => (
          <div key={group.label} className={styles.group}>
            <dt>{group.label}</dt>
            <dd className={styles.lines}>
              {group.lines.map((line) => (
                <button
                  key={line.id}
                  className={styles.line}
                  aria-label={`Plan de la ligne ${line.name}`}
                  aria-pressed={line === activeLine}
                  onClick={() => onSelectLine(line)}
                >
                  <LineBadge line={line} size={26} />
                </button>
              ))}
            </dd>
            <dd className={styles.toggle}>
              <Switch
                isOn={shownModes.includes(group.label)}
                onChange={(isShown) => onToggleMode(group.label, isShown)}
                label={`Afficher les lignes ${group.label}`}
              />
            </dd>
          </div>
        ))}
      </dl>

      {areLinesShown && (
        <div className={styles.names}>
          <Switch isOn={areNamesShown} onChange={onToggleNames}>
            Noms des stations
          </Switch>
        </div>
      )}
    </LayerCard>
  );
}
