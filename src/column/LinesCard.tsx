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
  /** Une fiche de station est ouverte en dessous : la liste se replie pour lui laisser la place. */
  isAboveStation: boolean;
  areNamesShown: boolean;
  onSelectLine: (line: Line) => void;
  onToggleNames: (areShown: boolean) => void;
}

/** Toutes les lignes, par mode de transport. Sert de légende et ouvre le plan d'une ligne. */
export function LinesCard({
  activeLine,
  isAboveStation,
  areNamesShown,
  onSelectLine,
  onToggleNames,
}: LinesCardProps) {
  // Deux réglages, un par situation : déplier la liste au-dessus d'une fiche ne change rien au repos.
  const [isExpandedAlone, setIsExpandedAlone] = useState(true);
  const [isExpandedAbove, setIsExpandedAbove] = useState(false);
  const isExpanded = isAboveStation ? isExpandedAbove : isExpandedAlone;
  const setIsExpanded = isAboveStation ? setIsExpandedAbove : setIsExpandedAlone;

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
        <Switch label="Noms des stations" isOn={areNamesShown} onChange={onToggleNames} />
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
