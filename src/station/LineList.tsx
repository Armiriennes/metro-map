import { getTermini } from '../transit/network';
import type { Line } from '../transit/types';
import { LineBadge } from './LineBadge';
import styles from './LineList.module.css';

export function LineList({ lines }: { lines: Line[] }) {
  return (
    <ul className={styles.list}>
      {lines.map((line) => (
        <li key={line.id} className={styles.row}>
          <LineBadge line={line} />
          <Termini line={line} />
        </li>
      ))}
    </ul>
  );
}

function Termini({ line }: { line: Line }) {
  const termini = getTermini(line);
  if (!termini) return null;
  const [start, end] = termini;

  return (
    <div className={styles.termini}>
      <span className={styles.separator}>|</span>
      <span className={styles.names}>
        {start.name} <b>⇔</b> {end.name}
      </span>
    </div>
  );
}
