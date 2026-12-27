import { getLinesOf, getWalkingTransfer } from '../transit/network';
import type { Station } from '../transit/types';
import { LineList } from './LineList';
import styles from './StationPanel.module.css';
import { StationPhoto } from './StationPhoto';
import { WalkingTransfer } from './WalkingTransfer';

interface StationPanelProps {
  station: Station;
  onClose: () => void;
}

export function StationPanel({ station, onClose }: StationPanelProps) {
  const walkingTransfer = getWalkingTransfer(station);

  return (
    <aside className={styles.panel}>
      <button className={styles.close} onClick={onClose} aria-label="Fermer la fiche">
        ✕
      </button>

      <header>
        <span className={styles.kind}>Station de Transport</span>
        <h2 className={styles.name}>
          {station.name} {station.isAccessible && <span title="Station accessible PMR">♿</span>}
        </h2>
        <div className={styles.position}>
          <span>X: {station.x}</span>
          <span>Z: {station.z}</span>
        </div>
      </header>

      <StationPhoto station={station} />

      <section>
        <h3 className={styles.sectionTitle}>Lignes en correspondance</h3>
        <LineList lines={getLinesOf(station)} />
      </section>

      {walkingTransfer && <WalkingTransfer station={walkingTransfer} />}
    </aside>
  );
}
