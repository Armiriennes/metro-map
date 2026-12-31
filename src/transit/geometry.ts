/** Petits calculs sur les positions, en blocs. Une direction est un vecteur de longueur 1. */
import type { BlockPosition } from './types';

export interface Segment {
  from: BlockPosition;
  to: BlockPosition;
}

/** Segments qui relient les points d'un tracé. */
export function toSegments(path: BlockPosition[]): Segment[] {
  return path.slice(1).map((to, index) => ({ from: path[index], to }));
}

export function getLength({ from, to }: Segment): number {
  return Math.hypot(to.x - from.x, to.z - from.z);
}

/** Longueur au sol d'un tracé. Une diagonale compte en ligne droite. */
export function getPathLength(path: BlockPosition[]): number {
  return toSegments(path).reduce((total, segment) => total + getLength(segment), 0);
}

export function getDirection({ from, to }: Segment): BlockPosition {
  const length = getLength({ from, to }) || 1;
  return { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
}

/** Distance entre un point et l'endroit le plus proche d'un segment. */
export function getDistanceTo({ from, to }: Segment, point: BlockPosition): number {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  const progress = ((point.x - from.x) * dx + (point.z - from.z) * dz) / (dx * dx + dz * dz || 1);
  const along = Math.min(1, Math.max(0, progress));
  return Math.hypot(from.x + along * dx - point.x, from.z + along * dz - point.z);
}

/** Déplace un point dans une direction. */
export function move(
  point: BlockPosition,
  direction: BlockPosition,
  distance: number,
): BlockPosition {
  return { x: point.x + direction.x * distance, z: point.z + direction.z * distance };
}

/** Produit vectoriel : nul quand les deux vecteurs sont parallèles. */
export function cross(a: BlockPosition, b: BlockPosition): number {
  return a.x * b.z - a.z * b.x;
}

/** Virage pris en passant par `via`, en radians : positif à droite, négatif à gauche. */
export function getTurnAngle(from: BlockPosition, via: BlockPosition, to: BlockPosition): number {
  const before = getDirection({ from, to: via });
  const after = getDirection({ from: via, to });
  return Math.atan2(cross(before, after), before.x * after.x + before.z * after.z);
}

/** Vrai si le premier segment est entièrement posé sur le second, plus long que lui. */
export function isCoveredBy(segment: Segment, other: Segment): boolean {
  return (
    isOn(segment.from, other) && isOn(segment.to, other) && getLength(other) > getLength(segment)
  );
}

function isOn(point: BlockPosition, { from, to }: Segment): boolean {
  const toStart = { x: from.x - point.x, z: from.z - point.z };
  const toEnd = { x: to.x - point.x, z: to.z - point.z };
  return cross(toStart, toEnd) === 0 && toStart.x * toEnd.x + toStart.z * toEnd.z <= 0;
}
