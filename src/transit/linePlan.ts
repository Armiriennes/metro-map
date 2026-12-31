import { compareModes, groupByMode } from './modes';
import { getStopsOn } from './network';
import type { Line, Station, TrackNode } from './types';

/** Plan d'une ligne, lu de gauche à droite. */
export interface LinePlan {
  /** Tracé principal, dans le sens du plan. */
  path: TrackNode[];
  stops: Station[];
  branches: PlanBranch[];
}

export interface PlanBranch {
  /** Tracé de l'embranchement, de la jonction au terminus. */
  path: TrackNode[];
  /** Arrêts propres à l'embranchement, du plus proche de la jonction au terminus. */
  stops: Station[];
  /** Rang de la jonction dans le tracé principal, pour ordonner plusieurs embranchements. */
  junction: number;
  /** Nombre d'arrêts de la ligne principale jusqu'à la jonction, comprise. */
  stopsBefore: number;
  /** Côté vers lequel part l'embranchement. */
  side: 'left' | 'right';
}

/** Correspondances d'un arrêt vers un mode de transport. */
export interface TransferGroup {
  onFoot: boolean;
  label: string;
  logo?: Line['mode']['logo'];
  lines: Line[];
}

export function getLinePlan(line: Line): LinePlan {
  const plan = readPath(line, line.path);
  const leftBranches = plan.branches.filter((branch) => branch.side === 'left');

  // Une ligne qui se divise se lit mieux quand elle s'ouvre vers la droite.
  return leftBranches.length > plan.branches.length / 2
    ? readPath(line, [...line.path].reverse())
    : plan;
}

/** Tracés d'un terminus à l'autre : un seul, sauf si la ligne se divise. */
export function getRoutes(line: Line): TrackNode[][] {
  const { path, branches } = getLinePlan(line);
  const forkedRoutes = branches.map(({ path: own, junction, side }) =>
    side === 'right'
      ? [...path.slice(0, junction), ...own]
      : [...[...own].reverse(), ...path.slice(junction + 1)],
  );
  return [path, ...forkedRoutes];
}

/** Terminus de chaque côté : il y en a plusieurs quand la ligne se divise. */
export function getTermini(line: Line): { left: Station[]; right: Station[] } {
  const { stops, branches } = getLinePlan(line);
  const endsOn = (side: PlanBranch['side']) =>
    branches
      .filter((branch) => branch.side === side)
      .flatMap((branch) => branch.stops.at(-1) ?? []);

  return {
    left: [...stops.slice(0, 1), ...endsOn('left')],
    right: [...stops.slice(1).slice(-1), ...endsOn('right')],
  };
}

/** « Nationale SNCA ⇔ Le Mas d'Herdix / Stronghold » pour une ligne qui se divise. */
export function describeTermini(line: Line): string {
  const { left, right } = getTermini(line);
  return [left, right]
    .filter((side) => side.length > 0)
    .map((side) => side.map((station) => station.name).join(' / '))
    .join(' ⇔ ');
}

/** Correspondances d'un arrêt, toujours dans l'ordre des modes. Celles à pied suivent les autres. */
export function getTransfers(station: Station, current: Line): TransferGroup[] {
  const direct = station.lines.filter((line) => line !== current);
  const nearby = station.walkingTransfer?.lines ?? [];
  const onFoot = nearby.filter((line) => line !== current && !direct.includes(line));

  return [
    ...groupByMode(direct).map((group) => ({ ...group, onFoot: false })),
    ...groupByMode(onFoot).map((group) => ({ ...group, onFoot: true })),
  ].sort(compareModes);
}

function readPath(line: Line, path: TrackNode[]): LinePlan {
  return {
    path,
    stops: getStopsOn(path, line),
    branches: line.branches
      .flatMap((branch) => readBranch(line, path, branch) ?? [])
      .sort((a, b) => a.junction - b.junction),
  };
}

function readBranch(line: Line, path: TrackNode[], branch: TrackNode[]): PlanBranch | undefined {
  // On lit l'embranchement depuis la ligne principale vers son terminus.
  const outward = path.includes(branch[0]) ? branch : [...branch].reverse();
  const firstOwn = outward.findIndex((node) => !path.includes(node));
  if (firstOwn < 1) return undefined;

  const junction = path.indexOf(outward[firstOwn - 1]);
  // S'il partage un bout de voie avec la ligne principale, ce tronc commun dit d'où viennent les trains.
  const trunk = firstOwn > 1 ? path.indexOf(outward[firstOwn - 2]) : -1;

  const own = outward.slice(firstOwn);
  return {
    path: [path[junction], ...own],
    stops: getStopsOn(own, line),
    junction,
    stopsBefore: getStopsOn(path.slice(0, junction + 1), line).length,
    side: trunk > junction ? 'left' : 'right',
  };
}
