import { describeTermini } from '../transit/linePlan';
import type { Line } from '../transit/types';
import { LineBadge } from './LineBadge';
import styles from './LineTitle.module.css';
import { ModeLogo } from './ModeLogo';

/** Une ligne en toutes lettres : logo, pastille et terminus. */
export function LineTitle({ line }: { line: Line }) {
  return (
    <span className={styles.title}>
      <span className={styles.badges}>
        {line.mode.logo && <ModeLogo logo={line.mode.logo} size={20} />}
        <LineBadge line={line} size={22} />
      </span>
      {describeTermini(line)}
    </span>
  );
}
