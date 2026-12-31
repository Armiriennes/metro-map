/** Longueur et temps de parcours d'une ligne, de terminus à terminus. */
import { formatCount, formatDuration, formatNumber } from './format';
import { getPathLength } from './geometry';
import { getRoutes } from './linePlan';
import { getStops } from './network';
import type { Line } from './types';

export interface LineStats {
  stops: string;
  length: string;
  duration: string;
}

/** Une ligne qui se divise a plusieurs trajets : on donne alors le plus court et le plus long. */
export function getLineStats(line: Line): LineStats {
  const lengths = getRoutes(line).map(getPathLength);
  const [shortest, longest] = [Math.min(...lengths), Math.max(...lengths)];
  const { speed } = line.mode;

  return {
    stops: formatCount(getStops(line).length, 'station'),
    length: formatLengths(shortest, longest),
    duration: formatDurations(shortest / speed, longest / speed),
  };
}

/** « 1 545 blocs » ou « 845 à 2 680 blocs ». */
function formatLengths(shortest: number, longest: number): string {
  const [from, to] = [formatNumber(shortest), formatNumber(longest)];
  return from === to ? `${to} blocs` : `${from} à ${to} blocs`;
}

/** « 4 min 57 s », « 12 à 37 s » ou « 17 s à 1 min 32 s ». */
function formatDurations(shortest: number, longest: number): string {
  const [from, to] = [formatDuration(shortest), formatDuration(longest)];
  if (from === to) return to;
  return to.includes('min') ? `${from} à ${to}` : `${from.replace(' s', '')} à ${to}`;
}
