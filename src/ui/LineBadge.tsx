import type { CSSProperties } from 'react';
import type { Line } from '../transit/types';
import styles from './LineBadge.module.css';

interface LineBadgeProps {
  line: Line;
  /** Hauteur, en pixels. */
  size: number;
}

/** Pastille d'une ligne. Sa forme dépend du mode de transport, voir transit/modes.ts. */
export function LineBadge({ line, size }: LineBadgeProps) {
  const style = {
    '--size': `${size}px`,
    '--line-color': line.color,
    '--line-ink': line.ink,
  } as CSSProperties;

  return (
    <span className={styles[line.mode.badge]} style={style}>
      {line.label}
    </span>
  );
}
