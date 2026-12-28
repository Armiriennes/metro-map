/** Calcule la place des arrêts sur le plan d'une ligne, en pixels. */
import type { LinePlan, PlanBranch, TransferGroup } from '../transit/linePlan';
import type { Station } from '../transit/types';
import { estimateTextWidth } from '../ui/textWidth';

export const NAME_FONT_SIZE = 12.5;
export const BADGE_SIZE = 18;
const BADGE_GAP = 2;
const WALK_ICON_WIDTH = 17;

/* --- Correspondances ------------------------------------------------------------------------------ */

const BADGES_PER_ROW = 4;

/** Une rangée de pastilles sous un arrêt. */
export interface TransferRow extends TransferGroup {
  /** Suite de la rangée du dessus : son logo n'est pas répété. */
  isContinued?: boolean;
}

/** Les correspondances d'un même mode passent à la rangée suivante quand elles sont trop nombreuses. */
export function splitIntoRows(groups: TransferGroup[]): TransferRow[] {
  return groups.flatMap((group) => {
    const rows: TransferRow[] = [];
    for (let start = 0; start < group.lines.length; start += BADGES_PER_ROW) {
      const lines = group.lines.slice(start, start + BADGES_PER_ROW);
      rows.push({ ...group, lines, isContinued: start > 0 });
    }
    return rows;
  });
}

function getRowWidth({ logo, lines }: TransferRow): number {
  const logoWidth = logo ? (logo === 'M' ? BADGE_SIZE : 29) + BADGE_GAP : 0;
  const badges = lines.map(({ label }) => Math.max(BADGE_SIZE, label.length * 9 + 5));
  return logoWidth + badges.reduce((total, width) => total + width + BADGE_GAP, -BADGE_GAP);
}

/* --- Ligne simple : tous les arrêts sur un même trait --------------------------------------------- */

/** À cette distance, les noms inclinés ne se touchent pas. */
const MIN_SPACING = 50;
const ROW_GAP = 9;

/**
 * Place de chaque arrêt, de 0 à 1, et largeur en dessous de laquelle le plan défile.
 * Les arrêts qui ont beaucoup de correspondances prennent plus de place, comme sur BULB.
 */
export function layOutStraight(rowsByStop: TransferRow[][]): {
  positions: number[];
  width: number;
} {
  const offsets = [0];

  rowsByStop.slice(1).forEach((nextRows, index) => {
    const rows = rowsByStop[index];
    const rowsAfterNext = rowsByStop[index + 2] ?? [];
    const spacing = Math.max(
      MIN_SPACING,
      getClearance(rows, nextRows),
      getClearance(rows, rowsAfterNext) - MIN_SPACING,
    );
    offsets.push(offsets[index] + spacing);
  });

  const width = offsets.at(-1) || 1;
  return { positions: offsets.map((offset) => offset / width), width };
}

/** Distance à garder entre deux arrêts pour que leurs correspondances ne se touchent pas. */
function getClearance(rows: TransferRow[], otherRows: TransferRow[]): number {
  const clearances = rows.slice(0, otherRows.length).map((row, index) => {
    const reach = getRowWidth(row) - BADGE_SIZE / 2;
    const otherReach = BADGE_SIZE / 2 + (otherRows[index].onFoot ? WALK_ICON_WIDTH : 0);
    return reach + ROW_GAP + otherReach;
  });
  return Math.max(0, ...clearances);
}

/* --- Ligne qui se divise : un trait par embranchement --------------------------------------------- */

export interface PlacedStop {
  station: Station;
  x: number;
  y: number;
  isTerminus: boolean;
  /** Les terminus de droite ont leur nom à côté du point, les autres arrêts au-dessus. */
  nameSide: 'above' | 'right';
}

export interface ForkLayout {
  stops: PlacedStop[];
  /** Tracés SVG des voies. */
  rails: string[];
  width: number;
}

const FORK_MARGIN = 42;
const STOP_GAP = 28;
const GROUP_GAP = 10;
/** Longueur de voie réservée à la descente d'un embranchement, et taille de ses virages. */
const JUNCTION_WIDTH = 64;
const BEND = 14;

