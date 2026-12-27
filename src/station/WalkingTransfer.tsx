import { getLinesOf } from '../transit/network';
import type { Station } from '../transit/types';
import { LineList } from './LineList';
import styles from './WalkingTransfer.module.css';

/** Station voisine que l'on rejoint à pied, avec les lignes qu'elle ajoute. */
export function WalkingTransfer({ station }: { station: Station }) {
  const lines = getLinesOf(station);

  return (
    <section className={styles.transfer}>
      <header className={styles.header}>
        <span className={styles.icon}>🚶</span>
        <div>
          <span>CORRESPONDANCE PIÉTONNE</span>
          <h3 className={styles.name}>{station.name}</h3>
        </div>
      </header>

      {lines.length > 0 && (
        <div className={styles.lines}>
          <span className={styles.linesTitle}>Lignes accessibles :</span>
          <LineList lines={lines} />
        </div>
      )}
    </section>
  );
}
