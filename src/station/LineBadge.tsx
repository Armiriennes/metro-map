import type { Line } from '../transit/types';
import styles from './LineBadge.module.css';

interface TransportMode {
  logo: string;
  /** Raccourcit le nom de la ligne pour qu'il tienne dans la pastille. */
  shorten?: (lineName: string) => string;
}

/**
 * Signalétique de chaque mode de transport, indexée par le champ « type » de lines.json.
 * Pour en ajouter un : une entrée ici, et son style dans LineBadge.module.css.
 */
const MODES: Record<string, TransportMode | undefined> = {
  Metro: {
    logo: 'M',
    // « M1 bis » devient « 1b ».
    shorten: (name) => name.replace(/^M\s*/i, '').replace(/\s*bis$/i, 'b'),
  },
  RER: {
    logo: 'RER',
    shorten: (name) => name.replace(/^RER\s*/i, ''),
  },
  TGV: {
    logo: 'TGV',
    // « LGV 1a » devient « 1 » : un embranchement garde le numéro de sa ligne principale.
    shorten: (name) => name.replace(/^LGV\s*/i, '').replace(/(\d+)[a-z]/i, '$1'),
  },
  Funiculaire: { logo: '🚡' },
  Telecabine: { logo: '🚠' },
};

/** Logo du mode de transport et pastille de la ligne, façon RATP / SNCF. */
export function LineBadge({ line }: { line: Line }) {
  const mode = MODES[line.type];

  if (!mode) {
    return (
      <span className={styles.fallback} style={{ backgroundColor: line.color }}>
        <span className={styles.fallbackType}>{line.type}</span>
        {line.name}
      </span>
    );
  }

  return (
    <span className={styles.badge} data-mode={line.type}>
      <span className={styles.logo}>{mode.logo}</span>
      <span className={styles.number} style={{ backgroundColor: line.color }}>
        {mode.shorten?.(line.name) ?? line.name}
      </span>
    </span>
  );
}
