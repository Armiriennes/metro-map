import styles from './EndMarker.module.css';

interface EndMarkerProps {
  end: 'from' | 'to';
  /** Diamètre, en pixels. */
  size?: number;
}

/** Repère d'un itinéraire : un cercle vide pour le départ, plein pour l'arrivée. */
export function EndMarker({ end, size = 13 }: EndMarkerProps) {
  return <span className={styles[end]} style={{ width: size, height: size }} aria-hidden />;
}
