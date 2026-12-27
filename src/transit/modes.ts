import type { Line } from './types';

export interface TransportMode {
  /** Nom affiché dans la liste des lignes. Les modes de même nom y sont regroupés. */
  label: string;
  /** Logo placé devant la pastille de la ligne. */
  logo?: 'M' | 'RER' | 'TGV';
  /** Forme de la pastille. « bars » : l'indice est entre deux barres, comme pour les trams. */
  badge: 'round' | 'square' | 'bars';
  /** Trait sur la carte. */
  track: 'solid' | 'hollow' | 'dotted' | 'dashed';
  /** Raccourcit le nom de la ligne pour qu'il tienne dans la pastille. */
  shorten?: (lineName: string) => string;
}

const CABLE: TransportMode = { label: 'Câble', badge: 'square', track: 'dashed' };

/**
 * Un style par mode de transport, indexé par le champ « type » de lines.json.
 * L'ordre de la table est celui de l'affichage. Pour ajouter un mode, il suffit d'une entrée.
 */
const MODES: Record<string, TransportMode | undefined> = {
  Metro: {
    label: 'Métro',
    logo: 'M',
    badge: 'round',
    track: 'solid',
    // « M1 bis » devient « 1b ».
    shorten: (name) => name.replace(/^M\s*/i, '').replace(/\s*bis$/i, 'b'),
  },
  RER: {
    label: 'RER',
    logo: 'RER',
    badge: 'square',
    track: 'dotted',
    shorten: (name) => name.replace(/^RER\s*/i, ''),
  },
  TGV: {
    label: 'TGV',
    logo: 'TGV',
    badge: 'square',
    track: 'dotted',
    shorten: (name) => name.replace(/^LGV\s*/i, ''),
  },
  Telecabine: CABLE,
  Funiculaire: CABLE,
  Tram: { label: 'Tram', badge: 'bars', track: 'hollow' },
};

export function getMode(type: string): TransportMode {
  return MODES[type] ?? { label: type, badge: 'square', track: 'solid' };
}

const DISPLAY_ORDER = Object.values(MODES).map((mode) => mode?.label);

/** Range « 2 » avant « 10 ». Créé une seule fois : c'est bien plus rapide que localeCompare. */
const collator = new Intl.Collator('fr', { numeric: true });

type Labelled = Pick<Line, 'label' | 'mode'>;

/** Range des lignes par mode, dans l'ordre de la table, puis par indice. */
export function sortLines<T extends Labelled>(lines: T[]): T[] {
  return [...lines].sort((a, b) => getRank(a) - getRank(b) || collator.compare(a.label, b.label));
}

export function groupByMode<T extends Labelled>(lines: T[]) {
  const groups = new Map<string, T[]>();
  for (const line of sortLines(lines)) {
    groups.set(line.mode.label, [...(groups.get(line.mode.label) ?? []), line]);
  }
  return [...groups].map(([label, lines]) => ({ label, logo: lines[0].mode.logo, lines }));
}

/** Un mode absent de la table passe en dernier. */
function getRank({ mode }: Labelled): number {
  const index = DISPLAY_ORDER.indexOf(mode.label);
  return index === -1 ? DISPLAY_ORDER.length : index;
}
