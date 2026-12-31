/** Retrouve la ligne qui passe sous le curseur. */
import { isSameTrack } from '../transit/bundles';
import { getDistanceTo, toSegments } from '../transit/geometry';
import type { Segment } from '../transit/geometry';
import { sortLines } from '../transit/modes';
import { lines } from '../transit/network';
import { remember } from '../transit/shownNetwork';
import type { ShownNetwork } from '../transit/shownNetwork';
import { getFullPaths } from '../transit/tracks';
import type { BlockPosition, Line } from '../transit/types';
import { getBlockSize } from './coordinates';
import { getLaneSize, getTrackWidth } from './scale';

/** Un trait est fin : on accepte de viser un peu à côté, en pixels. */
const TOLERANCE = 5;

/** De la ligne du dessus à celle du dessous : c'est l'inverse de l'ordre du dessin. */
const linesFromTop = sortLines(lines);

/** Segments des lignes affichées, à un zoom donné : ils bougent avec la largeur des files. */
const getSegments = remember((network, zoom) => {
  const toLineSegments = (line: Line): Segment[] =>
    getFullPaths(network, line, getLaneSize(zoom)).flatMap(toSegments);
  return new Map(network.lines.map((line) => [line, toLineSegments(line)]));
});

/**
 * Ligne visée : celle dont le trait est sous le point, sinon la plus proche si elle l'est assez.
 * Il y en a plusieurs quand elles ne font qu'un seul trait, comme les TGV à la sortie d'une gare.
 */
export function pickLines(network: ShownNetwork, point: BlockPosition, zoom: number): Line[] {
  const segments = getSegments(network, zoom);
  const distances = linesFromTop.map((line) => {
    const toCenter = Math.min(
      ...(segments.get(line) ?? []).map((segment) => getDistanceTo(segment, point)),
    );
    return { line, toEdge: toCenter * getBlockSize(zoom) - getTrackWidth(line, zoom) / 2 };
  });

  const target =
    distances.find(({ toEdge }) => toEdge <= 0) ??
    distances.reduce((best, other) => (other.toEdge < best.toEdge ? other : best));
  if (target.toEdge > TOLERANCE) return [];

  return distances
    .filter(({ line, toEdge }) => isSameTrack(line, target.line) && toEdge < target.toEdge + 0.5)
    .map(({ line }) => line);
}
