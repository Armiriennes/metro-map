import { useState } from 'react';
import { groupByMode } from '../transit/modes';
import { lines } from '../transit/network';
import type { Line } from '../transit/types';
import { ChevronIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import styles from './LinesCard.module.css';

const groups = groupByMode(lines);

interface LinesCardProps {
  activeLine: Line | null;
  onSelectLine: (line: Line) => void;
}

/** Toutes les lignes, par mode de transport. Sert de légende et ouvre le plan d'une ligne. */
export function LinesCard({ activeLine, onSelectLine }: LinesCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <section className={styles.card}>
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
                    <LineBadge line={line} size={34} />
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
