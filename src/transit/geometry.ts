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
  return getDistances(path).at(-1) ?? 0;
}

/** Longueur parcourue en arrivant à chaque point d'un tracé. */
export function getDistances(path: BlockPosition[]): number[] {
  let covered = 0;
  return path.map((to, index) => {
    if (index > 0) covered += getLength({ from: path[index - 1], to });
    return covered;
  });
}

/** Point où l'on se trouve après avoir parcouru une certaine longueur. */
function getPointAt(path: BlockPosition[], distance: number): BlockPosition {
  const distances = getDistances(path);
  const next = distances.findIndex((covered) => covered >= distance);
  if (next === -1) return path[path.length - 1];
  if (next === 0) return path[0];

  const heading = getDirection({ from: path[next - 1], to: path[next] });
  return move(path[next - 1], heading, distance - distances[next - 1]);
}

/** Partie d'un tracé entre deux longueurs parcourues : un seul point si elles sont égales. */
export function cutPath(path: BlockPosition[], start: number, end: number): BlockPosition[] {
  const distances = getDistances(path);
  const between = path.filter((_, index) => distances[index] > start && distances[index] < end);
  return [getPointAt(path, start), ...between, ...(end > start ? [getPointAt(path, end)] : [])];
}

export function getDirection({ from, to }: Segment): BlockPosition {
  const length = getLength({ from, to }) || 1;
  return { x: (to.x - from.x) / length, z: (to.z - from.z) / length };
}

/** Distance entre un point et l'endroit le plus proche d'un segment. */
export function getDistanceTo(segment: Segment, point: BlockPosition): number {
  return getLength({ from: point, to: project(point, segment) });
}

/** Endroit de plusieurs tracés le plus proche d'un point. */
export function getNearestPoint(paths: BlockPosition[][], point: BlockPosition): BlockPosition {
  return paths
    .flatMap(toSegments)
    .map((segment) => project(point, segment))
    .reduce((best, other) =>
      getLength({ from: point, to: other }) < getLength({ from: point, to: best }) ? other : best,
    );
}

/** Endroit d'un segment le plus proche d'un point. */
function project(point: BlockPosition, { from, to }: Segment): BlockPosition {
  const heading = getDirection({ from, to });
  const along = dot({ x: point.x - from.x, z: point.z - from.z }, heading);
  return move(from, heading, Math.min(getLength({ from, to }), Math.max(0, along)));
}

/** Déplace un point dans une direction. */
export function move(
  point: BlockPosition,
  direction: BlockPosition,
  distance: number,
): BlockPosition {
  return { x: point.x + direction.x * distance, z: point.z + direction.z * distance };
}

/** Produit scalaire : longueur du premier vecteur le long du second, s'il est de longueur 1. */
export function dot(a: BlockPosition, b: BlockPosition): number {
  return a.x * b.x + a.z * b.z;
}

/** Direction à droite de celle d'un segment. */
export function getRightSide(segment: Segment): BlockPosition {
  const { x, z } = getDirection(segment);
  return { x: -z, z: x };
}

/** Produit vectoriel : nul quand les deux vecteurs sont parallèles. */
export function cross(a: BlockPosition, b: BlockPosition): number {
  return a.x * b.z - a.z * b.x;
}

/** Virage pris en passant par `via`, en radians : positif à droite, négatif à gauche. */
export function getTurnAngle(from: BlockPosition, via: BlockPosition, to: BlockPosition): number {
  const before = getDirection({ from, to: via });
  const after = getDirection({ from: via, to });
  return Math.atan2(cross(before, after), dot(before, after));
}

/** Somme de tous les virages d'un tracé, en radians. */
export function getTotalTurn(path: BlockPosition[]): number {
  return path
    .slice(1, -1)
    .reduce(
      (sum, via, index) => sum + Math.abs(getTurnAngle(path[index], via, path[index + 2])),
      0,
    );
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
  return cross(toStart, toEnd) === 0 && dot(toStart, toEnd) <= 0;
}

/** Coin d'un obstacle, vu du fil : `along` avance vers l'arrivée, `aside` s'écarte du côté où il passe. */
interface Corner {
  along: number;
  aside: number;
}

/**
 * Tend un fil entre deux points, en laissant des obstacles à sa gauche si `side` vaut 1, à sa
 * droite s'il vaut -1. Il ne revient jamais en arrière : ce qui dépasse des deux bouts est ignoré.
 */
export function stretchAround(
  from: BlockPosition,
  to: BlockPosition,
  corners: BlockPosition[],
  side: number,
): BlockPosition[] {
  const length = getLength({ from, to });
  const heading = getDirection({ from, to });
  const right = getRightSide({ from, to });

  const ahead = corners
    .map(({ x, z }): Corner => {
      const offset = { x: x - from.x, z: z - from.z };
      return { along: dot(offset, heading), aside: side * dot(offset, right) };
    })
    .filter(({ along, aside }) => along > 0 && along < length && aside > 0)
    .sort((a, b) => a.along - b.along);

  // On ne garde que les coins sur lesquels le fil appuie.
  const taut: Corner[] = [{ along: 0, aside: 0 }];
  for (const corner of [...ahead, { along: length, aside: 0 }]) {
    while (taut.length > 1 && isSlack(taut[taut.length - 2], taut[taut.length - 1], corner)) {
      taut.pop();
    }
    taut.push(corner);
  }
  return taut.map(({ along, aside }) => move(move(from, heading, along), right, side * aside));
}

/** Vrai si un coin ne touche pas le fil tendu entre ses deux voisins. */
function isSlack(before: Corner, corner: Corner, after: Corner): boolean {
  const slope = (after.aside - before.aside) / (after.along - before.along);
  return corner.aside <= before.aside + slope * (corner.along - before.along);
}
