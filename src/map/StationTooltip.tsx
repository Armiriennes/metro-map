import { Tooltip } from 'react-leaflet';
import type { Station } from '../transit/types';
import { LineBadge } from '../ui/LineBadge';
import styles from './StationTooltip.module.css';

/** Au survol d'une station : son nom et ses lignes. */
export function StationTooltip({ station }: { station: Station }) {
  return (
    // Sans « pane », l'infobulle resterait dans le calque des stations, derrière les pastilles.
    <Tooltip
      pane="tooltipPane"
      direction="top"
      offset={[0, -12]}
      opacity={1}
      className={styles.tooltip}
    >
      <strong className={styles.name}>{station.name}</strong>
      <span className={styles.badges}>
        {station.lines.map((line) => (
          <LineBadge key={line.id} line={line} size={24} />
        ))}
      </span>
    </Tooltip>
  );
}