type GetWidth = (station: Station) => number;

/** La ligne principale en haut, un embranchement par rangée en dessous. */
export function layOutFork(
  { stops, branches }: LinePlan,
  getTransfers: (station: Station) => TransferGroup[],
  height: number,
): ForkLayout {
  const getTransfersWidth: GetWidth = (station) => getGroupsWidth(getTransfers(station));
  const getStopWidth: GetWidth = (station) =>
    Math.max(getNameWidth(station), getTransfersWidth(station)) + STOP_GAP;

  const main = layOutMainLine(stops, branches, getStopWidth);

  // Le premier embranchement rencontré descend le plus bas : les voies ne se croisent pas.
  const rows = [
    ...branches.filter(({ side }) => side === 'right').reverse(),
    ...branches.filter(({ side }) => side === 'left'),
  ];
  const rowHeight = (height - 2 * FORK_MARGIN) / rows.length;
  const branchLayouts = rows.map((branch, row) =>
    layOutBranch(
      branch,
      main.junctions.get(branch) ?? 0,
      FORK_MARGIN + rowHeight * (row + 1),
      getStopWidth,
    ),
  );

  const placed = [main, ...branchLayouts].flatMap((layout) => layout.stops);
  const rightEdges = placed.map(({ station, x, nameSide }) =>
    nameSide === 'above'
      ? x + getStopWidth(station)
      : x + getNameWidth(station) + getTransfersWidth(station) + 2 * STOP_GAP,
  );
  return {
    stops: placed,
    rails: [main, ...branchLayouts].map((layout) => layout.rail),
    width: Math.max(...rightEdges),
  };
}

/** Place les arrêts de la ligne principale, en laissant la place de descendre à chaque embranchement. */
function layOutMainLine(stops: Station[], branches: PlanBranch[], getStopWidth: GetWidth) {
  const placed: PlacedStop[] = [];
  const junctions = new Map<PlanBranch, number>();
  let x = 0;

  stops.forEach((station, index) => {
    const isLast = index === stops.length - 1;
    const isTerminus = index === 0 || isLast;
    placed.push({ station, x, y: FORK_MARGIN, isTerminus, nameSide: isLast ? 'right' : 'above' });

    if (!isLast) x += getStopWidth(station);
    for (const branch of branches.filter(({ stopsBefore }) => stopsBefore === index + 1)) {
      junctions.set(branch, x);
      x += JUNCTION_WIDTH;
    }
  });

  return { stops: placed, junctions, rail: `M0 ${FORK_MARGIN}H${placed.at(-1)?.x ?? 0}` };
}

/** Place les arrêts d'un embranchement sur sa rangée, à droite ou à gauche de sa jonction. */
function layOutBranch(
  { stops, side }: PlanBranch,
  junction: number,
  y: number,
  getStopWidth: GetWidth,
) {
  const heading = side === 'right' ? 1 : -1;
  const placed: PlacedStop[] = [];
  let x = junction + heading * JUNCTION_WIDTH;

  stops.forEach((station, index) => {
    // Un nom s'écrit vers la droite. En allant vers la gauche, c'est donc l'arrêt suivant qui s'écarte.
    if (index > 0) x += heading * getStopWidth(side === 'right' ? stops[index - 1] : station);
    const isTerminus = index === stops.length - 1;
    placed.push({
      station,
      x,
      y,
      isTerminus,
      nameSide: isTerminus && side === 'right' ? 'right' : 'above',
    });
  });

  const bend = `l${heading * BEND} ${BEND}`;
  return { stops: placed, rail: `M${junction} ${FORK_MARGIN}${bend}V${y - BEND}${bend}H${x}` };
}

function getNameWidth({ name, isAccessible }: Station): number {
  return estimateTextWidth(name, NAME_FONT_SIZE) + 14 + (isAccessible ? BADGE_SIZE : 0);
}

function getGroupsWidth(groups: TransferGroup[]): number {
  const widths = groups.map((group) => getRowWidth(group) + (group.onFoot ? WALK_ICON_WIDTH : 0));
  return widths.reduce((total, width) => total + width + GROUP_GAP, 0);
}
