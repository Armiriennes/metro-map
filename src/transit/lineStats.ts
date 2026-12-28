/** Longueur et temps de parcours d'une ligne, de terminus à terminus. */
import { getLength, toSegments } from './geometry';
import { getLinePlan } from './linePlan';
import type { LinePlan } from './linePlan';
import { getStops } from './network';
import type { BlockPosition, Line } from './types';

export interface LineStats {
  stops: string;
  length: string;
  duration: string;
}

/** Une ligne qui se divise a plusieurs trajets : on donne alors le plus court et le plus long. */
export function getLineStats(line: Line): LineStats {
  const lengths = getRoutes(getLinePlan(line)).map(measure);
  const [shortest, longest] = [Math.min(...lengths), Math.max(...lengths)];
  const stopCount = getStops(line).length;
  const { speed } = line.mode;

  return {
    stops: `${stopCount} station${stopCount > 1 ? 's' : ''}`,
    length: formatLength(shortest, longest),
    duration: formatDuration(shortest / speed, longest / speed),
  };
}

function getRoutes({ path, branches }: LinePlan): BlockPosition[][] {
  const forkedRoutes = branches.map(({ path: own, junction, side }) =>
    side === 'right'
      ? [...path.slice(0, junction), ...own]
      : [...[...own].reverse(), ...path.slice(junction + 1)],
  );
  return [path, ...forkedRoutes];
}

/** Longueur au sol, en blocs. Une diagonale compte en ligne droite. */
function measure(route: BlockPosition[]): number {
  return toSegments(route).reduce((total, segment) => total + getLength(segment), 0);
}

const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** « 1 545 blocs » ou « 845 à 2 680 blocs ». */
function formatLength(shortest: number, longest: number): string {
  const [from, to] = [numbers.format(shortest), numbers.format(longest)];
  return from === to ? `${to} blocs` : `${from} à ${to} blocs`;
}

/** « 4 min 57 s », « 12 à 37 s » ou « 17 s à 1 min 32 s ». */
function formatDuration(shortest: number, longest: number): string {
  const [from, to] = [formatSeconds(shortest), formatSeconds(longest)];
  if (from === to) return to;
  return to.includes('min') ? `${from} à ${to}` : `${from.replace(' s', '')} à ${to}`;
}

function formatSeconds(duration: number): string {
  const total = Math.round(duration);
  const [minutes, seconds] = [Math.floor(total / 60), total % 60];
  if (minutes === 0) return `${seconds} s`;
  return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
}
