/** Retrouve la ligne qui passe sous le curseur. */
import { isSameTrack } from '../transit/bundles';
import { getDistanceTo, toSegments } from '../transit/geometry';
import type { Segment } from '../transit/geometry';
import { sortLines } from '../transit/modes';
import { lines } from '../transit/network';
import { getFullPaths } from '../transit/tracks';
import type { BlockPosition, Line } from '../transit/types';
import { getBlockSize } from './coordinates';
import { getLaneSize, getTrackWidth } from './scale';

/** Un trait est fin : on accepte de viser un peu à côté, en pixels. */
const TOLERANCE = 5;

/** De la ligne du dessus à celle du dessous : c'est l'inverse de l'ordre du dessin. */
const linesFromTop = sortLines(lines);

/** Segments de chaque ligne à un zoom donné : ils bougent avec la largeur des files. */
const segmentsByZoom = new Map<number, Map<Line, Segment[]>>();

/**
 * Ligne visée : celle dont le trait est sous le point, sinon la plus proche si elle l'est assez.
 * Il y en a plusieurs quand elles ne font qu'un seul trait, comme les TGV à la sortie d'une gare.
 */
export function pickLines(point: BlockPosition, zoom: number): Line[] {
  const segments = getSegments(zoom);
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

function getSegments(zoom: number): Map<Line, Segment[]> {
  let segments = segmentsByZoom.get(zoom);
  if (!segments) {
    const laneSize = getLaneSize(zoom);
    segments = new Map(
      linesFromTop.map((line) => [line, getFullPaths(line, laneSize).flatMap(toSegments)]),
    );
    segmentsByZoom.set(zoom, segments);
  }
  return segments;
}
