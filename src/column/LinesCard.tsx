import { useState } from 'react';
import { groupByMode } from '../transit/modes';
import { lines } from '../transit/network';
import type { Line } from '../transit/types';
import { ChevronIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import { Switch } from '../ui/Switch';
import styles from './LinesCard.module.css';

const groups = groupByMode(lines);

interface LinesCardProps {
  activeLine: Line | null;
  /** Une fiche ou un itinéraire est ouvert dans la colonne : la liste se replie pour lui laisser la place. */
  isSharingColumn: boolean;
  areNamesShown: boolean;
  onSelectLine: (line: Line) => void;
  onToggleNames: (areShown: boolean) => void;
}

/** Toutes les lignes, par mode de transport. Sert de légende et ouvre le plan d'une ligne. */
export function LinesCard({
  activeLine,
  isSharingColumn,
  areNamesShown,
  onSelectLine,
  onToggleNames,
}: LinesCardProps) {
  // Deux réglages, un par situation : déplier la liste à côté d'une fiche ne change rien au repos.
  const [isExpandedAlone, setIsExpandedAlone] = useState(true);
  const [isExpandedShared, setIsExpandedShared] = useState(false);
  const isExpanded = isSharingColumn ? isExpandedShared : isExpandedAlone;
  const setIsExpanded = isSharingColumn ? setIsExpandedShared : setIsExpandedAlone;

  return (
    <section className={styles.card}>
      <header className={styles.header}>
        <h2>
          <button
            className={styles.title}
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            Lignes
            <ChevronIcon />
          </button>
        </h2>
        <Switch isOn={areNamesShown} onChange={onToggleNames}>
          Noms des stations
        </Switch>
      </header>

      {isExpanded && (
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
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
