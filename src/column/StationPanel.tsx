import { useEffect, useRef } from 'react';
import { getTermini } from '../transit/linePlan';
import type { Line, Station } from '../transit/types';
import { CloseButton } from '../ui/CloseButton';
import { AccessibleIcon, ChevronIcon, WalkIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import { ModeLogo } from '../ui/ModeLogo';
import { useCopy } from '../ui/useCopy';
import styles from './StationPanel.module.css';
import { StationPhoto } from './StationPhoto';

interface StationPanelProps {
  station: Station;
  /** Ligne dont le plan est ouvert en bas de l'écran. */
  activeLine: Line | null;
  onSelectLine: (line: Line) => void;
  onSelectStation: (station: Station) => void;
  onClose: () => void;
}

/** Fiche d'une station, dans la colonne de gauche. */
export function StationPanel({
  station,
  activeLine,
  onSelectLine,
  onSelectStation,
  onClose,
}: StationPanelProps) {
  const { lines, walkingTransfer } = station;
  const scroller = useRef<HTMLDivElement>(null);

  // Le plan raccourcit la fiche : la ligne que l'on vient d'ouvrir doit y rester visible.
  useEffect(() => {
    scroller.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [activeLine]);

  return (
    <aside className={styles.panel} aria-label={`Station ${station.name}`}>
      <div className={styles.body}>
        <div ref={scroller} className={styles.scroller}>
          <StationPhoto station={station} />

          <div className={styles.content}>
            <StationHeader station={station} />

            {lines.length > 0 && (
              <section>
                <h2 className={styles.title}>Lignes</h2>
                <ul className={styles.lines}>
                  {lines.map((line) => (
                    <li key={line.id}>
                      <LineRow line={line} isActive={line === activeLine} onSelect={onSelectLine} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {walkingTransfer && (
              <section>
                <h2 className={styles.title}>Correspondance à pied</h2>
                <NearbyStation station={walkingTransfer} onSelect={onSelectStation} />
              </section>
            )}
          </div>
        </div>

        <CloseButton label="Fermer la fiche" onClick={onClose} />
      </div>
    </aside>
  );
}

function StationHeader({ station: { name, x, z, isAccessible } }: { station: Station }) {
  const { isCopied, copy } = useCopy();

  return (
    <header>
      <h1 className={styles.name}>
        {name} {isAccessible && <AccessibleIcon width={22} />}
      </h1>
      <div className={styles.position}>
        <span>X {x}</span>
        <span>Z {z}</span>
        <button className={styles.copy} onClick={() => copy(`${x} ${z}`)}>
          {isCopied ? 'Copié' : 'Copier'}
        </button>
      </div>
    </header>
  );
}

interface LineRowProps {
  line: Line;
  isActive: boolean;
  onSelect: (line: Line) => void;
}

function LineRow({ line, isActive, onSelect }: LineRowProps) {
  return (
    <button className={styles.line} aria-pressed={isActive} onClick={() => onSelect(line)}>
      <span className={styles.badge}>
        {line.mode.logo && <ModeLogo logo={line.mode.logo} size={24} />}
        <LineBadge line={line} size={26} />
      </span>
      <span className={styles.termini}>{formatTermini(line)}</span>
      <ChevronIcon />
    </button>
  );
}

/** « Nationale SNCA ⇔ Le Mas d'Herdix / Stronghold » pour une ligne qui se divise. */
function formatTermini(line: Line): string {
  const { left, right } = getTermini(line);
  return [left, right]
    .filter((side) => side.length > 0)
    .map((side) => side.map((station) => station.name).join(' / '))
    .join(' ⇔ ');
}

interface NearbyStationProps {
  station: Station;
  onSelect: (station: Station) => void;
}

function NearbyStation({ station, onSelect }: NearbyStationProps) {
  return (
    <button className={styles.nearby} onClick={() => onSelect(station)}>
      <WalkIcon width={16} />
      <span className={styles.nearbyName}>{station.name}</span>
      <span className={styles.nearbyLines}>
        {station.lines.map((line) => (
          <LineBadge key={line.id} line={line} size={24} />
        ))}
      </span>
      <ChevronIcon />
    </button>
  );
}
