import type { CSSProperties } from 'react';
import type { TransportMode } from '../transit/modes';
import styles from './ModeLogo.module.css';

interface ModeLogoProps {
  logo: NonNullable<TransportMode['logo']>;
  /** Hauteur, en pixels. */
  size: number;
}

/** Logo du mode de transport, placé devant les pastilles de lignes. */
export function ModeLogo({ logo, size }: ModeLogoProps) {
  return (
    <span className={styles[logo]} style={{ '--size': `${size}px` } as CSSProperties}>
      {logo}
    </span>
  );
}
