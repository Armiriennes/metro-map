import type { CSSProperties } from 'react';
import type { Line, Station } from '../transit/types';
import { AccessibleIcon, WalkIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import { ModeLogo } from '../ui/ModeLogo';
import { BADGE_SIZE, NAME_FONT_SIZE } from './planLayout';
import type { TransferRow } from './planLayout';
import styles from './PlanStop.module.css';

/** Ce que l'on peut faire depuis un plan, transmis à tous ses arrêts. */
export interface PlanActions {
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
}

interface PlanStopProps extends PlanActions {
  station: Station;
  isTerminus: boolean;
  isSelected: boolean;
  /** Nom incliné au-dessus du point, à plat au-dessus, ou à sa droite. */
  nameSide: 'tilted' | 'above' | 'right';
  transfers: TransferRow[];
  style: CSSProperties;
}

/** Un arrêt sur le plan : son nom, son point et ses correspondances. */
export function PlanStop({
  station,
  isTerminus,
  isSelected,
  nameSide,
  transfers,
  style,
  onSelectStation,
  onSelectLine,
}: PlanStopProps) {
  const stopKind = transfers.length > 0 ? 'transfer' : 'simple';

  return (
    <li className={styles.stop} data-name={nameSide} data-selected={isSelected} style={style}>
      <button
        className={styles.name}
        style={{ fontSize: NAME_FONT_SIZE }}
        data-terminus={isTerminus}
        aria-current={isSelected || undefined}
        onClick={() => onSelectStation(station)}
      >
        {station.name}
        {station.isAccessible && <AccessibleIcon width={13} />}
      </button>

      <span className={styles.dot} data-kind={isTerminus ? 'terminus' : stopKind} />

      <div className={styles.transfers}>
        {transfers.map((row, index) => (
          <TransferBadges key={index} row={row} onSelectLine={onSelectLine} />
        ))}
      </div>
    </li>
  );
}

interface TransferBadgesProps {
  row: TransferRow;
  onSelectLine: (line: Line) => void;
}

function TransferBadges({
  row: { logo, lines, onFoot, isContinued },
  onSelectLine,
}: TransferBadgesProps) {
  return (
    <div className={styles.row} data-continued={isContinued}>
      {onFoot && (
        <span className={styles.walk}>
          <WalkIcon width={13} />
        </span>
      )}
      {logo && (
        <span className={styles.logo}>
          <ModeLogo logo={logo} size={BADGE_SIZE} />
        </span>
      )}
      {lines.map((line) => (
        <button
          key={line.id}
          className={styles.transfer}
          aria-label={`Plan de la ligne ${line.name}`}
          onClick={() => onSelectLine(line)}
        >
          <LineBadge line={line} size={BADGE_SIZE} />
        </button>
      ))}
    </div>
  );
}
