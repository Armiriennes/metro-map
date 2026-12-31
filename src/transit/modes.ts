import type { Line } from './types';

export interface TransportMode {
  /** Nom affiché dans la liste des lignes. Les modes de même nom y sont regroupés. */
  label: string;
  /** Logo placé devant la pastille de la ligne. */
  logo?: 'M' | 'RER' | 'TGV';
  /** Forme de la pastille. « bars » : deux barres encadrent l'indice, comme pour les trams. */
  badge: 'round' | 'square' | 'bars';
  /** Trait sur la carte. « rail » : une bande à tirets blancs, comme une voie ferrée. */
  track: 'solid' | 'rail' | 'hollow' | 'dashed';
  /** Épaisseur du trait par rapport à une ligne de métro. */
  width: number;
  /** Vitesse moyenne en blocs par seconde, pour estimer le temps de parcours. */
  speed: number;
  /**
   * Vrai pour un mode lent, qui ne dessert que ses propres arrêts. Un itinéraire ne le prend qu'au
   * départ ou à l'arrivée, jamais entre deux véhicules. En échange, il y est toujours proposé.
   */
  isLocal?: boolean;
  /** Raccourcit le nom de la ligne pour qu'il tienne dans la pastille. */
  shorten?: (lineName: string) => string;
}

const MINECART_SPEED = 8;

/**
 * Vitesse maximale d'un bateau, sur de la glace bleue. Il ne l'atteint qu'en ligne droite : en
 * moyenne, un TGV en fait la moitié. Un RER en fait le quart, car il glisse sur de la glace
 * compactée, plus lente, et ses gares et ses virages sont plus proches.
 */
const BOAT_SPEED = 73;

const CABLE: TransportMode = {
  label: 'Câble',
  badge: 'square',
  track: 'dashed',
  width: 1,
  speed: MINECART_SPEED,
};

/**
 * Un style par mode de transport, indexé par le champ « type » des lignes.
 * L'ordre de la table est celui de tout l'affichage : listes, correspondances, et traits sur la
 * carte, où les premiers passent par-dessus les suivants. Pour ajouter un mode, il suffit d'une entrée.
 */
const MODES: Record<string, TransportMode | undefined> = {
  TGV: {
    label: 'TGV',
    logo: 'TGV',
    badge: 'square',
    track: 'rail',
    width: 1.6,
    speed: BOAT_SPEED / 2,
    shorten: (name) => name.replace(/^LGV\s*/i, ''),
  },
  RER: {
    label: 'RER',
    logo: 'RER',
    badge: 'square',
    track: 'solid',
    width: 1.6,
    speed: BOAT_SPEED / 4,
    shorten: (name) => name.replace(/^RER\s*/i, ''),
  },
  Metro: {
    label: 'Métro',
    logo: 'M',
    badge: 'round',
    track: 'solid',
    width: 1,
    speed: MINECART_SPEED,
    // « M1 bis » devient « 1b ».
    shorten: (name) => name.replace(/^M\s*/i, '').replace(/\s*bis$/i, 'b'),
  },
  Telecabine: CABLE,
  Funiculaire: CABLE,
  // La vitesse réelle de la machine de redstone, plus lente que la marche.
  Tram: { label: 'Tram', badge: 'bars', track: 'hollow', width: 1.6, speed: 1.6, isLocal: true },
};

export function getMode(type: string): TransportMode {
  return (
    MODES[type] ?? { label: type, badge: 'square', track: 'solid', width: 1, speed: MINECART_SPEED }
  );
}

const DISPLAY_ORDER = Object.values(MODES).map((mode) => mode?.label);

/** Range « 2 » avant « 10 ». Créé une seule fois : c'est bien plus rapide que localeCompare. */
const collator = new Intl.Collator('fr', { numeric: true });

type Labelled = Pick<Line, 'label' | 'mode'>;

/** Range des éléments par mode, dans l'ordre de la table. Un mode inconnu passe en dernier. */
export function compareModes(a: { label: string }, b: { label: string }): number {
  return getRank(a.label) - getRank(b.label);
}

/** Range des lignes par mode, puis par indice. */
export function sortLines<T extends Labelled>(lines: T[]): T[] {
  return [...lines].sort(
    (a, b) => compareModes(a.mode, b.mode) || collator.compare(a.label, b.label),
  );
}

export function groupByMode<T extends Labelled>(lines: T[]) {
  const groups = new Map<string, T[]>();
  for (const line of sortLines(lines)) {
    groups.set(line.mode.label, [...(groups.get(line.mode.label) ?? []), line]);
  }
  return [...groups].map(([label, lines]) => ({ label, logo: lines[0].mode.logo, lines }));
}

function getRank(modeLabel: string): number {
  const index = DISPLAY_ORDER.indexOf(modeLabel);
  return index === -1 ? DISPLAY_ORDER.length : index;
}
